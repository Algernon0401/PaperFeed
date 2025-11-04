'use client';
import { ColumnDef } from '@tanstack/react-table';

import { Tables } from '@kit/supabase/database';
import { DataTable } from '@kit/ui/enhanced-data-table';

// type KeyBase = Pick<
//   Tables<'openai_api_configs'>,
//   'id' | 'account_id' | 'display_name' | 'status' | 'priority' | 'custom_api_url' | 'created_at' | 'updated_at' | 'allowed_models'
// >;
type KeyBase = Tables<'openai_api_configs'>
type AccountLite = Pick<Tables<'accounts'>, 'id' | 'name' | 'is_personal_account'>;
type KeyWithAccount = KeyBase & {
  account: AccountLite | null;
  // updated_by_user?: AccountLite | null;
};

export function AdminAPIKeyTable(
  props: React.PropsWithChildren<{
    data: KeyWithAccount[];
    pageCount: number;
    pageSize: number;
    page: number;
    filters: {
      type: 'all' | 'team' | 'personal';
      query: string;
    };
  }>,

) {
  return (
    <div className={'flex flex-col space-y-4'}>
      <div className={'rounded-lg border p-2'}>
        <DataTable
          pageSize={props.pageSize}
          pageIndex={props.page - 1}
          pageCount={props.pageCount}
          data={props.data}
          columns={getColumns()}
        />
      </div>
    </div>
  );
}

function getColumns():ColumnDef<KeyWithAccount, unknown>[]  {
  return [
    {
      id: 'keyName',
      header: 'Key Name',
      cell: ({ row }) => row.original.display_name,
    },    
    {
      id: 'accountName',
      header: 'Account',
      cell: ({ row }) => row.original.account?.name ?? '—',
    },
    {
      id: 'accountType',
      header: 'Type',
      cell: ({ row }) =>
        row.original.account?.is_personal_account ? 'Personal' : 'Team',
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => row.original.status,
    },
    {
      id: 'priority',
      header: 'Priority',
      cell: ({ row }) => row.original.priority,
    },
    {
      id: 'allowed_models',
      header: 'Allowed Models',
      cell: ({ row }) => {
        const models = row.original.allowed_models;
        const content =
          Array.isArray(models) && models.length > 0
            ? models.join(', ')
            : 'All models';

        return (
          <div className="whitespace-pre-wrap min-w-[200px] max-w-[400px]">
            {content}
          </div>
        );
      },
    },
    {
      id: 'UpdatedAt',
      header: 'Last Update',
      // cell: ({ row }) => new Date(row.original.updated_at).toLocaleString(),
      cell: ({ row }) => row.original.update_by ?? '—',
      // cell: ({ row }) => row.original.updated_by_user?.name ?? '—',
    //   cell: ({ row }) => {
    // console.log('row.original:', row.original);
    // // return row.original.updated_by_user ?? '—';
    //   }
    },
    
  ];
}
