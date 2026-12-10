create extension if not exists pg_cron;
create extension if not exists pg_net;
create schema if not exists agencia_private;
revoke all on schema agencia_private from public, anon, authenticated;

create table public.prisma_agencia_pregoes (
  day date primary key,
  started_at timestamptz not null,
  last_quote_at timestamptz not null,
  finished_at timestamptz,
  samples integer not null default 0
);
create table public.prisma_agencia_agentes (
  day date not null references public.prisma_agencia_pregoes(day),
  strategy text not null check (strategy in ('trend', 'filtered')),
  cash bigint not null default 1000000 check (cash >= 0),
  equity bigint not null default 1000000,
  peak bigint not null default 1000000,
  drawdown bigint not null default 0,
  closed integer not null default 0,
  wins integer not null default 0,
  position_code text,
  cost bigint,
  pending_code text,
  pending_side text check (pending_side in ('Compra', 'Venda')),
  pending_time timestamptz,
  pending_price bigint,
  last_action text,
  primary key (day, strategy)
);
create table public.prisma_agencia_diario (
  id bigint generated always as identity primary key,
  day date not null,
  strategy text not null,
  quote_at timestamptz not null,
  message text not null,
  foreign key (day, strategy) references public.prisma_agencia_agentes(day, strategy)
);
create index on public.prisma_agencia_diario (day, id desc);

alter table public.prisma_agencia_pregoes enable row level security;
alter table public.prisma_agencia_agentes enable row level security;
alter table public.prisma_agencia_diario enable row level security;
revoke all on public.prisma_agencia_pregoes, public.prisma_agencia_agentes, public.prisma_agencia_diario from public, anon, authenticated;
grant select on public.prisma_agencia_pregoes, public.prisma_agencia_agentes, public.prisma_agencia_diario to authenticated;
-- Shared DEV simulation, containing market data and fictitious balances only.
create policy "read simulated sessions" on public.prisma_agencia_pregoes for select to authenticated using (true);
create policy "read simulated agents" on public.prisma_agencia_agentes for select to authenticated using (true);
create policy "read simulated diary" on public.prisma_agencia_diario for select to authenticated using (true);

create table agencia_private.feed (
  singleton boolean primary key check (singleton),
  request_id bigint,
  requested_at timestamptz
);
insert into agencia_private.feed(singleton) values (true);
create table agencia_private.quotes (
  code text not null,
  ts timestamptz not null,
  price bigint not null,
  opening bigint,
  volume bigint,
  primary key(code, ts)
);

-- V3: auditable paper-trading adaptation; no real broker integration.
create table if not exists agencia_private.learning_trades (
  day date not null,
  strategy text not null check(strategy in ('trend','filtered')),
  code text not null check(code in ('PETR4','VALE3')),
  exit_at timestamptz not null,
  entry_cost bigint not null check(entry_cost>0),
  net_proceeds bigint not null check(net_proceeds>=0),
  primary key(day,strategy,exit_at),
  foreign key(day,strategy) references public.prisma_agencia_agentes(day,strategy)
);
create table if not exists agencia_private.learning_profiles (
  day date not null,
  strategy text not null check(strategy in ('trend','filtered')),
  code text not null check(code in ('PETR4','VALE3')),
  trades integer not null,
  sessions integer not null,
  net_pnl bigint not null,
  wins integer not null,
  gross_gain bigint not null,
  gross_loss bigint not null,
  extra_threshold numeric not null check(extra_threshold in (0,.001)),
  regime text not null check(regime in ('collecting','cautious','baseline')),
  primary key(day,strategy,code),
  foreign key(day,strategy) references public.prisma_agencia_agentes(day,strategy)
);
revoke all on agencia_private.learning_trades,agencia_private.learning_profiles from public,anon,authenticated;
create or replace function agencia_private.prepare_learning(p_day date,p_strategy text,p_quote_at timestamptz)
returns void language plpgsql set search_path='' as $learn$
declare p_code text; n int; days int; pnl bigint; w int; gain bigint; loss bigint; mode text; extra numeric;
begin
  foreach p_code in array array['PETR4','VALE3'] loop
    if exists(select 1 from agencia_private.learning_profiles where day=p_day and strategy=p_strategy and code=p_code) then continue; end if;
    select count(*)::int,count(distinct t.day)::int,coalesce(sum(net_proceeds-entry_cost),0)::bigint,
      count(*) filter(where net_proceeds>entry_cost)::int,
      coalesce(sum(greatest(net_proceeds-entry_cost,0)),0)::bigint,
      coalesce(sum(greatest(entry_cost-net_proceeds,0)),0)::bigint
    into n,days,pnl,w,gain,loss
    from agencia_private.learning_trades t join public.prisma_agencia_pregoes s on s.day=t.day
    where t.strategy=p_strategy and t.code=p_code and t.day<p_day and s.finished_at is not null
      and s.finished_at<p_quote_at
      and t.day in(select day from public.prisma_agencia_pregoes where day<p_day and finished_at is not null and finished_at<p_quote_at order by day desc limit 30);
    mode := case when n<20 or days<5 then 'collecting' when pnl<=0 or gain<loss*1.5 then 'cautious' else 'baseline' end;
    extra := case when mode='cautious' then .001 else 0 end;
    insert into agencia_private.learning_profiles values(p_day,p_strategy,p_code,n,days,pnl,w,gain,loss,extra,mode) on conflict do nothing;
    if found then
      insert into public.prisma_agencia_diario(day,strategy,quote_at,message)
      values(p_day,p_strategy,p_quote_at,format('V3 aprendizado %s: modo=%s, operações=%s, pregões=%s, P&L líquido R$ %s, acertos=%s, ganho bruto R$ %s, perda bruta R$ %s, confirmação adicional=%s p.p.',p_code,mode,n,days,round(pnl/100.0,2),w,round(gain/100.0,2),round(loss/100.0,2),extra*100));
    end if;
  end loop;
