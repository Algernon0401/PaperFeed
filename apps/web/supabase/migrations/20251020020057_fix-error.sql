/*
 Fixing errors and completing functions

 */
--enable RLS
ALTER TABLE public.openai_api_configs ENABLE ROW LEVEL SECURITY;



--update for update_by
ALTER TABLE public.openai_api_configs
ADD COLUMN IF NOT EXISTS update_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Trigger Function
CREATE OR REPLACE FUNCTION public.trigger_set_update_by()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  NEW.update_by = auth.uid();
  RETURN NEW;
END;
$$;

-- create Trigger
CREATE TRIGGER set_openai_api_configs_update_by
BEFORE UPDATE ON public.openai_api_configs
FOR EACH ROW EXECUTE FUNCTION public.trigger_set_update_by();

-- ############################################################
-- Add a update_by_name column in openai_api_configs
alter table public.openai_api_configs
add column if not exists update_by_name text;

create or replace function public.set_update_by_name()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  select coalesce(u.raw_user_meta_data->>'name', u.email)
    into new.update_by_name
  from auth.users u
  where u.id = auth.uid();

  return new;
end;
$$;

create trigger set_update_by_name
before update on public.openai_api_configs
for each row execute function public.set_update_by_name();


-- Allow super admin read openai_api_configs
drop policy if exists super_admin_read on public.openai_api_configs;
create policy super_admin_read
on public.openai_api_configs
as permissive
for select
to authenticated
using (public.is_super_admin());

-- Give authenticated grand
grant select on public.openai_api_configs to authenticated;
