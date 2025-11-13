// import { ServerDataLoader } from '@makerkit/data-loader-supabase-nextjs';
import { AdminGuard } from '@kit/admin/components/admin-guard';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import { AppBreadcrumbs } from '@kit/ui/app-breadcrumbs';
import { PageBody, PageHeader } from '@kit/ui/page';
import { AdminAPITable } from '@kit/admin/components/admin-api-info-table';
import { AdminAPIKeyTable } from '@kit/admin/components/admin-apikeys-table';

import { Tables } from '@kit/supabase/database';
import { Card } from '@kit/ui/card';
import type { Database } from '~/lib/database.types';

interface SearchParams {
  page?: string;
  account_type?: 'all' | 'team' | 'personal';
  query?: string;
  accounts_page: string;
  keys_page?: string;
}

interface AdminAPIPageProps {
  searchParams: Promise<SearchParams>;
  // searchParams: SearchParams;
}

export const metadata = {
  title: `API Keys Activity`,
};


type Account = Tables<'accounts'>;
type AccountWithCount = Account & {
  openai_key_count?: { count: number }[];
  keyCount?: number;
};
// type AccountKeysInfo = {
//   id: string;
//   name: string;
//   is_personal_account: boolean;
//   created_at: string | null;
//   updated_at: string | null;
//   openai_key_count?: { count: number }[];
// }

type KeyRow = Database['public']['Tables']['openai_api_configs']['Row'];
type AccountRow = Database['public']['Tables']['accounts']['Row'];

type KeyWithAccount = KeyRow & {
  account: Pick<AccountRow, 'id' | 'name' | 'is_personal_account'>;
};

async function APIManagementPage(props: AdminAPIPageProps) {
  const client = await getSupabaseServerClient();
  const searchParams = await props.searchParams;

  const type = searchParams.account_type ?? 'all';
  const q = searchParams.query?.trim() ?? '';

  // Accounts Pagination -------------------------------------------------
  const accPage = Math.max(1, Number(searchParams.accounts_page ?? searchParams.page ?? '1') || 1);
  const accLimit = 10; // <- change items per page here
  const accStart = (accPage - 1) * accLimit;
  const accEnd = accStart + accLimit - 1;

  let accQB = client
    .from('accounts')
    .select(`
      id,name,email,is_personal_account,created_at,updated_at,
      openai_key_count:openai_api_configs(count)
    `, { count: 'exact' })
    .order('updated_at', { ascending: false })
    .range(accStart, accEnd);

  if (type !== 'all') accQB = accQB.eq('is_personal_account', type === 'personal');
  if (q) accQB = accQB.or(`name.ilike.%${q}%`);

  const { data: accData, count: accCount, error: accErr } = await accQB;
  if (accErr) throw accErr;

  const accPageCount = Math.max(1, Math.ceil((accCount ?? 0) / accLimit));
  const accRows = (accData as unknown as AccountWithCount[] ?? []).map((d) => ({
    ...d,
    keyCount: d.openai_key_count?.[0]?.count ?? 0,
  }));
  
  // Keys Pagination -------------------------------------------------
  const keysPage = Math.max(1, Number(searchParams.keys_page ?? searchParams.page ?? '1') || 1);
  const keysLimit = 10; // <- change items per page here
  const keysStart = (keysPage - 1) * keysLimit;
  const keysEnd   = keysStart + keysLimit - 1;

  let keysQB = client
    .from('openai_api_configs')
    .select(`
      id, account_id, display_name, status, priority, custom_api_url,
      created_at, updated_at, update_by, update_by_name, allowed_models,
      account:accounts!inner(id, name, is_personal_account)
    `, { count: 'exact' })
    .order('updated_at', { ascending: false })
    .range(keysStart, keysEnd);

  if (type !== 'all') {
    keysQB = keysQB.eq('account.is_personal_account', type === 'personal');
  }
  if (q) {
    keysQB = keysQB.or(`name.ilike.%${q}%`,{ foreignTable: 'accounts' });
  }

  
  const { data: keysData, count: keysCount, error: keysErr } = await keysQB;
  if (keysErr) throw keysErr;
  

  const keysPageCount = Math.max(1, Math.ceil((keysCount ?? 0) / keysLimit));
  const keyRows = keysData as unknown as KeyWithAccount[];

  return (
    <>
      <PageHeader description={<AppBreadcrumbs />}>
      </PageHeader>

      <PageBody>
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between w-full">
            <div>
                <h1 className='text-2xl font-bold text-gray-900'>API Keys Activity</h1>
                <p className="text-muted-foreground text-xs">Track key changes and recent activity across accounts</p>
            </div>
        </div>
        {/* <ServerDataLoader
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
              queryBuilder.or(`name.ilike.%${query}%`);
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
                data={rows}
                filters={{
                  type: searchParams.account_type ?? 'all',
                  query: searchParams.query ?? '',
                }}
              />
            );
          }}
        </ServerDataLoader> */}
        <AdminAPITable
          pageIndex={accPage - 1}
          pageSize={accLimit}
          pageCount={accPageCount}
          data={accRows}
          filters={{
            type: searchParams.account_type ?? 'all',
            query: searchParams.query ?? '',
          }}
          pageParam="accounts_page"
          />
        <div className="py-10 ">
        {/* <hr className="border-1 border-gray-300" /> */}
        </div>
        <div>
          <h2 className='pb-2 text-2l font-bold text-gray-700'>Uploaded Keys</h2>

          <Card>
            {/* <ServerDataLoader
            table={'openai_api_configs'}
            client={client}
            page={page}
            select={`
            id, account_id, display_name, status, priority, custom_api_url, created_at, updated_at,update_by, update_by_name, allowed_models,
            account:accounts!inner(id, name, is_personal_account)
            `}
            where={(queryBuilder) => {
              const { account_type: type, query } = searchParams;
              queryBuilder.order('update_by', { ascending: false });
              if (type && type !== 'all') {
                queryBuilder.eq('account.is_personal_account', type === 'personal');
              }
              if (query) {
                const q = query;
                queryBuilder.or(
                  `name.ilike.%${q}%`,
                  { foreignTable: 'accounts' }
                );
              }

              return queryBuilder;
            }}
          >
            {({ data, page, pageSize, pageCount }) => {
              const rows = data as unknown as KeyWithAccount[];
              return (
                <AdminAPIKeyTable
                  page={page}
                  pageSize={pageSize}
                  pageCount={pageCount}
                  data={rows}
                  filters={{
                    type: searchParams.account_type ?? 'all',
                    query: searchParams.query ?? '',
                  }}
                />
              );
            }}
          </ServerDataLoader> */}
                  {/* Uploaded Keys 表 */}
            <AdminAPIKeyTable
              // data={keysData as any[]}
              data={keyRows ?? []}
              pageIndex={keysPage - 1}
              pageSize={keysLimit}
              pageCount={keysPageCount}
              pageParam="keys_page"
              filters={{ type, query: q }}
            />
          </Card>
        </div>
      </PageBody>
    </>
  );
}

export default AdminGuard(APIManagementPage);
