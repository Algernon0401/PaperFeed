// @kit/admin/components/admin-api-logs-table.tsx
'use client';

import { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@kit/ui/enhanced-data-table';
import { Tables } from '@kit/supabase/database';
import { JsonCell } from './json-cell';

type ApiLog=Tables<'openai_api_log'>
// type ApiLog = {
//   account_id: string | null;
//   actor_user_id: string | null;
//   diff: any; // Json
//   error_message: string | null;
//   event_time: string;
//   event_type: string;
//   id: number;
//   key_id: string | null;
//   new_row: any; // Json
//   old_row: any; // Json
//   request_id: string | null;
//   success: boolean;
// };

export function AdminApiLogsTable(props: { 
    data: ApiLog[];
    // data: any[];
    keyNameById: Record<string, string>;
    actorNameById: Record<string, string>;
    pageIndex: number;
    pageSize: number;
    pageCount: number;
}) {
  const {pageIndex, pageSize, pageCount } = props;
  return <DataTable
    data={props.data} 
    columns={getColumns(props.keyNameById,props.actorNameById)}
    pageIndex={pageIndex}
    pageSize={pageSize}
    pageCount={pageCount}
    />;
}

function getColumns(keyNameById: Record<string, string>, actorNameById:Record<string, string>): ColumnDef<ApiLog>[] {
  return [
    {
      header: 'Time',
      accessorKey: 'event_time',
      cell: ({ getValue }) => dtf.format(new Date(getValue<string>()))
    },
    {
      header: 'Key Name',
      id: 'key_display_name',
      cell: ({ row }) => {
        const id = row.original.key_id ?? null;
        const name = id ? keyNameById[id] : undefined;

        return (
          <div>
            <div>{name ?? id ?? '-'}</div>
            {id && (
              <div className="text-xs text-muted-foreground">{id}</div>
            )}
          </div>
        );
      },
    },
    {
      header: 'Event',
      accessorKey: 'event_type',
      cell: ({ row }) => {return row.original.event_type}
    },
    
    {
      header: 'Actor',
      id: 'actor',
      cell: ({ row }) => {
        const id = row.original.actor_user_id ?? '';
        const name = id ? actorNameById[id] : undefined;
        return (
            <div>
            <div>{ name?? '-'}</div>
            <div className="text-xs text-muted-foreground">
                {row.original.actor_user_id ?? '-'}
            </div>
            </div>
        )},      
    },
    // Leave this hidden and display it when necessary
    // {
    //   header: 'Error',
    //   accessorKey: 'error_message',
    //   cell: ({ getValue }) => {
    //     const v = getValue<string | null>() ?? '-';
    //     return (
    //       <span title={v} className="block max-w-[360px] truncate">
    //         {v}
    //       </span>
    //     );
    //   },
    // },

    {
    id: 'details',
    cell: ({ row }) => <JsonCell value={row.original.diff} />,
    }
  ];
}


const dtf = new Intl.DateTimeFormat('en-AU', {
  timeZone: 'Australia/Sydney',
  hour12: false,
  dateStyle: 'medium',
  timeStyle: 'short',
});