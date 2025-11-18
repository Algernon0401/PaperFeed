-- Create the discord_webhooks table
CREATE TABLE public.discord_webhooks (
  id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
  created_at timestamptz DEFAULT now() NOT NULL,
  name text NOT NULL,
  webhook_url text NOT NULL,
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE
);

-- Add comments to the table and columns
COMMENT ON TABLE public.discord_webhooks IS 'Stores Discord webhook configurations for notifications.';
COMMENT ON COLUMN public.discord_webhooks.name IS 'A user-friendly name for the Discord channel (e.g., "General", "Deployments").';
COMMENT ON COLUMN public.discord_webhooks.webhook_url IS 'The actual Discord webhook URL.';
COMMENT ON COLUMN public.discord_webhooks.account_id IS 'The account this webhook belongs to.';

-- Enable Row Level Security (RLS)
ALTER TABLE public.discord_webhooks ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Policy: Users can view webhooks for their own account
CREATE POLICY "Allow read access on own account" ON public.discord_webhooks
  FOR SELECT
  USING (public.has_role_on_account(account_id));

-- Policy: Users can insert webhooks for their own account
CREATE POLICY "Allow insert access on own account" ON public.discord_webhooks
  FOR INSERT
  WITH CHECK (public.is_account_owner(account_id));

-- Policy: Users can update webhooks for which they are the account owner
CREATE POLICY "Allow update access on own account" ON public.discord_webhooks
  FOR UPDATE
  USING (public.is_account_owner(account_id))
  WITH CHECK (public.is_account_owner(account_id));

-- Policy: Users can delete webhooks for which they are the account owner
CREATE POLICY "Allow delete access on own account" ON public.discord_webhooks
  FOR DELETE
  USING (public.is_account_owner(account_id));