end;
$learn$;
revoke all on function agencia_private.prepare_learning(date,text,timestamptz) from public,anon,authenticated;
create or replace function agencia_private.apply_quotes(payload jsonb, observed_at timestamptz)
returns void language plpgsql set search_path = '' as $$
declare
  local_clock timestamp := observed_at at time zone 'America/Sao_Paulo';
  session_day date := local_clock::date;
  item jsonb;
  quote_code text;
  quote_time timestamptz;
  quote_price bigint;
  opening bigint;
  fresh_codes text[] := array[]::text[];
  sample_total integer := 0;
  newest timestamptz;
  agent public.prisma_agencia_agentes%rowtype;
  quote agencia_private.quotes%rowtype;
  signal agencia_private.quotes%rowtype;
  candidate record;
  marks bigint[];
  gross bigint;
  charge bigint;
  proceeds bigint;
  entry_cost bigint;
  result_ratio numeric;
  note text;
  v2 boolean := session_day >= date '2026-12-11';
  volume_now bigint;
  volume_ok boolean;
  volatility numeric;
  recent_avg numeric;
  older_avg numeric;
  last_exit timestamptz;
  prior_losses integer;
  learned_extra numeric := 0;
begin
  if extract(isodow from local_clock) > 5 or local_clock::time not between time '10:00' and time '17:54:59.999999'
     or jsonb_typeof(payload->'results') is distinct from 'array' then return; end if;
  if exists (select 1 from public.prisma_agencia_pregoes where day = session_day and finished_at is not null) then
    return;
  end if;

  for item in select value from jsonb_array_elements(payload->'results') loop
    quote_code := item->>'symbol';
    if quote_code is null or quote_code not in ('PETR4','VALE3') or item->>'currency' is distinct from 'BRL' then continue; end if;
    begin
      quote_time := (item->>'regularMarketTime')::timestamptz;
      quote_price := round((item->>'regularMarketPrice')::numeric * 100)::bigint;
      opening := round((item->>'regularMarketOpen')::numeric * 100)::bigint;
      volume_now := case when (item->>'regularMarketVolume') ~ '^[0-9]{1,18}$' then (item->>'regularMarketVolume')::bigint else null end;
    exception when data_exception then continue;
    end;
    if quote_time is null or quote_price is null or quote_price not between 1 and 100000000
      or quote_time > observed_at or quote_time < observed_at - interval '25 minutes'
      or (quote_time at time zone 'America/Sao_Paulo')::date <> session_day
      or (quote_time at time zone 'America/Sao_Paulo')::time not between time '10:00' and time '17:54:59.999999'
      or exists (select 1 from agencia_private.quotes where code = quote_code and ts >= quote_time)
    then continue; end if;
    insert into agencia_private.quotes(code,ts,price,opening,volume) values (quote_code, quote_time, quote_price, opening,volume_now) on conflict do nothing;
    if found then
      fresh_codes := array_append(fresh_codes, quote_code);
      sample_total := sample_total + 1;
      newest := greatest(newest, quote_time);
    end if;
  end loop;
  if sample_total = 0 then return; end if;

  insert into public.prisma_agencia_pregoes(day, started_at, last_quote_at, samples)
  values(session_day, observed_at, newest, sample_total)
  on conflict(day) do update set samples = prisma_agencia_pregoes.samples + excluded.samples,
    last_quote_at = greatest(prisma_agencia_pregoes.last_quote_at, excluded.last_quote_at);
  insert into public.prisma_agencia_agentes(day, strategy) values (session_day,'trend'), (session_day,'filtered')
  on conflict do nothing;

  for agent in select * from public.prisma_agencia_agentes where day = session_day for update loop
    if v2 then perform agencia_private.prepare_learning(session_day,agent.strategy,newest); end if;
    if agent.pending_code = any(fresh_codes) then
      select * into quote from agencia_private.quotes where code = agent.pending_code order by ts desc limit 1;
      if quote.ts > agent.pending_time then
        if agent.pending_side = 'Compra' then
          gross := ceil(quote.price * 1.0005)::bigint * 100;
          charge := round(gross / 1000.0);
          entry_cost := gross + charge;
          if (v2 and (quote.ts - agent.pending_time > interval '4 minutes' or quote.price > agent.pending_price * 1.002 or quote.price < agent.pending_price * .997 or local_clock::time >= time '17:20')) or quote.ts - agent.pending_time > interval '15 minutes' or quote.price > agent.pending_price * 1.005 then
            note := 'Compra descartada. Sinal vencido ou preço acima do limite.';
          elsif entry_cost > agent.cash * .70 then
            note := 'Compra bloqueada pelo limite de exposição.';
          else
            agent.cash := agent.cash - entry_cost;
            agent.position_code := quote.code;
            agent.cost := entry_cost;
            note := format('Comprou 100 %s a R$ %s por unidade, com taxa.', quote.code, gross / 10000.0);
          end if;
        else
          gross := greatest(1, floor(quote.price * .9995))::bigint * 100;
          proceeds := gross - round(gross / 1000.0);
          if v2 then
            insert into agencia_private.learning_trades(day,strategy,code,exit_at,entry_cost,net_proceeds)
            values(session_day,agent.strategy,quote.code,quote.ts,agent.cost,proceeds) on conflict do nothing;
          end if;
          agent.cash := agent.cash + proceeds;
          agent.closed := agent.closed + 1;
          agent.wins := agent.wins + case when proceeds > agent.cost then 1 else 0 end;
          note := format('Vendeu 100 %s. Resultado líquido de R$ %s.', quote.code, round((proceeds - agent.cost) / 100.0, 2));
          agent.position_code := null;
          agent.cost := null;
        end if;
        insert into public.prisma_agencia_diario(day,strategy,quote_at,message) values(session_day,agent.strategy,quote.ts,note);
        agent.last_action := note;
        agent.pending_code := null;
        agent.pending_side := null;
        agent.pending_time := null;
        agent.pending_price := null;
      end if;
    end if;

    agent.equity := agent.cash;
    signal := null;
    if agent.position_code is not null then
      select * into quote from agencia_private.quotes where code = agent.position_code order by ts desc limit 1;
      agent.equity := agent.cash + case when v2 then greatest(1, floor(quote.price * .9995))::bigint * 100 - round(greatest(1, floor(quote.price * .9995))::bigint * 100 / 1000.0) else quote.price * 100 end;
      if agent.pending_code is null and agent.position_code = any(fresh_codes) then
        select array_agg(price order by ts desc) into marks from (
          select price,ts from agencia_private.quotes where code = agent.position_code
          and ts >= (session_day::timestamp at time zone 'America/Sao_Paulo') order by ts desc limit 3
        ) recent;
        gross := greatest(1, floor(quote.price * .9995))::bigint * 100;
        result_ratio := (gross - round(gross / 1000.0)) / agent.cost::numeric - 1;
        if (v2 and (result_ratio <= -.008 or result_ratio >= .016 or (cardinality(marks)=3 and marks[1]<marks[2] and marks[2]<marks[3]))) or (not v2 and (result_ratio <= -.03 or result_ratio >= .06 or (cardinality(marks) = 3 and marks[1] <= marks[3])))
           or local_clock::time >= time '17:40' then
          signal := quote;
          agent.pending_side := 'Venda';
          note := case when local_clock::time >= time '17:40' then 'Saída proposta para o fim da sessão.'
            else format('Saída proposta por retorno ou reversão de tendência. Retorno líquido estimado: %s%%.',round(result_ratio*100,2)) end;
        end if;
      end if;
    elsif agent.pending_code is null and local_clock::time < time '17:35' then
      if v2 then
        select max(quote_at) into last_exit from public.prisma_agencia_diario where day=session_day and strategy=agent.strategy and message like 'Vendeu %';
        select count(*) into prior_losses from public.prisma_agencia_agentes where strategy=agent.strategy and day < session_day and day >= session_day-7 and closed>0 and wins=0;
      end if;
      for candidate in
        select code, array_agg(price order by ts desc) as prices from (
          select q.*, row_number() over(partition by code order by ts desc) as row_num
          from agencia_private.quotes q where code = any(fresh_codes)
          and ts >= (session_day::timestamp at time zone 'America/Sao_Paulo')
        ) ranked where row_num <= 3 group by code having count(*) = 3
        order by (array_agg(price order by ts desc))[1]::numeric / (array_agg(price order by ts desc))[3] desc, code
      loop
        select * into quote from agencia_private.quotes where code = candidate.code order by ts desc limit 1;
        marks := candidate.prices;
        if marks[1] >= marks[3] * 1.005 then
          if v2 then
            select coalesce((select extra_threshold from agencia_private.learning_profiles where day=session_day and strategy=agent.strategy and code=quote.code),0) into learned_extra;
            select avg(price) filter(where rn<=4), avg(price) filter(where rn>4),
              (max(price)-min(price))/nullif(avg(price),0),
              coalesce(max(volume) filter(where rn=1)>max(volume) filter(where rn=4),false)
              into recent_avg,older_avg,volatility,volume_ok
            from (select price,volume,row_number() over(order by ts desc) rn from agencia_private.quotes
              where code=quote.code and ts<=quote.ts and ts>=quote.ts-interval '20 minutes' order by ts desc limit 12) q
            having count(*)=12;
            if agent.closed >= 3 or agent.closed-agent.wins>=2 or (agent.position_code is null and agent.cash < 995000)
               or (last_exit is not null and quote.ts-last_exit<interval '15 minutes')
               or local_clock::time < time '10:20' or local_clock::time >= time '17:20'
               or recent_avg is null or older_avg is null or volatility is null or volatility > .025
               or recent_avg <= older_avg * ((case when prior_losses>=2 then 1.002 else 1.001 end) + learned_extra)
               or (agent.strategy='filtered' and not coalesce(volume_ok,false)) then
              insert into public.prisma_agencia_diario(day,strategy,quote_at,message)
              values(session_day,agent.strategy,quote.ts,format('V2: entrada %s rejeitada; operações=%s, perdas=%s, média recente=%s, anterior=%s, amplitude=%s, volume confirmado=%s, sessões anteriores sem ganhos=%s, confirmação adicional V3=%s.',quote.code,agent.closed,agent.closed-agent.wins,round(recent_avg,2),round(older_avg,2),round(volatility*100,2),coalesce(volume_ok,false),prior_losses,learned_extra));
              continue;
            end if;
          end if;
          if agent.strategy = 'trend' or (marks[1] > marks[2] and marks[2] > marks[3] and marks[1] > quote.opening) then
            signal := quote;
            agent.pending_side := 'Compra';
            note := format('Compra proposta em %s. Alta de %s%% nas três últimas cotações%s.', quote.code,
              round((marks[1] / marks[3]::numeric - 1) * 100,2),
              case when agent.strategy = 'filtered' then ', com altas consecutivas e preço acima da abertura' else '' end);
            if v2 then note := note || format(' V2: média recente %s vs %s; amplitude %s%%; volume confirmado %s; sessões sem ganhos %s; confirmação adicional V3=%s.',round(recent_avg,2),round(older_avg,2),round(volatility*100,2),coalesce(volume_ok,false),prior_losses,learned_extra); end if;
            exit;
          else
            insert into public.prisma_agencia_diario(day,strategy,quote_at,message)
            values(session_day,agent.strategy,quote.ts,format('Ficou de fora de %s. O filtro de sequência ou abertura barrou a entrada.',quote.code));
          end if;
        end if;
      end loop;
    end if;

    if signal.code is not null then
      agent.pending_code := signal.code;
      agent.pending_time := signal.ts;
      agent.pending_price := signal.price;
      agent.last_action := note;
      insert into public.prisma_agencia_diario(day,strategy,quote_at,message)
      values(session_day,agent.strategy,signal.ts,note);
    end if;
    agent.peak := greatest(agent.peak, agent.equity);
    agent.drawdown := greatest(agent.drawdown, agent.peak - agent.equity);
    update public.prisma_agencia_agentes set cash=agent.cash, equity=agent.equity, peak=agent.peak,
      drawdown=agent.drawdown, closed=agent.closed, wins=agent.wins, position_code=agent.position_code, cost=agent.cost,
      pending_code=agent.pending_code, pending_side=agent.pending_side, pending_time=agent.pending_time,
      pending_price=agent.pending_price, last_action=agent.last_action
    where day=session_day and strategy=agent.strategy;
  end loop;
