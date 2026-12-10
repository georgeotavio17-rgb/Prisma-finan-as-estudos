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

-- V4 ML laboratory: observational predictions only, isolated from trade execution.
create table agencia_private.ml_samples (
 day date not null, code text not null check(code in ('PETR4','VALE3')), signal_at timestamptz not null,
 features double precision[] not null check(cardinality(features)=8),
 probability double precision check(probability between 0 and 1), model_day date,
 target smallint check(target in (0,1)), net_pnl bigint, resolved_at timestamptz,
 status text not null default 'pending' check(status in ('pending','labeled','expired')),
 primary key(code,signal_at)
);
create index on agencia_private.ml_samples(day,status);
create table agencia_private.ml_models (
 day date primary key, weights double precision[] not null check(cardinality(weights)=8),
 trained_at timestamptz not null, split_day date not null, train_n int not null, validation_n int not null,
 validation_brier double precision not null, baseline_brier double precision not null,
 accuracy double precision not null, validated boolean not null
);
create table public.prisma_agencia_ml (
 day date primary key, evaluated_at timestamptz not null, samples int not null, labeled int not null,
 expired int not null, training_samples int not null, validation_samples int not null,
 brier double precision, baseline_brier double precision, accuracy double precision,
 model_status text not null, latest_predictions jsonb not null
);
alter table public.prisma_agencia_ml enable row level security;
revoke all on public.prisma_agencia_ml,agencia_private.ml_samples,agencia_private.ml_models from public,anon,authenticated;
grant select on public.prisma_agencia_ml to authenticated;
create policy "read simulated ml report" on public.prisma_agencia_ml for select to authenticated using(true);

create function agencia_private.ml_predict(w double precision[],x double precision[])
returns double precision language sql immutable strict set search_path='' as $ml$
 select 1.0/(1.0+exp(-greatest(-30.0,least(30.0,(select sum(w[i]*x[i]) from generate_series(1,8) i)))))
$ml$;
create function agencia_private.ml_train(p_day date,p_now timestamptz)
returns void language plpgsql set search_path='' as $ml$
declare cutoff date; nd int; n int; v int; positives int; vp int; base double precision; w double precision[]:=array_fill(0.0::double precision,array[8]);
 grad double precision[]; j int; epoch int; rec record; err double precision; pred double precision; br double precision; bb double precision; acc double precision;
begin
 if exists(select 1 from agencia_private.ml_models where day=p_day) then return; end if;
 select count(distinct day) into nd from agencia_private.ml_samples where day<p_day and day>=p_day-90 and status='labeled' and resolved_at<p_now;
 if nd<8 then return; end if;
 select day into cutoff from (select distinct day from agencia_private.ml_samples where day<p_day and day>=p_day-90 and status='labeled' and resolved_at<p_now order by day desc limit greatest(2,ceil(nd*.2)::int)) d order by day limit 1;
 select count(*) filter(where day<cutoff),count(*) filter(where day>=cutoff),coalesce(sum(target) filter(where day<cutoff),0),coalesce(sum(target) filter(where day>=cutoff),0)
 into n,v,positives,vp from agencia_private.ml_samples where day<p_day and day>=p_day-90 and status='labeled' and resolved_at<p_now;
 if n<80 or v<30 or positives<10 or n-positives<10 or vp<5 or v-vp<5 then return; end if;
 base:=positives::double precision/n;
 for epoch in 1..100 loop
  grad:=array_fill(0.0::double precision,array[8]);
  for rec in select features,target from agencia_private.ml_samples where day<cutoff and day>=p_day-90 and status='labeled' and resolved_at<p_now loop
   err:=agencia_private.ml_predict(w,rec.features)-rec.target;
   for j in 1..8 loop grad[j]:=grad[j]+err*rec.features[j]; end loop;
  end loop;
  for j in 1..8 loop w[j]:=w[j]-.08*(grad[j]/n+case when j=1 then 0 else .02*w[j] end); end loop;
 end loop;
 select avg(power(prob-target,2)),avg(power(base-target,2)),avg(case when (prob>=.5)=(target=1) then 1.0 else 0.0 end) into br,bb,acc
 from (select target,agencia_private.ml_predict(w,features) prob from agencia_private.ml_samples where day>=cutoff and day<p_day and status='labeled' and resolved_at<p_now) x;
 insert into agencia_private.ml_models values(p_day,w,p_now,cutoff,n,v,br,bb,acc,br<bb) on conflict do nothing;
end;
$ml$;
create function agencia_private.ml_tick(p_now timestamptz default statement_timestamp())
returns void language plpgsql set search_path='' as $ml$
declare now_at timestamptz:=p_now; d date:=(now_at at time zone 'America/Sao_Paulo')::date;
 q record; sample record; entry_q record; exit_q record; marks bigint[]; vols bigint[]; f double precision[]; momentum double precision; trend double precision; amplitude double precision; opening_gap double precision;
 model agencia_private.ml_models%rowtype; cost bigint; proceeds bigint; latest timestamptz; n int; labeled_n int; expired_n int; preds jsonb;
