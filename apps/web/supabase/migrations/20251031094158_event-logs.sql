
-- event_log 暂保留
create table if not exists public.event_log(
  id            bigserial primary key,
  occurred_at   timestamptz not null default now(),
  level         text not null,               -- error / warn / info
  module        text not null,               -- api_keys / daily_paper / auth / ...
  event_type    text not null,               -- timeout / rate_limit / ...
  entity_table  text,
  entity_id     text,
  account_id    uuid,
  actor_user_id uuid,
  request_id    text,
  route         text,
  message       text,
  context       jsonb
);

create index if not exists event_module_time_idx
  on public.event_log (module, occurred_at desc);

alter table public.event_log enable row level security;

grant select on public.event_log to authenticated;

drop policy if exists read_event_super_admin on public.event_log;
create policy read_event_super_admin
on public.event_log
for select
to authenticated
using ( public.is_super_admin() );