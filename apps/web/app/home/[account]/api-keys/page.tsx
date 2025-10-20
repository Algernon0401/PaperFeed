import { use } from 'react';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { PageBody, PageHeader } from '@kit/ui/page';
import { AppBreadcrumbs } from '@kit/ui/app-breadcrumbs';
import { Card } from '@kit/ui/card';
// import { Button } from '@kit/ui/button';
// import { DataTable } from '@kit/ui/enhanced-data-table';
import { requireUserInServerComponent } from '~/lib/server/require-user-in-server-component';
import { createApiKeysService } from '~/lib/server/api-keys/api-keys.service';
import { ApiKeysDataTable } from './_components/apikeys-data-table';
import { CreateApiKeyModal } from '~/components/create-api-key-modal'
// import { PoolAllowlist } from './_components/pool-allowlist';
// import { ManageApiAccessModal } from './_components/manage-api-access-button';
// import { ManageModelsModal } from './_components/manage-models-modal';


interface ApiKeysPageProps {
  params: Promise<{ account: string }>;
  searchParams: Promise<{ page?: string; query?: string }>;
}

export default function ApiKeysPage(props: ApiKeysPageProps) {
  const client = getSupabaseServerClient();
  const service = createApiKeysService(client);

  const { account } = use(props.params);
  const { page: pageParam, query = '' } = use(props.searchParams);
  const page = Number(pageParam ?? '1');
  const { data: data, pageSize, pageCount } = use(
    service.getApiKeys({
      accountSlug: account,
      accountId: account,
      page,
      query,
    }),
  );
  // Check role and display
  const { data: authData } = use(client.auth.getUser());
  const userId = authData?.user?.id ?? null;

  const { data: acc } = use(
    client
      .from('accounts')
      .select('id, is_personal_account, primary_owner_user_id')
      .eq('slug', account)
      .maybeSingle()
  );
  let isOwner = false;
  if (acc && userId) {
    if (acc.is_personal_account) {
      isOwner = acc.primary_owner_user_id === userId;
    } else {
      const { data: membership } = use(
        client
          .from('accounts_memberships')
          .select('account_role')
          .eq('account_id', acc.id)
          .eq('user_id', userId)
          .maybeSingle()
      );
      isOwner = (membership?.account_role?.toLowerCase?.() === 'owner');
    }
  }


  return (
    <>

      <PageHeader className=''
        // title="Workspace API Keys"
        description={<AppBreadcrumbs />}
      >
      </PageHeader>

      <PageBody className="space-y-6">
        <div className='w-full max-w-screen-xl mx-auto px-4'>
        <Card className='flex flex-col p-4 justify-between'>
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between w-full">
            <div>
                <h1 className='text-2xl font-bold text-gray-900'>Workspace API Keys</h1>
                <p className="text-muted-foreground text-xs">Manage OpenAI-compatible API keys and model allowlists.</p>
            </div>
            <div className="flex gap-2">
                {/* <CreateApiKeyModal /> */}
                {isOwner && <CreateApiKeyModal accountId={account} />}
            </div>
        </div>
        <hr className="border-t-1 border-gray-400 my-4"></hr>

        {/* database table */}
        
        <ApiKeysDataTable
            pageIndex={page - 1}
            pageCount={pageCount}
            pageSize={pageSize}
            data={data}
            isOwner={isOwner}
        />
        </Card>
        </div>
      </PageBody>
    </>
  );
}