end;
$$;

create function agencia_private.tick()
returns void language plpgsql set search_path = '' as $$
declare
  clock_now timestamptz := statement_timestamp();
  local_clock timestamp := clock_now at time zone 'America/Sao_Paulo';
  market_open boolean := extract(isodow from local_clock) between 1 and 5 and
    local_clock::time >= time '10:00' and local_clock::time < time '17:55';
  feed agencia_private.feed%rowtype;
  response record;
begin
  select * into feed from agencia_private.feed where singleton for update;
  if feed.request_id is not null then
    select status_code, content into response from net._http_response where id = feed.request_id;
    if found then
      if response.status_code = 200 and market_open then
        perform agencia_private.apply_quotes(response.content::jsonb, clock_now);
      end if;
      feed.request_id := null;
    elsif feed.requested_at < clock_now - interval '3 minutes' then
      feed.request_id := null;
    end if;
  end if;

  if market_open and feed.request_id is null then
    feed.request_id := net.http_get(
      url := 'https://brapi.dev/api/quote/PETR4,VALE3',
      headers := jsonb_build_object('Accept','application/json'),
      timeout_milliseconds := 12000
    );
    feed.requested_at := clock_now;
  end if;
  update agencia_private.feed set request_id=feed.request_id, requested_at=feed.requested_at where singleton;
  if not market_open then
    update public.prisma_agencia_pregoes set finished_at=clock_now where finished_at is null;
    delete from agencia_private.quotes where ts < clock_now - interval '7 days';
  end if;
