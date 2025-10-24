import { ServerDataLoader } from '@makerkit/data-loader-supabase-nextjs';

import { AdminAPITable } from '@kit/admin/components/admin-api-table';
import { AdminAPIKeyTable } from '@kit/admin/components/admin-apikeys-table';

import { AdminGuard } from '@kit/admin/components/admin-guard';
import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { AppBreadcrumbs } from '@kit/ui/app-breadcrumbs';
// import { AdminCreateUserDialog } from '@kit/admin/components/admin-create-user-dialog';
// import { Button } from '@kit/ui/button';
import { PageBody, PageHeader } from '@kit/ui/page';

interface SearchParams {
  page?: string;
  account_type?: 'all' | 'team' | 'personal';
  query?: string;
}

interface AdminAPIPageProps {
  searchParams: Promise<SearchParams>;
}

export const metadata = {
  title: `API Management`,
};


import { Tables } from '@kit/supabase/database';
import { Card } from '@kit/ui/card';
type Account = Tables<'accounts'>;
type AccountWithCount = Account & {
  openai_key_count?: { count: number }[];
  keyCount?: number;
};

// type OpenaiAPI = Tables<'openai_api_configs'>;

async function APIManagementPage(props: AdminAPIPageProps) {
  const client = getSupabaseServerClient();
  const searchParams = await props.searchParams;
  const page = searchParams.page ? parseInt(searchParams.page) : 1;

  return (
    <>
      <PageHeader description={<AppBreadcrumbs />}>
      </PageHeader>

      <PageBody>
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between w-full">
            <div>
                <h1 className='text-2xl font-bold text-gray-900'>API Management</h1>
                <p className="text-muted-foreground text-xs">Manage Platform OpenAI Keys and Model Configurations</p>
            </div>
        </div>
        <ServerDataLoader
          table={'accounts'}
          client={client}
          page={page}
          select={`
          id,name,email,is_personal_account,created_at,updated_at,
          openai_key_count:openai_api_configs(count)
        `}
          where={(queryBuilder) => {
            const { account_type: type, query } = searchParams;
            if (type && type !== 'all') {
              queryBuilder.eq('is_personal_account', type === 'personal');
            }
            if (query) {
              queryBuilder.or(`name.ilike.%${query}%,email.ilike.%${query}%`);
            }
            return queryBuilder;
          }}
        >
          {({ data, page, pageSize, pageCount }) => {
            const rows = (data as unknown as AccountWithCount[]).map(d => ({
            ...d,
            keyCount: d.openai_key_count?.[0]?.count ?? 0,
    }));
            return (
              <AdminAPITable
                page={page}
                pageSize={pageSize}
                pageCount={pageCount}
                // data={data}
                data={rows}
                filters={{
                  type: searchParams.account_type ?? 'all',
                  query: searchParams.query ?? '',
                }}
              />
            );
          }}
        </ServerDataLoader>
        <div className="py-10 ">
        <hr className="border-1 border-gray-300" />
        </div>
        <div>
          <h2 className='pb-2 text-2l font-bold text-gray-700'>Uploaded Keys</h2>

          <Card>
            <ServerDataLoader
            table={'openai_api_configs'}
            client={client}
            page={page}
            select={`
            id, account_id, display_name, status, priority, custom_api_url, created_at, updated_at,allowed_models,
            account:accounts!inner(id, name, is_personal_account, email)
          `}
            where={(queryBuilder) => {
              const { account_type: type, query } = searchParams;
              queryBuilder.order('created_at', { ascending: false });
              if (type && type !== 'all') {
                queryBuilder.eq('is_personal_account', type === 'personal');
              }
              // if (query) {
              //   queryBuilder.or(`account.name.ilike.%${query}%`);
              // }
              return queryBuilder;

            }}
          >
            {({ data, page, pageSize, pageCount }) => {;
              return (
                <AdminAPIKeyTable
                  page={page}
                  pageSize={pageSize}
                  pageCount={pageCount}
                  // data={data}
                  data={data as any}
                  filters={{
                    type: searchParams.account_type ?? 'all',
                    query: searchParams.query ?? '',
                  }}
                />
              );
            }}
          </ServerDataLoader>
          </Card>
        </div>
      </PageBody>
    </>
  );
}

export default AdminGuard(APIManagementPage);
