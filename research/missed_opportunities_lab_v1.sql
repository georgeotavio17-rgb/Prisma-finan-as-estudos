create table agencia_private.missed_opportunities (
 journal_id bigint primary key,
 day date not null, strategy text not null, code text not null, signal_at timestamptz not null,
 reason text not null, captured_at timestamptz not null default now(),
 cohort text not null check(cohort in ('historical','new_log')),
 status text not null default 'pending' check(status in ('pending','resolved','expired')),
 entry_at timestamptz, entry_price bigint, exit_at timestamptz, exit_price bigint,
 net_pnl bigint, evaluated_at timestamptz,
 check(status <> 'resolved' or (entry_at > signal_at and exit_at >= entry_at + interval '15 minutes' and net_pnl is not null))
);
alter table agencia_private.missed_opportunities enable row level security;
revoke all on agencia_private.missed_opportunities from public,anon,authenticated;
create index missed_opportunities_day_strategy on agencia_private.missed_opportunities(day,strategy);
create table agencia_private.missed_lab_config(singleton boolean primary key check(singleton), historical_max_id bigint not null);
alter table agencia_private.missed_lab_config enable row level security;
revoke all on agencia_private.missed_lab_config from public,anon,authenticated;
insert into agencia_private.missed_lab_config values(true,coalesce((select max(id) from public.prisma_agencia_diario),0));
create function agencia_private.missed_opportunities_tick(p_now timestamptz default statement_timestamp()) returns void
language plpgsql set search_path='' as $$
declare x record; e record; z record; latest timestamptz; cost bigint; proceeds bigint; r record;
begin
 if not pg_try_advisory_xact_lock(7814303) then return; end if;
 insert into agencia_private.missed_opportunities(journal_id,day,strategy,code,signal_at,reason,cohort)
 select j.id,j.day,j.strategy,substring(j.message from 'entrada ([A-Z0-9]+) rejeitada'),j.quote_at,j.message,
 case when j.id<=c.historical_max_id then 'historical' else 'new_log' end
 from public.prisma_agencia_diario j cross join agencia_private.missed_lab_config c
 where j.message ~ 'entrada [A-Z0-9]+ rejeitada' and j.quote_at is not null and j.quote_at<=p_now
 on conflict(journal_id) do nothing;
 for x in select * from agencia_private.missed_opportunities where status='pending' loop
  select ts,price into e from agencia_private.quotes where code=x.code and ts>x.signal_at and ts<=least(p_now,x.signal_at+interval '4 minutes') and (ts at time zone 'America/Sao_Paulo')::date=x.day and price>0 order by ts limit 1;
  if e.ts is not null then
   select ts,price into z from agencia_private.quotes where code=x.code and ts>=e.ts+interval '15 minutes' and ts<=least(p_now,e.ts+interval '19 minutes') and (ts at time zone 'America/Sao_Paulo')::date=x.day and price>0 order by ts limit 1;
   if z.ts is not null then
    cost:=ceil(e.price*1.0005)::bigint*100; cost:=cost+round(cost/1000.0);
    proceeds:=greatest(1,floor(z.price*.9995))::bigint*100; proceeds:=proceeds-round(proceeds/1000.0);
    update agencia_private.missed_opportunities set status='resolved',entry_at=e.ts,entry_price=e.price,exit_at=z.ts,exit_price=z.price,net_pnl=proceeds-cost,evaluated_at=p_now where journal_id=x.journal_id;
    continue;
   end if;
  end if;
  select max(ts) into latest from agencia_private.quotes where code=x.code and ts<=p_now and (ts at time zone 'America/Sao_Paulo')::date=x.day;
  if latest>x.signal_at+interval '24 minutes' or (x.day<(p_now at time zone 'America/Sao_Paulo')::date) or exists(select 1 from public.prisma_agencia_pregoes where day=x.day and finished_at is not null and finished_at<=p_now) then
   update agencia_private.missed_opportunities set status='expired',entry_at=e.ts,entry_price=e.price,evaluated_at=p_now where journal_id=x.journal_id;
  end if;
 end loop;
 for r in select day,strategy,count(*) total,count(*) filter(where status='pending') pending,count(*) filter(where status='expired') expired,count(*) filter(where status='resolved') resolved,count(*) filter(where net_pnl>0) missed_gain,count(*) filter(where net_pnl<0) avoided_loss,count(*) filter(where net_pnl=0) neutral,coalesce(sum(net_pnl) filter(where net_pnl>0),0) gross_gain,coalesce(-sum(net_pnl) filter(where net_pnl<0),0) gross_loss,coalesce(sum(net_pnl),0) pnl,count(*) filter(where cohort='historical') historical,count(*) filter(where cohort='new_log') new_logs from agencia_private.missed_opportunities group by day,strategy loop
  insert into public.prisma_agencia_tarefas(task_key,day,sender,recipient,title,status,evidence)
  values('missed-lab:'||r.day||':'||r.strategy,r.day,'research','supervisor','Laboratório de oportunidades perdidas — '||r.strategy,case when r.pending>0 then 'running' else 'completed' end,
  to_jsonb(r)||jsonb_build_object('version','v1','mode','paper_only','holding_minutes',15,'shares',100,'profit_factor',case when r.gross_loss>0 then round(r.gross_gain/r.gross_loss,4) end,'reason',format('%s rejeições; %s avaliadas, %s ganhos hipotéticos, %s perdas evitadas, %s sem cotação suficiente; saldo de sinais independentes R$ %s.',r.total,r.resolved,r.missed_gain,r.avoided_loss,r.expired,round(r.pnl/100.0,2)),'decision','Pesquisa isolada; sinais podem se sobrepor e repetir entre agentes; não é retorno de carteira; não promover nem alterar filtros.'))
  on conflict(task_key) do update set status=excluded.status,evidence=excluded.evidence,updated_at=p_now
  where prisma_agencia_tarefas.evidence is distinct from excluded.evidence or prisma_agencia_tarefas.status is distinct from excluded.status;
 end loop;
end; $$;
revoke all on function agencia_private.missed_opportunities_tick(timestamptz) from public,anon,authenticated;

select cron.schedule('prisma-dev-missed-opportunities','*/5 13-22 * * 1-5','select agencia_private.missed_opportunities_tick();');
