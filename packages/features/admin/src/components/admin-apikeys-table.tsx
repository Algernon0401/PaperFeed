'use client';
import { ColumnDef } from '@tanstack/react-table';

import { Tables } from '@kit/supabase/database';
import { DataTable } from '@kit/ui/enhanced-data-table';

type KeyBase = Tables<'openai_api_configs'>
type AccountLite = Pick<Tables<'accounts'>, 'id' | 'name' | 'is_personal_account'>;
type KeyWithAccount = KeyBase & {
  account: AccountLite | null;
};

export function AdminAPIKeyTable(
  props: React.PropsWithChildren<{
    data: KeyWithAccount[];
    pageIndex: number;
    pageSize: number;
    pageCount: number;
    pageParam: string;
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
          pageIndex={props.pageIndex}
          pageSize={props.pageSize}
          pageCount={props.pageCount}
          data={props.data}
          columns={getColumns()}
          pageParam={'keys_page'}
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
      header: 'Account Name',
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
      cell: ({ row }) => row.original.update_by_name ?? '—',
    },
    
  ];
}
