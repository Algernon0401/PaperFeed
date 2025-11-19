-- ===========================
-- openai-api-log
create table if not exists public.openai_api_log(
  id             bigserial primary key,
  event_time     timestamptz not null default now(),
  account_id     uuid,                     -- openai_api_configs.account_id
  actor_user_id  uuid,
  event_type     text not null,            -- CREATE / UPDATE / DELETE
  key_id         text,                     -- openai_api_configs.id
  old_row        jsonb,
  new_row        jsonb,
  diff           jsonb,
  request_id     text,                     -- 暂时保留，和event链接，如果后续不需要event-logs，可删
  success        boolean not null default true,
  error_message  text
);

create index if not exists openai_api_log_time_idx
  on public.openai_api_log (account_id, key_id, event_time desc);


-- ===========================
-- Helper functions

-- 当前请求 JWT
create or replace function public.current_jwt_claims()
returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(current_setting('request.jwt.claims', true)::jsonb, '{}'::jsonb)
$$;

-- 当前用户 ID
create or replace function public.current_user_id()
returns uuid
language sql stable set search_path = ''
as $$
  select nullif((public.current_jwt_claims() ->> 'sub'),'')::uuid
$$;

-- x-correlation-id
create or replace function public.current_request_id()
returns text
language sql stable set search_path = ''
as $$
  select current_setting('request.header.x-correlation-id', true)
$$;

-- JSON 差异
create or replace function public.jsonb_diff(a jsonb, b jsonb)
returns jsonb
language sql immutable set search_path = ''
as $$
with keys as (
  select k from jsonb_object_keys(coalesce(a, '{}'::jsonb)) t(k)
  union
  select k from jsonb_object_keys(coalesce(b, '{}'::jsonb)) t(k)
)
select coalesce(
  jsonb_object_agg(k, jsonb_build_object('old', a->k, 'new', b->k))
    filter (where (a->k) is distinct from (b->k)),
  '{}'::jsonb
)
from keys
$$;

-- ===========================
-- Trigger: openai_api_configs

create or replace function public.audit_openai_api_configs()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor   uuid;
  role_   text;
  req     text := public.current_request_id();

  k_id    text;
  acc_id  uuid;
  oldj    jsonb;
  newj    jsonb;
  df      jsonb;
  etype   text;
begin
  if tg_op = 'INSERT' then
    etype := 'CREATE';
    k_id  := to_jsonb(new)->>'id';
    acc_id := new.account_id;
    actor := coalesce(new.created_by, public.current_user_id());

    oldj := null;
    newj := to_jsonb(new);
    df   := public.jsonb_diff('{}', newj);

  elsif tg_op = 'UPDATE' then
    etype := 'UPDATE';
    k_id  := to_jsonb(new)->>'id';
    acc_id := new.account_id;
    actor := coalesce(new.created_by, old.created_by, public.current_user_id());

    oldj := to_jsonb(old);
    newj := to_jsonb(new);
    df   := public.jsonb_diff(oldj, newj);

  else
    etype := 'DELETE';
    k_id  := to_jsonb(old)->>'id';
    acc_id := old.account_id;
    actor := coalesce(old.created_by, public.current_user_id());

    oldj := to_jsonb(old);
    newj := null;
    df   := public.jsonb_diff(oldj, '{}'::jsonb);
  end if;

  insert into public.openai_api_log(
    event_time,
    actor_user_id,
    event_type,
    key_id,
    account_id,
    old_row,
    new_row,
    diff,
    request_id,
    success
  ) values (
    now(),
    actor,
    etype,
    k_id,
    acc_id,
    oldj,
    newj,
    df,
    req,
    true
  );

  return null;
end;
$$;

drop trigger if exists trg_audit_openai_api_configs on public.openai_api_configs;
create trigger trg_audit_openai_api_configs
after insert or update or delete on public.openai_api_configs
for each row execute function public.audit_openai_api_configs();

-- ===========================
-- RLS and policies

alter table public.openai_api_log enable row level security;
grant usage on schema public to authenticated;
grant select on public.openai_api_log to authenticated;

drop policy if exists read_openai_api_log_super_admin on public.openai_api_log;
create policy read_openai_api_log_super_admin
on public.openai_api_log
for select
to authenticated
using ( public.is_super_admin() );
