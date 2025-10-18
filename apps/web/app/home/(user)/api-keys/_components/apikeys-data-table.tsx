// 'use client';

// import Link from 'next/link';

// import { ColumnDef } from '@tanstack/react-table';
// import { Button } from '@kit/ui/button';
// import { DataTable } from '@kit/ui/enhanced-data-table';

// import { Tables } from '~/lib/database.types';
// import { APIKeysStatusBadge } from './apikeys-status-badge';

// import { EllipsisVertical } from 'lucide-react';
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuGroup,
//   DropdownMenuItem,
//   DropdownMenuLabel,
//   DropdownMenuTrigger,
// } from '@kit/ui/dropdown-menu';

// // type APIKeysInfo = Tables<'openai_api_configs'>;
// type APIKeysRow = Tables<'openai_api_configs'>;

// export function ApiKeysDataTable(props: {
//   data: APIKeysRow[];
//   pageSize: number;
//   pageIndex: number;
//   pageCount: number;
// }) {
//   return <DataTable {...props} columns={getColumns()} />;
// }

// function getColumns(): ColumnDef<APIKeysRow>[] {
//   return [
//     {
//       header: 'Display Name',
//       cell({ row }) {
//         const apiInfo = row.original;
//         return apiInfo.display_name; 
//         // (
//           // <Link className={'hover:underline'} href={`tickets/${apiInfo.id}`}>
//           //   {apiInfo.title}
//           // </Link>
//         // );
//       },
//     },
//     {
//       header: 'Allowed Models',
//       cell({ row }) {
//         const apiInfo = row.original;
//         return apiInfo.allowed_models;
//       },
//     },
//     {
//       header: 'Custom API URL',
//       cell({ row }) {
//         const customURL = row.original.custom_api_url; 
//         // return apiInfo.custom_api_url; 
//         return customURL ? (
//       <a
//         href={customURL}
//         target="_blank"
//         rel="noopener noreferrer"
//         className="text-blue-600 underline hover:text-blue-800"
//       >
//         {customURL}
//       </a>
//     ) : (
//       <span className="text-muted-foreground">—</span>
//     );
//       },
//     },
//     // {
//     //   header: 'Priority',
//     //   cell: ({ row }) => row.original.priority,
//     //   meta: { className: 'text-center' }, 
//     // },
//     {
//       id: 'priority',
//       header: () => (
//         <div className="flex w-full items-center justify-center">Priority</div>
//       ),
//       cell: ({ row }) => (
//         <div className="w-full text-center tabular-nums">
//           {row.original.priority}
//         </div>
//       ),
//     },  
//     {
//       header: 'Connectivity',
//       cell({ row }) {
//         const apiInfo = row.original;
//         return <APIKeysStatusBadge status={apiInfo.status} />;
//       },
//     },
//     {
//       header: 'Updated At',
//       cell({ row }) {
//         const apiInfo = row.original;
//         const date = new Date(apiInfo.updated_at);

//         return getDateString(date);
//       },
//     },
//     {
//       id: 'actions',
//       header: () => <div className=""></div>,
//       cell: ({ row }) => {
//         return (
//           <div className={'flex justify-end'}>
//             <DropdownMenu>
//               <DropdownMenuTrigger asChild>
//                 <Button variant={'outline'} size={'icon'}>
//                   <EllipsisVertical className={'h-4'} />
//                 </Button>
//               </DropdownMenuTrigger>

//               <DropdownMenuContent align={'end'}>
//                 <DropdownMenuGroup>

//                   <DropdownMenuItem>
//                     <Link
//                       className={'h-full w-full'}
//                       href={`#`}
//                     >
//                       Edit
//                     </Link>
//                   </DropdownMenuItem>

//                   <DropdownMenuItem>
//                     <Link
//                       className={'h-full w-full'}
//                       href={`#`}
//                     >
//                       Remove
//                     </Link>
//                   </DropdownMenuItem>
                  
//                 </DropdownMenuGroup>
//               </DropdownMenuContent>
//             </DropdownMenu>
//           </div>
//         );
//       },
//     },

//   ];
// }

// function getDateString(date: Date) {
//   const day = date.toLocaleDateString();
//   const time = date.toLocaleTimeString();

//   return `${day} - ${time}`;
// }



'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import type { Tables } from '~/lib/database.types';
import { ColumnDef } from '@tanstack/react-table';

import { Button } from '@kit/ui/button';
import { DataTable } from '@kit/ui/enhanced-data-table';
import { EllipsisVertical } from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup,
  DropdownMenuItem, DropdownMenuTrigger,
} from '@kit/ui/dropdown-menu';



import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@kit/ui/alert-dialog';


import { ExclamationTriangleIcon } from '@radix-ui/react-icons';
import { Alert, AlertDescription, AlertTitle } from '@kit/ui/alert';


import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@kit/ui/dialog';
import { Input } from '@kit/ui/input';
import { Label } from '@kit/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@kit/ui/select';
import Link from 'next/link';
import { APIKeysStatusBadge } from './apikeys-status-badge';
import { rawListeners } from 'process';