begin
 if extract(isodow from d)>5 then return; end if;
 -- Labels use the next quote within 4 minutes, then first quote at/after 15 minutes of holding.
 for sample in select * from agencia_private.ml_samples where status='pending' loop
  select max(ts) into latest from agencia_private.quotes where code=sample.code and ts<=now_at and (ts at time zone 'America/Sao_Paulo')::date=sample.day;
  select ts,price into entry_q from agencia_private.quotes where code=sample.code and ts<=now_at and ts>sample.signal_at and ts<=sample.signal_at+interval '4 minutes' order by ts limit 1;
  if entry_q.ts is not null then
   select ts,price into exit_q from agencia_private.quotes where code=sample.code and ts<=now_at and ts>=entry_q.ts+interval '15 minutes' and ts<=entry_q.ts+interval '19 minutes' and (ts at time zone 'America/Sao_Paulo')::date=sample.day order by ts limit 1;
   if exit_q.ts is not null then
    cost:=ceil(entry_q.price*1.0005)::bigint*100; cost:=cost+round(cost/1000.0);
    proceeds:=greatest(1,floor(exit_q.price*.9995))::bigint*100; proceeds:=proceeds-round(proceeds/1000.0);
    update agencia_private.ml_samples set target=case when proceeds>cost then 1 else 0 end,net_pnl=proceeds-cost,resolved_at=now_at,status='labeled' where code=sample.code and signal_at=sample.signal_at;
    continue;
   end if;
  end if;
  if sample.day<d or latest>sample.signal_at+interval '24 minutes' or exists(select 1 from public.prisma_agencia_pregoes where day=sample.day and finished_at is not null) then
   update agencia_private.ml_samples set status='expired',resolved_at=now_at where code=sample.code and signal_at=sample.signal_at;
  end if;
 end loop;
 if exists(select 1 from public.prisma_agencia_pregoes where day=d) then
  perform agencia_private.ml_train(d,now_at);
  select * into model from agencia_private.ml_models where day=d;
  for q in select distinct on(code) code,ts,price,opening from agencia_private.quotes where (ts at time zone 'America/Sao_Paulo')::date=d and ts<=now_at and ts>=now_at-interval '25 minutes' order by code,ts desc loop
   if (q.ts at time zone 'America/Sao_Paulo')::time not between time '10:20' and time '17:20' or exists(select 1 from agencia_private.ml_samples where code=q.code and signal_at>=q.ts-interval '24 minutes') then continue; end if;
   select array_agg(price order by ts desc),array_agg(volume order by ts desc) into marks,vols from (select price,volume,ts from agencia_private.quotes where code=q.code and ts<=q.ts and ts>=q.ts-interval '20 minutes' order by ts desc limit 12) a;
   if cardinality(marks) is distinct from 12 or q.opening is null or q.opening<=0 then continue; end if;
   momentum:=(marks[1]::double precision/marks[3]-1)*100;
   trend:=((select avg(x) from unnest(marks[1:4]) x)/(select avg(x) from unnest(marks[5:12]) x)-1)*100;
   amplitude:=(select (max(x)-min(x))/avg(x)*100 from unnest(marks) x);
   opening_gap:=(q.price::double precision/q.opening-1)*100;
   f:=array[1.0::double precision,greatest(-3.0,least(3.0,momentum)),greatest(-3.0,least(3.0,trend)),greatest(0.0,least(3.0,amplitude)),greatest(-3.0,least(3.0,opening_gap)),case when vols[1]>vols[4] then 1.0 else 0.0 end,greatest(-3.0,least(3.0,momentum*trend)),case when q.code='PETR4' then 1.0 else 0.0 end];
   insert into agencia_private.ml_samples(day,code,signal_at,features,probability,model_day) values(d,q.code,q.ts,f,case when model.day is not null then agencia_private.ml_predict(model.weights,f) end,model.day) on conflict do nothing;
  end loop;
  select count(*),count(*) filter(where status='labeled'),count(*) filter(where status='expired') into n,labeled_n,expired_n from agencia_private.ml_samples where day<=d;
  select coalesce(jsonb_agg(jsonb_build_object('code',x.code,'signal_at',x.signal_at,'probability',x.probability,'status',x.status,'net_pnl',x.net_pnl)),'[]'::jsonb) into preds from (select distinct on(code) * from agencia_private.ml_samples where day=d order by code,signal_at desc) x;
  insert into public.prisma_agencia_ml values(d,now_at,n,labeled_n,expired_n,coalesce(model.train_n,0),coalesce(model.validation_n,0),model.validation_brier,model.baseline_brier,model.accuracy,case when model.day is null then 'collecting' when model.validated then 'shadow_validated' else 'shadow_not_validated' end,preds)
  on conflict(day) do update set evaluated_at=excluded.evaluated_at,samples=excluded.samples,labeled=excluded.labeled,expired=excluded.expired,training_samples=excluded.training_samples,validation_samples=excluded.validation_samples,brier=excluded.brier,baseline_brier=excluded.baseline_brier,accuracy=excluded.accuracy,model_status=excluded.model_status,latest_predictions=excluded.latest_predictions;
 end if;
