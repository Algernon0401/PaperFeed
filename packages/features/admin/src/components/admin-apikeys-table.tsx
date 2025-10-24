'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

// import { zodResolver } from '@hookform/resolvers/zod';
// import { useReactTable, getCoreRowModel, flexRender } from '@tanstack/react-table';
import { ColumnDef } from '@tanstack/react-table';
// import { EllipsisVertical } from 'lucide-react';
// import { useForm } from 'react-hook-form';
// import { z } from 'zod';

import { Tables } from '@kit/supabase/database';
import { DataTable } from '@kit/ui/enhanced-data-table';
import { Form, FormControl, FormField, FormItem } from '@kit/ui/form';
import { Input } from '@kit/ui/input';

type KeyBase = Pick<
  Tables<'openai_api_configs'>,
  'id' | 'account_id' | 'display_name' | 'status' | 'priority' | 'custom_api_url' | 'created_at' | 'updated_at' | 'allowed_models'
>;
type AccountLite = Pick<Tables<'accounts'>, 'id' | 'name' | 'is_personal_account' | 'email'>;
type KeyWithAccount = KeyBase & {
  account: AccountLite | null;
};


export function AdminAPIKeyTable(
  props: React.PropsWithChildren<{
    // data: Account[];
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
    //   cell: ({ row }) => row.original.allowed_models,
      cell: ({row}) => {
      const models = row.original.allowed_models;
      return Array.isArray(models) ? models.join(', ') : '';
    }
    },
    {
      id: 'UpdatedAt',
      header: 'Last Update',
      cell: ({ row }) => new Date(row.original.updated_at).toLocaleString(),
    },
    
  ];
}