end;
$$;

revoke all on all functions in schema agencia_private from public, anon, authenticated;
select cron.schedule('prisma-dev-agencia-pregao', '* 13-21 * * 1-5', 'select agencia_private.tick()');

-- Independent, read-only-to-operators supervisor for paper trading.
create table if not exists public.prisma_agencia_supervisor (
 day date not null, strategy text not null,
 evaluated_at timestamptz not null, session_finished boolean not null,
 daily_marked_pnl bigint not null, daily_drawdown bigint not null,
 daily_trades integer not null, daily_wins integer not null,
 open_position boolean not null, pending boolean not null,
 historical_sessions integer not null, historical_pnl bigint not null,
 historical_trades integer not null, historical_wins integer not null,
 v3_trades integer not null, v3_gain bigint not null, v3_loss bigint not null,
 profit_factor numeric, alerts text[] not null, recommendation text not null,
 primary key(day,strategy),
 foreign key(day,strategy) references public.prisma_agencia_agentes(day,strategy)
);
alter table public.prisma_agencia_supervisor enable row level security;
revoke all on public.prisma_agencia_supervisor from public,anon,authenticated;
grant select on public.prisma_agencia_supervisor to authenticated;
create policy "read simulated supervisor" on public.prisma_agencia_supervisor for select to authenticated using(true);