end;
$ml$;
revoke all on function agencia_private.ml_predict(double precision[],double precision[]),agencia_private.ml_train(date,timestamptz),agencia_private.ml_tick(timestamptz) from public,anon,authenticated;

select cron.schedule('prisma-dev-ml-lab','*/5 13-22 * * 1-5','select agencia_private.ml_tick()');
select agencia_private.ml_tick();

-- AI Researcher reports: no ability to place orders or alter strategy parameters.
create table if not exists public.prisma_agencia_pesquisa (
 day date primary key, evaluated_at timestamptz not null default now(), report jsonb not null,
 check(jsonb_typeof(report)='object')
);
alter table public.prisma_agencia_pesquisa enable row level security;
revoke all on public.prisma_agencia_pesquisa from public,anon,authenticated;
grant select on public.prisma_agencia_pesquisa to authenticated;
create policy "read simulated research" on public.prisma_agencia_pesquisa for select to authenticated using(true);

-- Research universe expansion, separate from the operator feed.
create table public.prisma_agencia_universo (
 code text primary key, name text not null, sector text not null, research_enabled boolean not null, paper_trading_enabled boolean not null,
 source text not null
);
insert into public.prisma_agencia_universo values
('PETR4','Petrobras','Petróleo e gás',true,true,'brapi'),
('VALE3','Vale','Mineração',true,true,'brapi'),
('ITUB4','Itaú Unibanco','Financeiro',true,false,'brapi'),
('MGLU3','Magazine Luiza','Varejo',true,false,'brapi'),
('BBAS3','Banco do Brasil','Financeiro',false,false,'Aguardando acesso'),
('BBDC4','Bradesco','Financeiro',false,false,'Aguardando acesso'),
('WEGE3','WEG','Indústria',false,false,'Aguardando acesso'),
('B3SA3','B3','Infraestrutura financeira',false,false,'Aguardando acesso'),
('BOVA11','ETF Ibovespa','Diversificado',false,false,'Aguardando acesso');
create table agencia_private.research_feed (
 code text primary key references public.prisma_agencia_universo(code), request_id bigint, requested_at timestamptz,
 last_http integer,last_result text,last_checked timestamptz,
 accepted int not null default 0,duplicates int not null default 0,rejected int not null default 0
);
insert into agencia_private.research_feed(code) values('ITUB4'),('MGLU3');
create table public.prisma_agencia_qualidade (
 day date not null, code text not null references public.prisma_agencia_universo(code),
 evaluated_at timestamptz not null,samples int not null,latest_quote timestamptz,
 missing_volume int not null,largest_gap_minutes numeric,latest_lag_minutes numeric,
 status text not null,last_http integer,last_result text,
 accepted int,duplicates int,rejected int,primary key(day,code)
);
alter table public.prisma_agencia_universo enable row level security;
alter table public.prisma_agencia_qualidade enable row level security;
revoke all on public.prisma_agencia_universo,public.prisma_agencia_qualidade,agencia_private.research_feed from public,anon,authenticated;
grant select on public.prisma_agencia_universo,public.prisma_agencia_qualidade to authenticated;
create policy "read simulated universe" on public.prisma_agencia_universo for select to authenticated using(true);
create policy "read simulated quality" on public.prisma_agencia_qualidade for select to authenticated using(true);
alter table agencia_private.ml_samples drop constraint if exists ml_samples_code_check;
alter table agencia_private.ml_samples add constraint ml_samples_code_check check(code in ('PETR4','VALE3','ITUB4','MGLU3'));

create function agencia_private.ingest_research_quote(p_code text,p_payload jsonb,p_now timestamptz)
returns text language plpgsql set search_path='' as $research$
declare item jsonb; qt timestamptz; price_cents bigint; opening_cents bigint; vol bigint;
begin
 if p_code not in ('ITUB4','MGLU3') or jsonb_typeof(p_payload->'results') is distinct from 'array' then return 'invalid'; end if;
 select value into item from jsonb_array_elements(p_payload->'results') where value->>'symbol'=p_code limit 1;
 if item is null or item->>'currency' is distinct from 'BRL' then return 'invalid'; end if;
 begin
 qt:=(item->>'regularMarketTime')::timestamptz;
 price_cents:=round((item->>'regularMarketPrice')::numeric*100)::bigint;
 opening_cents:=round((item->>'regularMarketOpen')::numeric*100)::bigint;
 vol:=case when (item->>'regularMarketVolume') ~ '^[0-9]{1,18}$' then (item->>'regularMarketVolume')::bigint else null end;
 exception when data_exception then return 'invalid'; end;
 if qt is null or price_cents is null or price_cents not between 1 and 100000000 or opening_cents is null or opening_cents<=0 or qt>p_now or qt<p_now-interval '25 minutes'
 or (qt at time zone 'America/Sao_Paulo')::date<>(p_now at time zone 'America/Sao_Paulo')::date
 or (qt at time zone 'America/Sao_Paulo')::time not between time '10:00' and time '17:54:59'
 then return 'invalid'; end if;
 if exists(select 1 from agencia_private.quotes where code=p_code and ts>=qt) then return 'duplicate'; end if;
 insert into agencia_private.quotes(code,ts,price,opening,volume) values(p_code,qt,price_cents,opening_cents,vol) on conflict do nothing;
 if found then return 'accepted'; else return 'duplicate'; end if;
