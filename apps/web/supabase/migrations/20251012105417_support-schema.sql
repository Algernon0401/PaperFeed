-- public.ticket_status: enum type for ticket status
create type public.ticket_status as enum ('open', 'closed', 'resolved', 'in_progress');

-- public.ticket_priority: enum type for ticket priority
create type public.ticket_priority as enum ('low', 'medium', 'high');

/*
* Table: public.tickets
-- table for the support tickets
*/
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  title varchar(255) not null,
  category varchar(100) not null default 'general',
  assigned_to uuid references public.accounts(id) on delete set null,
  priority public.ticket_priority not null default 'medium',
  status public.ticket_status not null default 'open',
  customer_email varchar(255),
  resolution text,
  resolved_at timestamptz,
  resolved_by uuid references public.accounts(id) on delete set null,
  closed_at timestamptz,
  closed_by uuid references public.accounts(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index ix_tickets_account_id on public.tickets(account_id);

-- Revoking all permissions
revoke all on public.tickets from public, service_role;

-- Granting permissions to the authenticated role
grant select, insert, update, delete on public.tickets to authenticated;

grant select, insert on public.tickets to service_role;

-- Row level security on the tickets table
alter table public.tickets enable row level security;


create policy select_tickets  -- name of the policy
  on public.tickets           -- on the public.tickets table, we want to apply the policy
  for select                  -- for the select operation
  to authenticated            -- to only the "authenticated" role
  using (
    public.has_role_on_account(account_id) -- using the has_role_on_account function
);

-- create policy select_tickets
--   on public.tickets
--   as restrictive
--   for select
--   to authenticated
--   using (
--     public.has_role_on_account(account_id)
-- );

create policy delete_tickets
  on public.tickets
  for delete
  to authenticated
  using (
    public.has_role_on_account(account_id)
);

create policy update_tickets
  on public.tickets
  for update
  to authenticated
  using (
    public.has_role_on_account(account_id)
  )
  with check (
    public.has_role_on_account(account_id)
);

-- create policy select_tickets
--   on public.tickets
--   for select
--   to authenticated
--   using (
--     (select auth.uid()) == account_id
--   );

-- insert new permissions
alter type public.app_permissions add value 'tickets.update';
alter type public.app_permissions add value 'tickets.delete';
commit;

-- grant permissions to the owner role
insert into public.role_permissions(
  role,
  permission)
values
  ('owner', 'tickets.update'),
  ('owner', 'tickets.delete');

create policy delete_tickets_by_permission
  on public.tickets
  for delete
  to authenticated
  using (
    public.has_permission((select auth.uid()), account_id, 'tickets.delete'::app_permissions)
);

create policy update_tickets_by_permission
  on public.tickets
  for update
  to authenticated
  using (
    public.has_permission((select auth.uid()), account_id, 'tickets.update'::app_permissions)
  )
  with check (
    public.has_permission((select auth.uid()), account_id, 'tickets.update'::app_permissions)
);