import { Suspense } from 'react';

import { getSupabaseServerAdminClient } from '@kit/supabase/server-admin-client';
import { PageBody, PageHeader } from '@kit/ui/page';

import { DiscordWebhooksManager } from './_components/discord-webhooks-manager';

async function DiscordSettingsPage() {
  const client = getSupabaseServerAdminClient();

  // For the purpose of this admin page, we fetch the first account.
  // In a real-world scenario, you might want to list all accounts
  // and provide a way for the admin to select one to manage.
  const { data: account, error } = await client
    .from('accounts')
    .select('id')
    .limit(1)
    .single();

  if (error || !account) {
    return (
      <>
        <PageHeader
          title="Discord Notifications"
          description="Manage Discord webhooks for your account notifications."
        />

        <PageBody>
          <p>No accounts found. Please create an account first.</p>
        </PageBody>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Discord Notifications"
        description="Manage Discord webhooks for your account notifications."
      />

      <PageBody>
        <Suspense fallback={<div>Loading...</div>}>
          <DiscordWebhooksManager accountId={account.id} />
        </Suspense>
      </PageBody>
    </>
  );
}

export default DiscordSettingsPage;
