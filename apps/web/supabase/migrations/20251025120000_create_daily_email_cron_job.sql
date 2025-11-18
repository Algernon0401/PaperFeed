-- 1. Enable necessary extensions if not already enabled
create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema extensions;

-- 2. Grant usage of pg_net to the postgres role
grant usage on schema net to postgres;

-- 3. Schedule the cron job to run daily at 8:00 AM UTC.
-- It calls the Next.js API endpoint to trigger the email sending process.
-- IMPORTANT: This assumes you have MANUALLY added the 'cron_secret' to the Supabase Vault.
select
  cron.schedule(
    'daily-email-job',
    '0 8 * * *', -- Every day at 8:00 AM UTC
    $$
    select
      net.http_post(
        url := 'http://localhost:3000/api/cron/send-daily-emails',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (select raw_secret from vault.decrypted_secrets where name = 'cron_secret')
        )
      )
    $$
  );

-- To unschedule the job if needed:
-- select cron.unschedule('daily-email-job');