end;
$research$;

create function agencia_private.research_quality(p_now timestamptz)
returns void language plpgsql set search_path='' as $research$
declare d date:=(p_now at time zone 'America/Sao_Paulo')::date; u record; n int; missing int; last_at timestamptz; gap numeric; lag_m numeric; state text; f agencia_private.research_feed%rowtype; market_active boolean;
begin
 market_active:=(p_now at time zone 'America/Sao_Paulo')::time between time '10:00' and time '17:55';
 for u in select * from public.prisma_agencia_universo where research_enabled loop
  select count(*),count(*) filter(where volume is null),max(ts),round(max(extract(epoch from ts-prior))/60,2)
  into n,missing,last_at,gap from (select ts,volume,lag(ts) over(order by ts) prior from agencia_private.quotes where code=u.code and (ts at time zone 'America/Sao_Paulo')::date=d and ts<=p_now) q;
  lag_m:=case when last_at is not null then round(extract(epoch from p_now-last_at)/60,2) end;
  select * into f from agencia_private.research_feed where code=u.code;
  state:=case when n=0 then 'awaiting_data' when market_active and lag_m>25 then 'stale' when market_active and (f.last_result='timeout' or (f.last_http is not null and f.last_http<>200)) then 'feed_error' when missing>0 or gap>15 then 'partial' when not market_active then 'closed' else 'observed' end;
  insert into public.prisma_agencia_qualidade values(d,u.code,p_now,n,last_at,missing,gap,lag_m,state,f.last_http,f.last_result,f.accepted,f.duplicates,f.rejected)
  on conflict(day,code) do update set evaluated_at=excluded.evaluated_at,samples=excluded.samples,latest_quote=excluded.latest_quote,missing_volume=excluded.missing_volume,largest_gap_minutes=excluded.largest_gap_minutes,latest_lag_minutes=excluded.latest_lag_minutes,status=excluded.status,last_http=excluded.last_http,last_result=excluded.last_result,accepted=excluded.accepted,duplicates=excluded.duplicates,rejected=excluded.rejected;
 end loop;
end;
$research$;

create function agencia_private.research_feed_tick()
returns void language plpgsql set search_path='' as $research$
declare now_at timestamptz:=statement_timestamp(); local_clock timestamp:=now_at at time zone 'America/Sao_Paulo'; f agencia_private.research_feed%rowtype; response record; outcome text; market_open boolean;
begin
 if extract(isodow from local_clock)>5 then return; end if;
 market_open:=local_clock::time between time '10:00' and time '17:54:59';
 for f in select * from agencia_private.research_feed for update loop
  if f.request_id is not null then
   select status_code,content into response from net._http_response where id=f.request_id;
   if found then
    outcome:='http_error';
    if response.status_code=200 and market_open then
     begin outcome:=agencia_private.ingest_research_quote(f.code,response.content::jsonb,now_at); exception when data_exception then outcome:='invalid'; end;
    end if;
    f.last_http:=response.status_code; f.last_result:=outcome; f.last_checked:=now_at;
    f.accepted:=f.accepted+case when outcome='accepted' then 1 else 0 end;
    f.duplicates:=f.duplicates+case when outcome='duplicate' then 1 else 0 end;
    f.rejected:=f.rejected+case when outcome in ('invalid','http_error') then 1 else 0 end;
    f.request_id:=null;
   elsif f.requested_at<now_at-interval '3 minutes' then
    f.request_id:=null; f.last_result:='timeout'; f.last_http:=null; f.last_checked:=now_at; f.rejected:=f.rejected+1;
   end if;
  end if;
  if market_open and f.request_id is null then
   f.request_id:=net.http_get(url:='https://brapi.dev/api/quote/'||f.code,headers:=jsonb_build_object('Accept','application/json'),timeout_milliseconds:=12000);
   f.requested_at:=now_at;
  end if;
  update agencia_private.research_feed set request_id=f.request_id,requested_at=f.requested_at,last_http=f.last_http,last_result=f.last_result,last_checked=f.last_checked,accepted=f.accepted,duplicates=f.duplicates,rejected=f.rejected where code=f.code;
 end loop;
 perform agencia_private.research_quality(now_at);
end;
$research$;
revoke all on function agencia_private.ingest_research_quote(text,jsonb,timestamptz),agencia_private.research_quality(timestamptz),agencia_private.research_feed_tick() from public,anon,authenticated;

select cron.schedule('prisma-dev-research-feed','* 13-22 * * 1-5','select agencia_private.research_feed_tick()');
select agencia_private.research_feed_tick();

