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


import { use } from 'react';
import Link from 'next/link';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { PageBody, PageHeader } from '@kit/ui/page';
import { Button } from '@kit/ui/button';
import { DataTable } from '@kit/ui/enhanced-data-table';

import { createApiKeysService } from '~/lib/server/api-keys/api-keys.service';
import { ApiKeysColumns } from './_components/ApiKeysColumns';
import { PoolAllowlist } from './_components/PoolAllowlist';


export type ApiKeyRow = {
  id: string;
  displayName: string;
  allowedModels: string[];       // ["gpt-4.1-mini"]
  customApiUrl: string;          // "https://api.com/v1"
  priority: number;              // 0
  connectivity: 'Connected' | 'Disconnected';
  status: 'Stored key' | 'Invalid' | 'Expired';
  lastUsed: string | null;       // ISO "N/A"
};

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
const { data: rawData, pageSize, pageCount } = use(
  service.getApiKeys({
    accountSlug: account,
    page,
    query,
  }),
);


const data: ApiKeyRow[] = rawData.map((row) => ({
  id: row.id,
  displayName: row.display_name,
  allowedModels: ['gpt-4.1-mini'], // TODO: gpt model
  customApiUrl: row.custom_api_url,
  priority: row.priority,
  connectivity: 'Connected',      // TODO: 
  status: row.status === 'active' ? 'Stored key' : 'Expired', 
  lastUsed: null,                 // TODO
}));


  return (
    <>
      <PageHeader
        title="Workspace API Keys"
        description="Manage OpenAI-compatible API keys and model allowlists for this account."
      >
        <div className="flex items-center gap-2">
          <Link href={`/${account}/settings/api-keys/access`}>
            <Button variant="secondary">Manage API Access</Button>
          </Link>

          <Link href={`/${account}/settings/api-keys/models`}>
            <Button variant="secondary">Manage Models</Button>
          </Link>

          <Link href={`/${account}/settings/api-keys/create`}>
            <Button>+ Create Key</Button>
          </Link>
        </div>
      </PageHeader>

      <PageBody className="space-y-6">
        {/* Pool Allowlist*/}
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

        

          <div className="flex md:self-start">
            <Link href={`/${account}/settings/api-keys/export`}>
              <Button variant="outline">Download Excel File</Button>
            </Link>
          </div>


        {/* database table */}
        <DataTable<ApiKeyRow>
          pageIndex={page - 1}
          pageCount={pageCount}
          pageSize={pageSize}
          data={data}
          columns={ApiKeysColumns}
        />
      </PageBody>
    </>
  );
}
