-- Add daily digest settings to accounts table
ALTER TABLE public.accounts
ADD COLUMN IF NOT EXISTS daily_digest_enabled BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS daily_digest_email TEXT,
ADD COLUMN IF NOT EXISTS daily_digest_time TIME DEFAULT '09:00:00';

-- Create a policy to allow users to update their own daily digest settings
CREATE POLICY "Allow users to update their own daily digest settings"
ON public.accounts
FOR UPDATE
TO authenticated
USING (auth.uid() = primary_owner_user_id)
WITH CHECK (auth.uid() = primary_owner_user_id);