create or replace function agencia_private.supervise(p_day date,p_now timestamptz)
returns void language plpgsql set search_path='' as $sup$
declare s public.prisma_agencia_pregoes%rowtype; a public.prisma_agencia_agentes%rowtype;
 n int; pnl bigint; trades int; wins int; vn int; gain bigint; loss bigint;
 pf numeric; flags text[]; recommendation text; 
begin
 select * into s from public.prisma_agencia_pregoes where day=p_day;
 if not found then return; end if;
 for a in select * from public.prisma_agencia_agentes where day=p_day loop
  select count(*)::int,coalesce(sum(x.cash-1000000),0)::bigint,coalesce(sum(x.closed),0)::int,coalesce(sum(x.wins),0)::int
   into n,pnl,trades,wins
   from public.prisma_agencia_agentes x join public.prisma_agencia_pregoes h on h.day=x.day
   where x.strategy=a.strategy and x.position_code is null and x.pending_side is null and h.finished_at is not null
   and h.finished_at<=p_now and x.day in (select day from public.prisma_agencia_pregoes where day<=p_day and finished_at is not null and finished_at<=p_now order by day desc limit 30);
  select count(*)::int,coalesce(sum(greatest(t.net_proceeds-t.entry_cost,0)),0)::bigint,coalesce(sum(greatest(t.entry_cost-t.net_proceeds,0)),0)::bigint
   into vn,gain,loss
   from agencia_private.learning_trades t join public.prisma_agencia_pregoes h on h.day=t.day
   where t.strategy=a.strategy and h.finished_at is not null and h.finished_at<=p_now and t.exit_at<=p_now
   and t.day in (select day from public.prisma_agencia_pregoes where day<=p_day and finished_at is not null and finished_at<=p_now order by day desc limit 30);
  pf:=case when loss>0 then round(gain::numeric/loss,3) else null end;
  flags:=array[]::text[];
  if (s.finished_at is null and p_day=(p_now at time zone 'America/Sao_Paulo')::date and (p_now at time zone 'America/Sao_Paulo')::time between time '10:00' and time '17:55' and p_now-s.last_quote_at>interval '25 minutes') then flags:=array_append(flags,'Cotação desatualizada: mais de 25 min.'); end if;
  if s.finished_at is not null and (a.position_code is not null or a.pending_side is not null) then flags:=array_append(flags,'Fechamento incompleto: posição ou ordem pendente; resultado não realizado.'); end if;
  if a.drawdown>=50000 then flags:=array_append(flags,'Drawdown diário alcançou 5% do capital inicial.'); end if;
  if a.closed>=2 and a.wins=0 then flags:=array_append(flags,'Duas ou mais operações encerradas sem lucro nesta sessão.'); end if;
  if pnl<0 then flags:=array_append(flags,'Resultado líquido histórico negativo nas sessões encerradas e sem posições pendentes.'); end if;
  if vn<20 then flags:=array_append(flags,'Amostra V3 insuficiente: fator de lucro ainda não conclusivo.'); end if;
  recommendation:=case when (s.finished_at is not null and (a.position_code is not null or a.pending_side is not null)) or a.drawdown>=50000 then 'Revisão de risco prioritária'
    when vn>=20 and (gain<=loss or (pf is not null and pf<1.5)) then 'Revisar estratégia e manter somente em simulação'
    when vn<20 then 'Coletar mais dados; manter simulação'
    else 'Continuar validação em simulação' end;
  insert into public.prisma_agencia_supervisor values(p_day,a.strategy,p_now,s.finished_at is not null,a.equity-1000000,a.drawdown,a.closed,a.wins,a.position_code is not null,a.pending_side is not null,n,pnl,trades,wins,vn,gain,loss,pf,flags,recommendation)
  on conflict(day,strategy) do update set evaluated_at=excluded.evaluated_at,session_finished=excluded.session_finished,daily_marked_pnl=excluded.daily_marked_pnl,daily_drawdown=excluded.daily_drawdown,daily_trades=excluded.daily_trades,daily_wins=excluded.daily_wins,open_position=excluded.open_position,pending=excluded.pending,historical_sessions=excluded.historical_sessions,historical_pnl=excluded.historical_pnl,historical_trades=excluded.historical_trades,historical_wins=excluded.historical_wins,v3_trades=excluded.v3_trades,v3_gain=excluded.v3_gain,v3_loss=excluded.v3_loss,profit_factor=excluded.profit_factor,alerts=excluded.alerts,recommendation=excluded.recommendation;
 end loop;
end;
$sup$;
revoke all on function agencia_private.supervise(date,timestamptz) from public,anon,authenticated;
create or replace function agencia_private.supervisor_tick()
returns void language plpgsql set search_path='' as $sup$
declare d date; now_at timestamptz:=statement_timestamp();
begin
 select max(day) into d from public.prisma_agencia_pregoes where day<=(now_at at time zone 'America/Sao_Paulo')::date;
 if d is not null then perform agencia_private.supervise(d,now_at); end if;
end;
$sup$;
revoke all on function agencia_private.supervisor_tick() from public,anon,authenticated;

select cron.schedule('prisma-dev-supervisor','*/5 13-22 * * 1-5','select agencia_private.supervisor_tick()');
do $backfill$ declare d date; begin for d in select day from public.prisma_agencia_pregoes loop perform agencia_private.supervise(d,statement_timestamp()); end loop; end $backfill$;
