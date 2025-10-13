// import { use } from 'react';

// import { getSupabaseServerClient } from '@kit/supabase/server-client';
// import { DataTable } from '@kit/ui/enhanced-data-table';
// import { PageBody, PageHeader } from '@kit/ui/page';

// import { createApiKeysService } from '~/lib/server/api-keys/api-keys.service';

// interface ApiKeysPageProps {
//   params: Promise<{
//     account: string;
//   }>;
//   searchParams: Promise<{
//     page?: string;
//     query?: string;
//   }>;
// }

// export default function ApiKeysPage(props: ApiKeysPageProps) {
//   const client = getSupabaseServerClient();
//   const service = createApiKeysService(client);

//   const { account } = use(props.params);
//   const { page: pageParam, query = '' } = use(props.searchParams);
//   const page = Number(pageParam ?? '1');

//   const { data, pageSize, pageCount } = use(
//     service.getApiKeys({
//       accountSlug: account,
//       page,
//       query,
//     }),
//   );

//   return (
//     <>
//       <PageHeader
//         title={'API Keys'}
//         description={
//           'Here you can mange your API keys.'
//         }
//       />

//       <PageBody>
//         <DataTable
//           pageIndex={page - 1}
//           pageCount={pageCount}
//           pageSize={pageSize}
//           data={data}
//           columns={[]}
//         />
//       </PageBody>
//     </>
//   );
// }


// #### Info ###########
// const data: ApiKeyRow[] = rawData.map((row) => ({
//   id: row.id,
//   displayName: row.display_name,
//   allowedModels: ['gpt-4.1-mini'], // TODO: gpt model
//   customApiUrl: row.custom_api_url,
//   priority: row.priority,
//   connectivity: 'Connected',      // TODO: 
//   status: row.status === 'active' ? 'Stored key' : 'Expired', 
//   lastUsed: null,                 // TODO
// }));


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
        <Card className='flex flex-col  p-4 justify-between'>
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between w-full">
            <div>
                <h1 className='text-2xl font-bold text-gray-900'>Workspace API Keys</h1>
                <p className="text-muted-foreground text-xs">Manage OpenAI-compatible API keys and model allowlists.</p>
            </div>
            <div className="flex gap-2">
                <Link href={`/${account}/settings/api-keys/access`}>
                    <Button variant="outline">Manage API access</Button>
                </Link>
                <Link href={`/${account}/settings/api-keys/models`}>
                    <Button variant="outline">Manage models</Button>
                </Link>
                <Link href={`/${account}/settings/api-keys/create`}>
                    <Button>+ Create key</Button>
                </Link>
            </div>
        </div>
        <div className="flex flex-col gap-1 py-4 md:flex-row md:items-end md:justify-between">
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
        </div>
        <hr className="border-t-1 border-gray-400 my-4"></hr>

        {/* database table */}
        
        <ApiKeysDataTable
            pageIndex={page - 1}
            pageCount={pageCount}
            pageSize={pageSize}
            data={data}
        />
        </Card>
      </PageBody>
    </>
  );
}
