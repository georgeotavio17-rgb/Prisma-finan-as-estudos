-- Prisma DEV: auditable coordination; no order execution or model promotion.
create table public.prisma_agencia_tarefas (
 id bigint generated always as identity primary key,
 task_key text not null unique,
 day date not null,
 sender text not null check(sender in ('supervisor','research','quant','trend','filtered')),
 recipient text not null check(recipient in ('supervisor','research','quant','trend','filtered')),
 title text not null,
 status text not null check(status in ('pending','running','completed','failed','blocked')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 evidence jsonb not null default '{}'::jsonb
);
create index prisma_agencia_tarefas_day_idx on public.prisma_agencia_tarefas(day, updated_at desc);
alter table public.prisma_agencia_tarefas enable row level security;
revoke all on public.prisma_agencia_tarefas from public, anon, authenticated;
grant select on public.prisma_agencia_tarefas to authenticated;
create policy "read shared DEV simulation tasks" on public.prisma_agencia_tarefas for select to authenticated using (true);
create or replace function agencia_private.coordinate_hq()
returns void language plpgsql security invoker set search_path='' as $$
declare d date := (now() at time zone 'America/Cuiaba')::date; r record; candidates int; t record;
begin
 if not pg_try_advisory_xact_lock(7814301) then return; end if;
 -- Daily task actually consumed by the scheduled Python worker.
 if extract(isodow from d)<=5 and exists(select 1 from public.prisma_agencia_pregoes where day=d) then
  insert into public.prisma_agencia_tarefas(task_key,day,sender,recipient,title,status,evidence)
  values('research:'||d,d,'supervisor','research','Executar laboratório de estratégias e registrar resultado','pending',jsonb_build_object('mode','paper','schedule','19h America/Cuiaba'))
  on conflict(task_key) do nothing;
 end if;
 -- Complete only on a fresh report produced after the request.
 for t in select a.id,a.day,p.report,p.evaluated_at from public.prisma_agencia_tarefas a join public.prisma_agencia_pesquisa p on p.day=a.day
 where a.task_key='research:'||a.day and a.status in ('pending','running','failed') and p.evaluated_at>=a.created_at loop
  update public.prisma_agencia_tarefas set status=case when t.report->>'status'='evaluated' then 'completed' else 'blocked' end,updated_at=now(),
  evidence=jsonb_build_object('report_at',t.evaluated_at,'status',t.report->>'status','samples',t.report->'samples','days',t.report->'days','winner',t.report->'winner','reason',case when t.report->>'status'='evaluated' then 'Relatório experimental registrado' else 'Amostra insuficiente; sem promoção' end) where id=t.id;
 end loop;
 -- Review new research evidence and register actual rule-based supervisor decisions.
 for r in select day,evaluated_at,report from public.prisma_agencia_pesquisa order by evaluated_at desc limit 1 loop
  insert into public.prisma_agencia_tarefas(task_key,day,sender,recipient,title,status,evidence)
  values('review-research:'||r.day||':'||r.evaluated_at,r.day,'research','supervisor','Revisar evidência do laboratório',
  case when r.report->>'status'='evaluated' then 'completed' else 'blocked' end,
  jsonb_build_object('report_at',r.evaluated_at,'samples',r.report->'samples','winner',r.report->'winner','decision','Não promover modelo; avaliação exclusivamente experimental','reason',case when r.report->>'status'='evaluated' then 'Exige validação prospectiva independente' else 'Amostra cronológica insuficiente' end))
  on conflict(task_key) do nothing;
 end loop;
 for r in select run_day,evaluated_at,report from public.prisma_agencia_estrategista order by evaluated_at desc limit 1 loop
  select count(*) into candidates from jsonb_array_elements(coalesce(r.report->'strategies','[]'::jsonb)) x where x->>'verdict'='candidate_for_forward_research';
  insert into public.prisma_agencia_tarefas(task_key,day,sender,recipient,title,status,evidence)
  values('review-quant:'||r.run_day||':'||r.evaluated_at,r.run_day,'quant','supervisor','Revisar estratégias quantitativas',
  'completed',jsonb_build_object('report_at',r.evaluated_at,'candidates',candidates,'records',r.report->'records','decision','Nenhuma promoção automática','reason',case when candidates=0 then 'Nenhuma hipótese qualificada para pesquisa prospectiva' else 'Candidatas permanecem somente em pesquisa prospectiva' end))
  on conflict(task_key) do nothing;
 end loop;
end; $$;
revoke all on function agencia_private.coordinate_hq() from public,anon,authenticated;
select cron.schedule('prisma-dev-hq-coordinator','*/5 * * * *','select agencia_private.coordinate_hq();');
select agencia_private.coordinate_hq();