-- Indicators from observed quotes, not exchange-certified OHLC/trades.
create table public.prisma_agencia_indicadores (
 day date not null, code text not null references public.prisma_agencia_universo(code),
 bar_end timestamptz not null, computed_at timestamptz not null,
 samples integer not null, close_cents bigint not null, sma20 numeric,
 rsi14 numeric, macd numeric, macd_signal numeric, bollinger_upper numeric,bollinger_lower numeric,
 atr14_observed numeric, vwap_proxy numeric, quality text not null,
 primary key(code,bar_end)
);
alter table public.prisma_agencia_indicadores enable row level security;
revoke all on public.prisma_agencia_indicadores from public,anon,authenticated;
grant select on public.prisma_agencia_indicadores to authenticated;
create policy "read experimental indicators" on public.prisma_agencia_indicadores for select to authenticated using(true);

create function agencia_private.indicator_tick(p_now timestamptz default statement_timestamp())
returns void language plpgsql set search_path='' as $ind$
declare d date:=(p_now at time zone 'America/Sao_Paulo')::date; u record; b record; cutoff timestamptz;
 n integer; contiguous integer; previous_end timestamptz; prev numeric; tr numeric; delta numeric; g numeric; l numeric;
 gain_avg numeric; loss_avg numeric; atr numeric; ema12 numeric; ema26 numeric; macd_v numeric; sig numeric;
 closes numeric[]; sma numeric; sd numeric; rs numeric; v_num numeric; v_den numeric; v_ok boolean; q text;
begin
 if extract(isodow from d)>5 then return; end if;
 for u in select code from public.prisma_agencia_universo where research_enabled loop
  select max(ts) into cutoff from agencia_private.quotes where code=u.code and (ts at time zone 'America/Sao_Paulo')::date=d and ts<=p_now;
  if cutoff is null then continue; end if;
  n:=0; contiguous:=0; previous_end:=null; prev:=null; gain_avg:=0; loss_avg:=0; atr:=0; ema12:=null; ema26:=null; sig:=null; closes:=array[]::numeric[]; v_num:=0; v_den:=0; v_ok:=true;
  for b in with raw as (
    select ts,price,volume,lag(volume) over(order by ts) pv,lag(ts) over(order by ts) pt
    from agencia_private.quotes where code=u.code and (ts at time zone 'America/Sao_Paulo')::date=d and ts<=cutoff
  ), bars as (
    select date_bin('5 minutes',ts,'2000-01-01'::timestamptz)+interval '5 minutes' as bar_end,
      count(*)::int as cnt,max(price)::numeric as hi,min(price)::numeric as lo,(array_agg(price order by ts desc))[1]::numeric as cp,
      sum(case when volume is not null and pv is not null and volume>=pv and ts-pt<=interval '5 minutes' then (volume-pv)::numeric*price else 0 end) as vn,
      sum(case when volume is not null and pv is not null and volume>=pv and ts-pt<=interval '5 minutes' then volume-pv else 0 end) as vd,
      bool_and(volume is not null and (pt is null or (pv is not null and volume>=pv and ts-pt<=interval '5 minutes'))) as vok
    from raw group by 1
  ) select * from bars where bar_end<=cutoff order by bar_end loop
    if b.cnt<3 or (previous_end is not null and b.bar_end-previous_end<>interval '5 minutes') then
      contiguous:=0; prev:=null; gain_avg:=0; loss_avg:=0; atr:=0; ema12:=null; ema26:=null; sig:=null; closes:=array[]::numeric[]; v_ok:=false;
    end if;
    previous_end:=b.bar_end; n:=n+1; contiguous:=contiguous+1;
    if b.cnt<3 then contiguous:=0; previous_end:=null; continue; end if;
    closes:=array_append(closes,b.cp); if cardinality(closes)>20 then closes:=closes[2:21]; end if;
    tr:=case when prev is null then b.hi-b.lo else greatest(b.hi-b.lo,abs(b.hi-prev),abs(b.lo-prev)) end;
    if contiguous<=14 then atr:=atr+tr/14; else atr:=(atr*13+tr)/14; end if;
    if prev is not null then delta:=b.cp-prev; g:=greatest(delta,0); l:=greatest(-delta,0);
      if contiguous<=15 then gain_avg:=gain_avg+g/14;loss_avg:=loss_avg+l/14; else gain_avg:=(gain_avg*13+g)/14;loss_avg:=(loss_avg*13+l)/14;end if;
    end if;
    ema12:=case when ema12 is null then b.cp else ema12+(b.cp-ema12)*2/13 end;
    ema26:=case when ema26 is null then b.cp else ema26+(b.cp-ema26)*2/27 end;
    macd_v:=ema12-ema26;
    if contiguous>=26 then sig:=case when sig is null then macd_v else sig+(macd_v-sig)*2/10 end; end if;
    v_num:=v_num+b.vn;v_den:=v_den+b.vd;v_ok:=v_ok and b.vok;
    sma:=null;sd:=null;rs:=null;
    if cardinality(closes)=20 then select avg(x),stddev_pop(x) into sma,sd from unnest(closes) x;end if;
    if contiguous>=15 then rs:=case when gain_avg=0 and loss_avg=0 then 50 when loss_avg=0 then 100 else 100-100/(1+gain_avg/loss_avg) end;end if;
    q:=case when contiguous<34 then 'warming_up' when not v_ok then 'partial_volume' else 'observed' end;
    insert into public.prisma_agencia_indicadores values(d,u.code,b.bar_end,p_now,b.cnt,b.cp::bigint,round(sma/100,4),round(rs,2),
      case when contiguous>=26 then round(macd_v/100,4) end,case when contiguous>=34 then round(sig/100,4) end,
      round((sma+2*sd)/100,4),round((sma-2*sd)/100,4),case when contiguous>=14 then round(atr/100,4) end,
      case when v_ok and v_den>0 then round(v_num/v_den/100,4) end,q)
    on conflict(code,bar_end) do nothing;
    prev:=b.cp;
  end loop;
 end loop;
