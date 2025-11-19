-- Drop the old, more restrictive policies
DROP POLICY "Allow insert access on own account" ON public.discord_webhooks;
DROP POLICY "Allow update access on own account" ON public.discord_webhooks;
DROP POLICY "Allow delete access on own account" ON public.discord_webhooks;

-- Create new policies based on the 'settings.manage' permission

-- Policy: Allow users with 'settings.manage' permission to insert webhooks.
CREATE POLICY "Allow insert based on settings.manage permission" ON public.discord_webhooks
  FOR INSERT
  WITH CHECK (public.has_permission(auth.uid(), account_id, 'settings.manage'::public.app_permissions));

-- Policy: Allow users with 'settings.manage' permission to update webhooks.
CREATE POLICY "Allow update based on settings.manage permission" ON public.discord_webhooks
  FOR UPDATE
  USING (public.has_permission(auth.uid(), account_id, 'settings.manage'::public.app_permissions))
  WITH CHECK (public.has_permission(auth.uid(), account_id, 'settings.manage'::public.app_permissions));

-- Policy: Allow users with 'settings.manage' permission to delete webhooks.
CREATE POLICY "Allow delete based on settings.manage permission" ON public.discord_webhooks
  FOR DELETE
  USING (public.has_permission(auth.uid(), account_id, 'settings.manage'::public.app_permissions));
