import { use } from 'react';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { DataTable } from '@kit/ui/enhanced-data-table';
import { PageBody, PageHeader } from '@kit/ui/page';

import { createApiKeysService } from '~/lib/server/api-keys/api-keys.service';

interface ApiKeysPageProps {
  params: Promise<{
    account: string;
  }>;
  searchParams: Promise<{
    page?: string;
    query?: string;
  }>;
}

export default function ApiKeysPage(props: ApiKeysPageProps) {
  const client = getSupabaseServerClient();
  const service = createApiKeysService(client);

  const { account } = use(props.params);
  const { page: pageParam, query = '' } = use(props.searchParams);
  const page = Number(pageParam ?? '1');

  const { data, pageSize, pageCount } = use(
    service.getApiKeys({
      accountSlug: account,
      page,
      query,
    }),
  );

  return (
    <>
      <PageHeader
        title={'API Keys'}
        description={
          'Here you can mange your API keys.'
        }
      />

      <PageBody>
        <DataTable
          pageIndex={page - 1}
          pageCount={pageCount}
          pageSize={pageSize}
          data={data}
          columns={[]}
        />
      </PageBody>
    </>
  );
}