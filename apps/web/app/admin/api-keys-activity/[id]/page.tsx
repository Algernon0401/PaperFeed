//app/admin/api-keys-activity/[id]/page.tsx
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { AdminGuard } from '@kit/admin/components/admin-guard';
import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { AdminApiAccountPage } from '@kit/admin/components/admin-api-account-page';

interface Params {
  params: Promise<{
    id: string;
  }>;
}

export const generateMetadata = async (props: Params) => {
  const params = await props.params;
  const account = await loadAccountById(params.id);
  return { title: `Admin | API Keys Activity | ${account.name}` };
}

const accountLoader = cache(async (id: string) => {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) notFound();
  return data;
});

const loadAccountById = cache(accountLoader);

async function ApiAccountPage(props: Params) {
  const params = await props.params;
  const account = await loadAccountById(params.id);

  return (
    <AdminApiAccountPage
      account={account}
    />
  );
}

export default AdminGuard(ApiAccountPage);