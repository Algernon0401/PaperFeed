import { Suspense } from 'react';

import { createTeamAccountsApi } from '@kit/team-accounts/api';
import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { PageBody, PageHeader } from '@kit/ui/page';

import { DiscordWebhooksManager } from './_components/discord-webhooks-manager';

async function DiscordSettingsPage({ params }: { params: { account: string } }) {
  const client = getSupabaseServerClient();
  const api = createTeamAccountsApi(client);
  const account = await api.getTeamAccount(params.account);

  if (!account) {
    throw new Error('Account not found');
  }

  return (
    <>
      <PageHeader
        title='Discord Notifications'
        description='Manage Discord webhooks for your account notifications.'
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