end;
$ind$;
revoke all on function agencia_private.indicator_tick(timestamptz) from public,anon,authenticated;

-- Separate daily data, only imported from user-supplied authorized files.
create table agencia_private.daily_history (
 day date not null, code text not null references public.prisma_agencia_universo(code),
 open_cents bigint not null, high_cents bigint not null, low_cents bigint not null, close_cents bigint not null,
 volume_qty bigint not null, turnover_cents bigint not null, trades integer not null,
 source_file text not null, source_sha256 text not null, imported_at timestamptz not null default now(),
 primary key(code,day),
 check(open_cents>0 and close_cents>0 and low_cents>0 and high_cents>=greatest(open_cents,close_cents,low_cents) and low_cents<=least(open_cents,close_cents)),
 check(volume_qty>=0 and turnover_cents>=0 and trades>=0)
);
create table public.prisma_agencia_historico_status (
 code text primary key references public.prisma_agencia_universo(code), records integer not null default 0,
 first_day date,last_day date,updated_at timestamptz not null default now()
);
insert into public.prisma_agencia_historico_status(code) select code from public.prisma_agencia_universo;
alter table public.prisma_agencia_historico_status enable row level security;
revoke all on agencia_private.daily_history,public.prisma_agencia_historico_status from public,anon,authenticated;
grant select on public.prisma_agencia_historico_status to authenticated;
create policy "read historical coverage" on public.prisma_agencia_historico_status for select to authenticated using(true);
create function agencia_private.refresh_daily_history_status()
returns void language sql set search_path='' as $history$
 update public.prisma_agencia_historico_status s set records=(select count(*) from agencia_private.daily_history h where h.code=s.code),
 first_day=(select min(day) from agencia_private.daily_history h where h.code=s.code),
 last_day=(select max(day) from agencia_private.daily_history h where h.code=s.code),updated_at=now()
$history$;
revoke all on function agencia_private.refresh_daily_history_status() from public,anon,authenticated;
-- Record actual collection time only for new ML observations, preserving old records.
alter table agencia_private.ml_samples add column captured_at timestamptz;
alter table agencia_private.ml_samples alter column captured_at set default statement_timestamp();
create view agencia_private.ml_research_features as
select m.day,m.code,m.signal_at,m.features,m.target,m.net_pnl,
 case when i.rsi14 is not null and i.macd is not null and i.macd_signal is not null and i.sma20 is not null
 and i.bollinger_upper is not null and i.bollinger_lower is not null and i.atr14_observed is not null
 then array[(i.rsi14-50)/50, i.macd/(i.close_cents/100.0),i.macd_signal/(i.close_cents/100.0),
 (i.close_cents/100.0-i.sma20)/i.sma20,(i.bollinger_upper-i.bollinger_lower)/i.sma20,
 i.atr14_observed/(i.close_cents/100.0)]::double precision[] end as technical
from agencia_private.ml_samples m
join public.prisma_agencia_pregoes p on p.day=m.day and p.finished_at is not null
left join lateral (select * from public.prisma_agencia_indicadores i where i.code=m.code and i.bar_end<=m.signal_at and i.bar_end>=m.signal_at-interval '10 minutes' and i.computed_at<=m.captured_at order by i.bar_end desc limit 1) i on true
where m.status='labeled';
revoke all on agencia_private.ml_research_features from public,anon,authenticated;
select cron.schedule('prisma-dev-indicators','*/5 13-22 * * 1-5','select agencia_private.indicator_tick()');
select agencia_private.indicator_tick();

