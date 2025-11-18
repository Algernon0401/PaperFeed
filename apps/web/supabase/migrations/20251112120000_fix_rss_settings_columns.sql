-- Drop potentially conflicting columns from previous attempts
ALTER TABLE public.accounts DROP COLUMN IF EXISTS rss_token;
ALTER TABLE public.accounts DROP COLUMN IF EXISTS rss_feed_token;

-- Add the correct columns that match the application code's expectations
ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS rss_enabled BOOLEAN DEFAULT false;
ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS rss_feed_url TEXT;

-- It's good practice to comment on the new columns
COMMENT ON COLUMN public.accounts.rss_enabled IS 'Whether the user has enabled including an external RSS feed in their daily digest.';
COMMENT ON COLUMN public.accounts.rss_feed_url IS 'The URL of the external RSS feed to include in the daily digest.';

-- Re-create or update the policy to ensure it doesn't get dropped by mistake.
-- This policy allows users to update their own settings.
DROP POLICY IF EXISTS "Allow users to update their own daily digest settings" ON public.accounts;

CREATE POLICY "Allow users to update their own daily digest settings"
ON public.accounts
FOR UPDATE
TO authenticated
USING (auth.uid() = primary_owner_user_id)
WITH CHECK (auth.uid() = primary_owner_user_id);
