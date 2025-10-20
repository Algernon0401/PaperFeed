import Link from 'next/link';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { PageBody, PageHeader } from '@kit/ui/page';
import { Button } from '@kit/ui/button';
import { AppBreadcrumbs } from '@kit/ui/app-breadcrumbs';
import { Card } from '@kit/ui/card';

import { requireUserInServerComponent } from '~/lib/server/require-user-in-server-component';  // MakerKit自带的用户获取方法
import { createApiKeysService } from '~/lib/server/api-keys/api-keys.service';
import { ApiKeysDataTable } from './_components/apikeys-data-table';
import { CreateApiKeyModal } from '~/components/create-api-key-modal';

interface ApiKeysPageProps {
  searchParams: Promise<{ page?: string; query?: string }>;
}

export default async function ApiKeysPage(props: ApiKeysPageProps) {
  const client = getSupabaseServerClient();
  const service = createApiKeysService(client);

  // 获取当前登录用户
  const user = await requireUserInServerComponent();

  // 添加显式 user 检查 (满足 TypeScript)
  if (!user) {
    console.error('User not found after requireUser check.');
    return <div>Error: User authentication failed.</div>;
  }

  // 获取个人账户的 ID (UUID)
  const { data: personalAccount, error: accountError } = await client
    .from('accounts')
    .select('id')
    .eq('primary_owner_user_id', user.id)
    .eq('is_personal_account', true)
    .single();

  if (accountError || !personalAccount) {
    console.error('Error fetching personal account:', accountError);
    return <div>Error loading account information.</div>;
  }

  const accountId = personalAccount.id; // 获取 accountId (UUID)

  // 显式 accountId 检查
  if (!accountId) {
    console.error('Personal account ID is null or empty.');
    return <div>Error loading account information (ID missing).</div>;
  }

  // await 获取 searchParams
  const searchParams = await props.searchParams;
  const { page: pageParam, query = '' } = searchParams;
  const page = Number(pageParam ?? '1');

  // 用 accountId 获取 API Keys
  const { data, pageSize, pageCount } = await service.getApiKeys({
    accountId: accountId, // 传递 accountId
    page,
    query,
  });

  return (
    <>
      <PageHeader className=''
        description={<AppBreadcrumbs />}
      />

      <PageBody className="space-y-6">
        <div className='w-full max-w-screen-xl mx-auto px-4'>
          <Card className='flex flex-col p-4 justify-between'>
            <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between w-full">
              <div>
                  <h1 className='text-2xl font-bold text-gray-900'>Workspace API Keys</h1>
                  <p className="text-muted-foreground text-xs">Manage OpenAI-compatible API keys and model allowlists.</p>
              </div>
              <div className="flex gap-2">
                  {/* <Link href={`/${account}/settings/api-keys/access`}>
                      <Button variant="outline">Manage API access</Button>
                  </Link> */}

                  {/* <Link href={`/settings/api-keys/models`}>
                      <Button variant="outline">Manage models</Button>
                  </Link> */}

                  <CreateApiKeyModal accountId={accountId} />
              </div>
            </div>
            {/* PoolAllowlist 和 Excel 下载 */}
            {/* <div className="flex flex-col gap-1 py-4 md:flex-row md:items-end md:justify-between">
                <PoolAllowlist ... />
                <div> ... </div>
            </div> */}
            <hr className="border-t-1 border-gray-400 my-4"></hr>

            {/* database table */}
            <ApiKeysDataTable
                pageIndex={page - 1}
                pageCount={pageCount}
                pageSize={pageSize}
                // 确保 data 处理了 null 情况
                data={data ?? []}
            />
          </Card>
        </div>
      </PageBody>
    </>
  );
}