-- Historical diagnostics: daily data separate from intraday.
create table public.prisma_agencia_indicadores_diarios (
 code text not null references public.prisma_agencia_universo(code), day date not null,
 sma20 numeric,rsi14 numeric,macd numeric,macd_signal numeric,bollinger_upper numeric,bollinger_lower numeric,atr14 numeric,average_trade_price numeric,
 primary key(code,day)
);
alter table public.prisma_agencia_indicadores_diarios enable row level security;
revoke all on public.prisma_agencia_indicadores_diarios from public,anon,authenticated;
grant select on public.prisma_agencia_indicadores_diarios to authenticated;
create policy "read daily research indicators" on public.prisma_agencia_indicadores_diarios for select to authenticated using(true);
create table public.prisma_agencia_backtest_diario (
 dataset text primary key, evaluated_at timestamptz not null default now(),report jsonb not null
);
alter table public.prisma_agencia_backtest_diario enable row level security;
revoke all on public.prisma_agencia_backtest_diario from public,anon,authenticated;
grant select on public.prisma_agencia_backtest_diario to authenticated;
create policy "read daily experimental backtest" on public.prisma_agencia_backtest_diario for select to authenticated using(true);
create function agencia_private.refresh_daily_indicators()
returns void language plpgsql set search_path='' as $daily$
declare u record;r record;n int;prev numeric;cp numeric;delta numeric;g numeric;l numeric;ga numeric;la numeric;tr numeric;atr numeric;e12 numeric;e26 numeric;mac numeric;sig numeric;closes numeric[];sma numeric;sd numeric;rs numeric;
begin
 for u in select distinct code from agencia_private.daily_history loop
 n:=0;prev:=null;ga:=0;la:=0;atr:=0;e12:=null;e26:=null;sig:=null;closes:=array[]::numeric[];
 for r in select * from agencia_private.daily_history where code=u.code order by day loop
 n:=n+1;cp:=r.close_cents;closes:=array_append(closes,cp);if cardinality(closes)>20 then closes:=closes[2:21];end if;
 tr:=case when prev is null then r.high_cents-r.low_cents else greatest(r.high_cents-r.low_cents,abs(r.high_cents-prev),abs(r.low_cents-prev)) end;
 if n<=14 then atr:=atr+tr/14;else atr:=round((atr*13+tr)/14,10);end if;
 if prev is not null then delta:=cp-prev;g:=greatest(delta,0);l:=greatest(-delta,0);
 if n<=15 then ga:=ga+g/14;la:=la+l/14;else ga:=round((ga*13+g)/14,10);la:=round((la*13+l)/14,10);end if;end if;
 e12:=case when e12 is null then cp else round(e12+(cp-e12)*2/13,10) end;
 e26:=case when e26 is null then cp else round(e26+(cp-e26)*2/27,10) end;
 mac:=e12-e26;if n>=26 then sig:=case when sig is null then mac else round(sig+(mac-sig)*2/10,10) end;end if;
 sma:=null;sd:=null;rs:=null;if cardinality(closes)=20 then select avg(x),stddev_pop(x) into sma,sd from unnest(closes) x;end if;
 if n>=15 then rs:=case when ga=0 and la=0 then 50 when la=0 then 100 else 100-100/(1+ga/la) end;end if;
 insert into public.prisma_agencia_indicadores_diarios values(u.code,r.day,round(sma/100,4),round(rs,2),case when n>=26 then round(mac/100,4) end,case when n>=34 then round(sig/100,4) end,round((sma+2*sd)/100,4),round((sma-2*sd)/100,4),case when n>=14 then round(atr/100,4) end,round(r.turnover_cents::numeric/nullif(r.volume_qty,0)/100,4))
 on conflict(code,day) do update set sma20=excluded.sma20,rsi14=excluded.rsi14,macd=excluded.macd,macd_signal=excluded.macd_signal,bollinger_upper=excluded.bollinger_upper,bollinger_lower=excluded.bollinger_lower,atr14=excluded.atr14,average_trade_price=excluded.average_trade_price;
 prev:=cp;
 end loop;end loop;
end;
$daily$;
revoke all on function agencia_private.refresh_daily_indicators() from public,anon,authenticated;
select agencia_private.refresh_daily_indicators();
select agencia_private.refresh_daily_history_status();

