'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@kit/ui/badge';     
import { ApiKeyRow } from '../page';

const ConnectivityDot = ({ ok }: { ok: boolean }) => (
  <span
    className={`mr-2 inline-block h-2 w-2 rounded-full ${
      ok ? 'bg-green-500' : 'bg-red-500'
    }`}
  />
);

export const ApiKeysColumns: ColumnDef<ApiKeyRow>[] = [
  {
    header: 'Display Name',
    accessorKey: 'displayName',
    cell: ({ row }) => <span className="font-medium">{row.original.displayName}</span>,
  },
  {
    header: 'Allowed Models',
    accessorKey: 'allowedModels',
    cell: ({ row }) => (
      <div className="flex flex-wrap gap-1">
        {row.original.allowedModels.map((m) => (
          <Badge key={m} variant="outline" className="text-xs">
            {m}
          </Badge>
        ))}
      </div>
    ),
    size: 280,
  },
  {
    header: 'Custom API URL',
    accessorKey: 'customApiUrl',
    cell: ({ getValue }) => (
      <span className="text-muted-foreground">{String(getValue() || '—')}</span>
    ),
  },
  {
    header: 'Priority',
    accessorKey: 'priority',
    cell: ({ getValue }) => <span className="tabular-nums">{getValue() as number}</span>,
    size: 80,
  },
  {
    header: 'Connectivity',
    accessorKey: 'connectivity',
    cell: ({ row }) => (
      <span className="inline-flex items-center">
        <ConnectivityDot ok={row.original.connectivity === 'Connected'} />
        {row.original.connectivity}
      </span>
    ),
    size: 140,
  },
  {
    header: 'Status',
    accessorKey: 'status',
    cell: ({ row }) => (
      <Badge
        variant={row.original.status === 'Stored key' ? 'default' : 'destructive'}
        className="text-xs"
      >
        {row.original.status}
      </Badge>
    ),
    size: 120,
  },
  {
    header: 'Last Used',
    accessorKey: 'lastUsed',
    cell: ({ row }) => <span>{row.original.lastUsed ?? 'N/A'}</span>,
    size: 140,
  },
];
