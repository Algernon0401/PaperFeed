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
  searchParams: Promise<{ page?: string }>;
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

export const generateMetadata = async (props: Params) => {
  const params = await props.params;
  const account = await loadAccountById(params.id);
  return { title: `Admin | API Keys Activity | ${account.name}` };
}

async function ApiAccountPage(props:{
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  // const supabase = getSupabaseServerClient();
  // const params = await props.params;

  const { id } = await props.params;
  const { page: pageParam } = await props.searchParams;
  const page = Number(pageParam ?? '1') || 1;
  const account = await loadAccountById(id);
  
  return (
    <AdminApiAccountPage
      account={account}
      searchParams={{ page: String(page)}}
    />
  );
}

export default AdminGuard(ApiAccountPage);