type APIKeysRow = Tables<'openai_api_configs'>;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export function ApiKeysDataTable(props: {
  data: APIKeysRow[];
  pageSize: number;
  pageIndex: number;
  pageCount: number;
}) {
  const router = useRouter();

  // remove
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  async function handleRemove(id: string) {
    setBusyId(id);
    setErrorMessage(null);

    const { error } = await supabase
      .from('openai_api_configs')
      .delete()
      .eq('id', id);

    setBusyId(null);

    if (error) {
      setErrorMessage(error.message);
      return;
    }
    router.refresh();
  }


  // edit
  const [editing, setEditing] = useState<APIKeysRow | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSaveEdit() {
    if (!editing) return;
    setSaving(true);
    const { id, display_name, custom_api_url, priority, status, allowed_models } = editing;
    const { error } = await supabase
      .from('openai_api_configs')
      .update({
        display_name,
        custom_api_url,
        priority,
        status,
        allowed_models,
      })
      .eq('id', id);
    setSaving(false);

    if (error) {
      setErrorMessage(error.message);
    }
    setEditing(null);
    router.refresh();
  }

  return (
        <>
        {errorMessage && (
        <Alert variant={'warning'} className="mb-4">
          <ExclamationTriangleIcon className="h-5 w-5" />

          <AlertTitle>
            <span>Failed Action</span>
          </AlertTitle>

          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <DataTable
        {...props}
        columns={getColumns({
          onEdit: (row) => setEditing(row),
          onRemove: handleRemove,
          busyId,
        })}
      />

      {/* Edit Dialog */}
      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit API Key</DialogTitle>
          </DialogHeader>

          {editing && (
            <div className="grid gap-4 py-2">
              <div className="grid gap-2">
                <Label>Display Name</Label>
                <Input
                  value={editing.display_name ?? ''}
                  onChange={(e) =>
                    setEditing({ ...editing, display_name: e.target.value })
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label>Custom API URL</Label>
                <Input
                  placeholder="https://api.openai.com/v1"
                  value={editing.custom_api_url ?? ''}
                  onChange={(e) =>
                    setEditing({ ...editing, custom_api_url: e.target.value })
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label>Priority</Label>
                <Input
                  type="number"
                  value={editing.priority ?? 0}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      priority: Number(e.target.value || 0),
                    })
                  }
                />
              </div>

              <div className="grid gap-1">
                <Label>Connectivity</Label>
                <Select
                  value={editing.status}
                  onValueChange={(v) =>
                    setEditing({ ...editing, status: v as APIKeysRow['status'] })
                  }
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Connected</SelectItem>
                    <SelectItem value="inactive">Not Connected</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label>Allowed Models</Label>
                <Input
                  placeholder="gpt-4, gpt-3.5, codex-mini-latest"
                  value={editing.allowed_models?.join(', ') ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      allowed_models: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter((s) => s.length > 0),
                    })
                  }
                />
              </div>         

            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function getColumns(ctx: {
  onEdit: (row: APIKeysRow) => void;
  onRemove: (id: string) => void;
  busyId: string | null;
}): ColumnDef<APIKeysRow>[] {
  return [
    { header: 'Display Name', cell: ({ row }) => row.original.display_name },
    { header: 'Allowed Models', cell: ({row}) => {
      const models = row.original.allowed_models;
      return Array.isArray(models) ? models.join(', ') : '';
    }},
    {
      header: 'Custom API URL',
      cell: ({ row }) => {
        const url = row.original.custom_api_url;
        return url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-800">
            {url}
          </a>
        ) : <span className="text-muted-foreground">—</span>;
      },
    },
    {
      id: 'priority',
      header: () => <div className="flex w-full items-center justify-center">Priority</div>,
      cell: ({ row }) => <div className="w-full text-center tabular-nums">{row.original.priority}</div>,
    },
    { header: 'Connectivity', cell: ({ row }) => <APIKeysStatusBadge status={row.original.status} /> },
    { header: 'Updated At', cell: ({ row }) => {
        const date = new Date(row.original.updated_at);
        return getDateString(date);
    } },
    {
      id: 'actions',
      header: () => <div />,
      cell: ({ row }) => {
        const id = row.original.id;
        const removing = ctx.busyId === id;
        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" disabled={removing}>
                  <EllipsisVertical className="h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => ctx.onEdit(row.original)}>
                    Edit
                  </DropdownMenuItem>
                  {/* <DropdownMenuItem
                    className="text-red-600"
                    onClick={() => ctx.onRemove(id)}
                  > Remove
                  </DropdownMenuItem> */}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <DropdownMenuItem
                        className="text-red-600"
                        onSelect={(e) => e.preventDefault()}
                      >
                        Remove
                      </DropdownMenuItem>
                    </AlertDialogTrigger>

                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently delete your API Key.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-red-600 hover:bg-red-700"
                          onClick={() => ctx.onRemove(id)}
                        >
                          Yes, delete it
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>


                  
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];
}

function getDateString(date: Date) {
  // const day = date.toLocaleDateString();
  // const time = date.toLocaleTimeString();
  const day = date.toLocaleDateString('en-GB', { timeZone: 'UTC' });
  const time = date.toLocaleTimeString('en-GB', { timeZone: 'UTC', hour12: false });


  return `${day} - ${time}`;
}