-- Strategist v1: predefined hypotheses, independent historical evaluation only.
create table public.prisma_agencia_estrategista (
 run_day date primary key, evaluated_at timestamptz not null, report jsonb not null
);
alter table public.prisma_agencia_estrategista enable row level security;
revoke all on public.prisma_agencia_estrategista from public,anon,authenticated;
grant select on public.prisma_agencia_estrategista to authenticated;
create policy "read quantitative research" on public.prisma_agencia_estrategista for select to authenticated using(true);
create function agencia_private.quantitative_strategist(p_now timestamptz default statement_timestamp())
returns void language plpgsql set search_path='' as $quant$
declare result jsonb; coverage int; max_day date; n_assets int; run_day date:=(p_now at time zone 'America/Cuiaba')::date;
begin
 select count(*),max(day),count(distinct code) into coverage,max_day,n_assets from agencia_private.daily_history where day<run_day;
 if coverage=0 then return; end if;
 with raw as (
 select code,day,open_cents,high_cents,low_cents,close_cents,volume_qty,
 lag(close_cents) over w as prev,
 lag(close_cents,5) over w as prev5,
 lag(close_cents,20) over w as prev20,
 avg(close_cents) over (partition by code order by day rows between 19 preceding and current row) sma20,
 stddev_pop(close_cents) over (partition by code order by day rows between 19 preceding and current row) sd20,
 avg(volume_qty) over (partition by code order by day rows between 19 preceding and current row) vol20,
 max(high_cents) over (partition by code order by day rows between 20 preceding and 1 preceding) high20,
 count(*) over (partition by code order by day rows between 20 preceding and current row) obs
 from agencia_private.daily_history where day<run_day window w as(partition by code order by day)
 ), features as (
 select *,close_cents::numeric/nullif(prev5,0)-1 r5,close_cents::numeric/nullif(prev20,0)-1 r20,
 (close_cents-sma20)/nullif(sd20,0) z,volume_qty/nullif(vol20,0) vr,
 max(abs(close_cents::numeric/nullif(prev,0)-1)) over(partition by code order by day rows between 19 preceding and current row) max_jump
 from raw
 ), hypotheses as (
 select f.code,f.day,f.open_cents,f.close_cents,h.name,
 coalesce(h.signal and f.obs>=21 and f.max_jump<=.20,false) signal
 from features f cross join lateral (values
 ('SMA20',f.close_cents>f.sma20),
 ('Reversão média',f.z< -1.5),
 ('Momentum 20d',f.r20>.05),
 ('Rompimento 20d',f.close_cents>f.high20),
 ('Momentum + volume',f.r5>.025 and f.vr>1.5),
 ('Reversão curta',f.r5< -.05),
 ('Momentum seletivo',f.r20>.10 and f.vr>1.5),
 ('Rompimento + volume',f.close_cents>f.high20 and f.vr>1.5),
 ('Reversão extrema',f.z< -2),
 ('Tendência moderada',f.close_cents>f.sma20 and f.r20 between .02 and .08),
 ('Referência comprada',true)
 ) h(name,signal)
 ), timed as (
 select *,lag(signal) over(partition by code,name order by day) as selected from hypotheses
 ), daily as (
 select name,day,count(*) filter(where selected)::int as trades,
 coalesce(avg(close_cents::numeric/open_cents*.9995/1.0005*.999/1.001-1) filter(where selected),0) ret,
 coalesce(avg(close_cents::numeric/open_cents*.999/1.001*.998/1.002-1) filter(where selected),0) stress
 from timed group by name,day
 ), periods as (
 select *,case when day<'2025-01-01' then 'train' when day<'2026-01-01' then 'validation' when day<='2026-12-09' then 'diagnostic' when day>'2026-12-10' then 'forward' else 'excluded' end period from daily
 ), equity as (
 select *,exp(sum(ln(1+ret)) over(partition by name,period order by day)) equity from periods where period<>'excluded'
 ), risk as (
 select *,equity/greatest(1,max(equity) over(partition by name,period order by day))-1 dd from equity
 ), metrics as (
 select name,period,count(*)::int days,count(*) filter(where trades>0)::int active_days,sum(trades)::int signals,
 round((exp(sum(ln(1+ret)))-1)*100,4) return_pct,
 round((exp(sum(ln(1+stress)))-1)*100,4) stress_pct,
 round(min(dd)*100,4) drawdown_pct,
 round(avg(ret)/nullif(stddev_samp(ret),0)*sqrt(252::numeric),4) sharpe,
 round(sum(greatest(ret,0))/nullif(sum(greatest(-ret,0)),0),4) profit_factor,
 round(avg(ret)*100,6) mean_daily_pct
 from risk group by name,period
 ), grouped as (
 select name,jsonb_object_agg(period,to_jsonb(metrics)-'name'-'period') periods from metrics group by name
 ), verdicts as (
 select name,periods,
 case when name='Referência comprada' then 'benchmark'
 when coalesce((periods->'train'->>'return_pct')::numeric,0)>0
 and coalesce((periods->'validation'->>'return_pct')::numeric,0)>0
 and coalesce((periods->'validation'->>'stress_pct')::numeric,0)>0
 and coalesce((periods->'validation'->>'sharpe')::numeric,0)>1
 and coalesce((periods->'validation'->>'profit_factor')::numeric,0)>1.5
 and coalesce((periods->'validation'->>'drawdown_pct')::numeric,-100)>=-5
 and coalesce((periods->'validation'->>'active_days')::int,0)>=100
 then 'candidate_for_forward_research' else 'rejected' end verdict from grouped
 )
 select jsonb_build_object('version','quant-v1','records',coverage,'assets',n_assets,'last_day',max_day,
 'status','research_only','strategies',jsonb_agg(jsonb_build_object('name',name,'periods',periods,'verdict',verdict) order by name),
 'note','Equal-weight exposure on selected assets each day; prior-close signals, next open-to-close, costs 0.1% fee plus 0.05% slip per side; doubled stress; no portfolio execution constraints, raw unadjusted prices, Sharpe zero risk-free approximation. 2026 diagnostic previously accessed, prospective period starts 2026-12-11. No automatic promotion.')
 into result from verdicts;
 insert into public.prisma_agencia_estrategista values(run_day,p_now,result) on conflict on constraint prisma_agencia_estrategista_pkey do update set evaluated_at=excluded.evaluated_at,report=excluded.report;
end;
$quant$;
revoke all on function agencia_private.quantitative_strategist(timestamptz) from public,anon,authenticated;

select cron.schedule('prisma-dev-quant-strategist','0 22 * * 6','select agencia_private.quantitative_strategist()');
select agencia_private.quantitative_strategist();
