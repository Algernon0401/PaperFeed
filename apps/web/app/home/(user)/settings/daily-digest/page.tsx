
import { Trans } from '@kit/ui/trans';

import { requireUser } from '@kit/supabase/require-user';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import { PageBody, PageHeader } from '@kit/ui/page';

import { DailyDigestSettingsForm } from './_components/daily-digest-settings-form';

export const metadata = {
  title: 'Daily Digest',
};

async function DailyDigestPage() {
  const client = getSupabaseServerClient();
  const userResult = await requireUser(client);

  if (userResult.error) {
    throw userResult.error;
  }

  const { data: account, error } = await client
    .from('accounts')
    .select('*')
    .eq('id', userResult.data.id)
    .single();

  if (error) {
    throw error;
  }

  return (
    <>
      <PageBody>
        <DailyDigestSettingsForm account={account} />
      </PageBody>
    </>
  );
}

export default DailyDigestPage;
