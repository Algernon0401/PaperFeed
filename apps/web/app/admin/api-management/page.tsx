import { ServerDataLoader } from '@makerkit/data-loader-supabase-nextjs';

import { AdminAPITable } from '@kit/admin/components/admin-api-table';

import { AdminCreateUserDialog } from '@kit/admin/components/admin-create-user-dialog';
import { AdminGuard } from '@kit/admin/components/admin-guard';
import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { AppBreadcrumbs } from '@kit/ui/app-breadcrumbs';
import { Button } from '@kit/ui/button';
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
            return (
              <AdminAPITable
                page={page}
                pageSize={pageSize}
                pageCount={pageCount}
                data={data}
                filters={{
                  type: searchParams.account_type ?? 'all',
                  query: searchParams.query ?? '',
                }}
              />
            );
          }}
        </ServerDataLoader>
      </PageBody>
    </>
  );
}

export default AdminGuard(APIManagementPage);
