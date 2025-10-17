
import { use } from 'react';
import Link from 'next/link';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { PageBody, PageHeader } from '@kit/ui/page';
import { Button } from '@kit/ui/button';
import { AppBreadcrumbs } from '@kit/ui/app-breadcrumbs';
import { DataTable } from '@kit/ui/enhanced-data-table';
import { Card } from '@kit/ui/card';

import { createApiKeysService } from '~/lib/server/api-keys/api-keys.service';
import { ApiKeysDataTable } from './_components/apikeys-data-table';
import { PoolAllowlist } from './_components/pool-allowlist';
import { CreateApiKeyModal } from '~/components/create-api-key-modal'

import { ManageApiAccessModal } from './_components/manage-api-access-button';
import { ManageModelsModal } from './_components/manage-models-modal';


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
      // accountId: account,
      page,
      query,
    }),
);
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
                <ManageApiAccessModal accountId={account} canEdit={true /* 暂时写死，后面接角色判断 */}>
                    <Button variant="outline">Manage API access</Button>
                </ManageApiAccessModal>
                <ManageModelsModal accountId={account} canEdit={true /* 先写死，接后端后按角色控制 */}>
                    <Button variant="outline">Manage models</Button>
                </ManageModelsModal>
                <CreateApiKeyModal />
            </div>
        </div>
        {/* <div className="flex flex-col gap-1 py-4 md:flex-row md:items-end md:justify-between">
            <PoolAllowlist
                models={[
                    'gpt-4.1-mini',
                    'gpt-4.1',
                    'gpt-4o-mini',
                    'gpt-4o',
                    'o4-mini',
                    'o4',
                    'gpt-3.5-turbo',
                ]}
                exportHref={`/${account}/settings/api-keys/export`}
                />
            <div>
            <Link href={`/${account}/settings/api-keys/export`}>
              <Button variant="outline">Download Excel File</Button>
            </Link>
 
          </div>
        </div> */}
        <hr className="border-t-1 border-gray-400 my-4"></hr>

        {/* database table */}
        
        <ApiKeysDataTable
            pageIndex={page - 1}
            pageCount={pageCount}
            pageSize={pageSize}
            data={data}
        />
        </Card>
        </div>
      </PageBody>
    </>
  );
}
