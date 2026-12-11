-- DEV only: learning loop v2, read-only with respect to trading/model tables.
create or replace function agencia_private.learning_loop_v2()
returns void language plpgsql security invoker set search_path='' as $$
declare d date; a record; quality jsonb; hypotheses jsonb; n int; days int; v_reason text;
begin
 if not pg_try_advisory_xact_lock(7814302) then return; end if;
 for d in select p.day from public.prisma_agencia_pregoes p where p.finished_at is not null and p.day>=date '2026-12-08' and p.day>=current_date-90 order by p.day loop
  for a in select strategy,equity-1000000 as pnl,closed,wins,drawdown from public.prisma_agencia_agentes where day=d loop
   insert into public.prisma_agencia_tarefas(task_key,day,sender,recipient,title,status,evidence)
   values('learning-v2:review:'||d||':'||a.strategy,d,a.strategy,'supervisor','Auditoria de fechamento e perdas','completed',
    jsonb_build_object('pnl_cents',a.pnl,'trades',a.closed,'wins',a.wins,'drawdown_cents',a.drawdown,'reason',format('%s operações, %s vencedoras; resultado marcado R$ %s; maior queda R$ %s. Causas não confirmadas; consultar diário.',a.closed,a.wins,round(a.pnl/100.0,2),round(a.drawdown/100.0,2)),
    'journal',(select coalesce(jsonb_agg(jsonb_build_object('at',j.quote_at,'message',j.message) order by j.id),'[]'::jsonb) from public.prisma_agencia_diario j where j.day=d and j.strategy=a.strategy),
    'decision',case when a.pnl<0 then 'Investigar custos, reversões e filtros em simulação; não alterar estratégia automaticamente' else 'Continuar observação; sem promoção' end))
   on conflict(task_key) do nothing;
  end loop;
  if exists(select 1 from public.prisma_agencia_tarefas where task_key='learning-v2:quality:'||d) then continue; end if;
  -- Distinguish absence, timing, and incomplete warmup. Never relax the as-of constraint.
  select jsonb_build_object('labeled',count(*),'technical_complete',count(*) filter(where f.technical is not null),
   'nearby_bar',count(*) filter(where exists(select 1 from public.prisma_agencia_indicadores i where i.code=m.code and i.bar_end between m.signal_at-interval '10 minutes' and m.signal_at)),
   'available_at_capture',count(*) filter(where exists(select 1 from public.prisma_agencia_indicadores i where i.code=m.code and i.bar_end between m.signal_at-interval '10 minutes' and m.signal_at and i.computed_at<=m.captured_at)))
  into quality from agencia_private.ml_samples m left join agencia_private.ml_research_features f on f.code=m.code and f.signal_at=m.signal_at where m.day=d and m.status='labeled';
  v_reason:=format('%s amostras rotuladas, %s pares completos, %s barras próximas, %s disponíveis na captura. Não preencher lacunas com dados futuros.',quality->>'labeled',quality->>'technical_complete',quality->>'nearby_bar',quality->>'available_at_capture');
  insert into public.prisma_agencia_tarefas(task_key,day,sender,recipient,title,status,evidence)
  values('learning-v2:quality:'||d,d,'supervisor','research','Diagnóstico automático da qualidade dos dados','completed',quality||jsonb_build_object('reason',v_reason,'decision','Investigar aquecimento, lacunas e disponibilidade temporal; manter filtro causal'))
  on conflict(task_key) do nothing;
 end loop;
 -- Frozen shadow hypotheses; only sessions from the next full day onward are prospective.
 for d in select p.day from public.prisma_agencia_pregoes p where p.finished_at is not null and p.day>=date '2026-12-14' and p.day>=current_date-90 order by p.day loop
  if exists(select 1 from public.prisma_agencia_tarefas where task_key='learning-v2:shadow:'||d) then continue; end if;
  select count(*),count(distinct day) into n,days from agencia_private.ml_research_features where day between date '2026-12-14' and d;
  with samples as (select * from agencia_private.ml_research_features where day between date '2026-12-14' and d),
  rules as (select s.*,v.name,v.selected from samples s cross join lateral (values ('referencia_todos',true),('momentum_positivo',s.features[2]>0 and s.features[3]>0),('momentum_volume',s.features[2]>0 and s.features[3]>0 and s.features[6]=1),('reversao_curta',s.features[2]<0 and s.features[3]>0)) v(name,selected)),
  metrics as (select name,count(*) filter(where selected) signals,count(*) filter(where selected and net_pnl>0) wins,coalesce(sum(net_pnl) filter(where selected),0) pnl_cents from rules group by name)
  select coalesce(jsonb_agg(to_jsonb(metrics) order by name),'[]'::jsonb) into hypotheses from metrics;
  insert into public.prisma_agencia_tarefas(task_key,day,sender,recipient,title,status,evidence)
  values('learning-v2:shadow:'||d,d,'research','quant','Comparar hipóteses fixas em dados prospectivos','completed',
   jsonb_build_object('samples',n,'days',days,'metrics',hypotheses,'reason',format('%s amostras em %s pregões; resultados hipotéticos de horizonte fixo, não carteira.',n,days),'decision','Sem promoção; mínimo de 12 pregões e revisão independente'))
  on conflict(task_key) do nothing;
 end loop;
end; $$;
revoke all on function agencia_private.learning_loop_v2() from public,anon,authenticated;
select cron.schedule('prisma-dev-learning-loop-v2','15,45 * * * *','select agencia_private.learning_loop_v2();');
select agencia_private.learning_loop_v2();