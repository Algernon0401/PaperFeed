import { Tables } from '@kit/supabase/database';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

import { AppBreadcrumbs } from '@kit/ui/app-breadcrumbs';
import { Badge } from '@kit/ui/badge';
import { Heading } from '@kit/ui/heading';
import { PageBody, PageHeader } from '@kit/ui/page';
import { ProfileAvatar } from '@kit/ui/profile-avatar';

import { AdminApiLogsTable } from './admin-api-logs-table';

type Account = Tables<'accounts'>;
type ApiLog = Tables<'openai_api_log'>;
type KeyRow = { id: string; display_name: string };
type AccountRow = { id: string; name: string };

// Fetch AuditLogs Information
async function loadAuditLogs(accountId: string, limit = 100,page=1): Promise<{
  rows:ApiLog[];
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}> {
  const supabase = getSupabaseServerClient();
  
  const startOffset = (Math.max(page, 1) - 1) * limit;
  const endOffset = startOffset + limit - 1;

  const { data, error,count } = await supabase
    .from('openai_api_log')
    .select(
      '*', { count: 'exact' })
    .eq('account_id', accountId)
    .order('event_time', { ascending: false })
    .range(startOffset, endOffset);

  if (error) throw error;
  return {
    rows: (data ?? []) as ApiLog[],
    page,
    pageSize: limit,
    pageCount: Math.max(1, Math.ceil((count ?? 0) / limit)),
    total: count ?? 0,
  };
}

// Fetch Openai Api Keys Information
async function loadKeyNamesById(ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {};
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from('openai_api_configs')
    .select('id, display_name')
    .in('id', ids);
  if (error) throw error;

  const map: Record<string, string> = {};
  (data as KeyRow[]).forEach(k => { map[k.id] = k.display_name; });
  return map;
}

async function loadActorNamesById(ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {};
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from('accounts')
    .select('id, name')
    .in('id', ids);

  if (error) throw error;

  const map: Record<string, string> = {};
  (data as AccountRow[]).forEach(a => { map[a.id] = a.name ?? a.id; });
  return map;
}

// Display ApiLogs Information
export async function AdminApiAccountPage(props: {
  account: Account;
  searchParams?: { page?: string };
}) {
  const isPersonalAccount = props.account.is_personal_account;
  // Pagination -------------------------------------------------
  const page = Number(props.searchParams?.page ?? '1') || 1;
  const res = await loadAuditLogs(props.account.id, 10, page);
  const logs: ApiLog[] = res.rows;
  const pageSize = res.pageSize;
  const pageCount = res.pageCount;

  // Check key name
  const keyIds = Array.from(
    new Set(logs.map(l => l.key_id).filter((v): v is string => !!v))
  );
  const keyNameById = await loadKeyNamesById(keyIds);
  
  // Check actor name
  const actorIds = Array.from(
    new Set(logs.map(l => l.actor_user_id).filter((v): v is string => !!v))
  );
  const actorNameById = await loadActorNamesById(actorIds);


  return (
    <>
      <PageHeader
        className="border-b"
        description={
          <AppBreadcrumbs
            values={{
              [props.account.id]:
                props.account.name ?? props.account.email ?? 'Account',
            }}
          />
        }
      >
      </PageHeader>

      <PageBody className={'space-y-6 py-4'}>
        <div className={'flex items-center justify-between'}>
          <div className={'flex items-center gap-x-4'}>
            <div className={'flex items-center gap-x-2.5'}>
              <ProfileAvatar
                pictureUrl={props.account.picture_url}
                displayName={props.account.name}
              />
              <div className={'flex flex-col gap-y-1'}>
                <div className={'flex items-left gap-x-2.5'}>
                  <span className={'text-sm font-semibold capitalize'}>
                    {props.account.name}
                  </span>
                

                  {isPersonalAccount ? (
                    <Badge variant="outline">Personal Account</Badge>
                  ) : (
                    <Badge variant="outline">Team Account</Badge>
                  )}
                </div>
                <span className={'text-sm text-muted-foreground'}>
                  ID: {props.account.id}
                </span>
              </div>
            </div>
          </div>
        </div>


        <div className={'flex flex-col gap-y-8'}>
          
          <div className={'divider-divider-x flex flex-col gap-y-2.5'}>
            <Heading level={6}>API Keys Logs</Heading>

            <div className={'rounded-lg border p-2'}>
              <AdminApiLogsTable 
                data={logs} 
                keyNameById={keyNameById}
                actorNameById = {actorNameById}
                pageIndex={page - 1}
                pageSize={pageSize}
                pageCount={pageCount}
              />
            </div>
          </div>
        </div>
      </PageBody>
    </>
  );
}
