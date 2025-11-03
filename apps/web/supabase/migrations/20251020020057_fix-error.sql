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

-- for super admin read
drop policy if exists "super admin can read all api configs" on public.openai_api_configs;
create policy "super admin can read all api configs"
on public.openai_api_configs
for select
using (public.is_super_admin());