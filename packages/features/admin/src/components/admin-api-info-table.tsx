'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

import { zodResolver } from '@hookform/resolvers/zod';
import { ColumnDef } from '@tanstack/react-table';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Tables } from '@kit/supabase/database';
import { DataTable } from '@kit/ui/enhanced-data-table';
import { Form, FormControl, FormField, FormItem } from '@kit/ui/form';
import { Button } from '@kit/ui/button';
import { Input } from '@kit/ui/input';
import { X } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@kit/ui/select';


type Account = Tables<'accounts'>;
type AccountWithCount = Account & {
  openai_key_count?: { count: number }[];
  keyCount?: number;
};

const FiltersSchema = z.object({
  type: z.enum(['all', 'team', 'personal']),
  query: z.string().optional(),
});

export function AdminAPITable(
  props: React.PropsWithChildren<{
    data: AccountWithCount[];
    // data: any[];
    pageIndex: number;
    pageCount: number;
    pageSize: number;
    pageParam: string;
    filters: {
      type: 'all' | 'team' | 'personal';
      query: string;
    };
  }>,

) {
  return (
    <div className={'flex flex-col space-y-4 pt-4'}>
      <div className={'flex space-between'}>
        <AccountsTableFilters filters={props.filters} />
      </div>

      <div className={'rounded-lg border p-2'}>
        <DataTable
          pageSize={props.pageSize}
          pageIndex={props.pageIndex}
          pageCount={props.pageCount}
          pageParam={props.pageParam}
          data={props.data}
          columns={getColumns()}
        />
      </div>
    </div>
  );
}

function AccountsTableFilters(props: {
  filters: z.infer<typeof FiltersSchema>;
}) {
  const form = useForm({
    resolver: zodResolver(FiltersSchema),
    defaultValues: {
      type: props.filters?.type ?? 'all',
      query: props.filters?.query ?? '',
    },
    mode: 'onChange',
    reValidateMode: 'onChange',
  });

  const router = useRouter();
  const pathName = usePathname();

  const onSubmit = ({ type, query }: z.infer<typeof FiltersSchema>) => {
    const params = new URLSearchParams({
      account_type: type,
      query: query ?? '',
    });

    const url = `${pathName}?${params.toString()}`;

    router.push(url);
  };

  // Clear searchParams
  const clearAndSubmit = () => {
    form.setValue('query', '', { shouldDirty: true, shouldTouch: true, shouldValidate: true });
    onSubmit({ type: form.getValues('type'), query: '' });
    setTimeout(() => form.setFocus('query'), 0);
  };
  return (
    <Form {...form}>
      <form
        className={'flex items-center gap-2.5 w-full'}
        onSubmit={form.handleSubmit((data) => onSubmit(data))}
      >
          <div className="flex-1"> 
          <FormField
            name={'query'}
            render={({ field }) => (
              <FormItem>
                <FormControl className={'w-full min-w-36 md:min-w-80'}>
                  {/* Add clear button */}
                  <div className="relative w-full min-w-36 md:min-w-80">
                    <Input
                      data-test={'admin-accounts-table-filter-input'}
                      className={'w-full pr-9'}
                      placeholder={`Search account...`}
                      {...field}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.stopPropagation();
                          clearAndSubmit();
                        }
                        }}
                    />
                    {field.value?.length ? (
                      <Button
                        type={'button'}
                        variant={'ghost'}
                        size={'icon'}
                        aria-label={'Clear search'}
                        className={'absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7'}
                        onClick={clearAndSubmit}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </div>
                </FormControl>
              </FormItem>
            )}
          />
          </div>
          <Select
            value={form.watch('type')}
            onValueChange={(value) => {
              form.setValue(
                'type',
                value as z.infer<typeof FiltersSchema>['type'],
                {
                  shouldValidate: true,
                  shouldDirty: true,
                  shouldTouch: true,
                },
              );

              return onSubmit(form.getValues());
            }}
          >      
          <SelectTrigger className="w-44">
            <SelectValue placeholder={'Account Type'} />
          </SelectTrigger>

          <SelectContent>
            <SelectGroup>
              <SelectLabel>Account Type</SelectLabel>
              <SelectItem value={'all'}>All accounts</SelectItem>
              <SelectItem value={'team'}>Team</SelectItem>
              <SelectItem value={'personal'}>Personal</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </form>
    </Form>
  );
}

function getColumns():ColumnDef<AccountWithCount, unknown>[]  {
  return [
    {
      id: 'name',
      header: 'Name',
      cell: ({ row }) => {
        return (
          <Link
            prefetch={false}
            className={'hover:underline'}
            href={`/admin/api-keys-activity/${row.original.id}`}
          >
            {row.original.name}
          </Link>
        );
      },
    },
    {
      id: 'type',
      header: 'Type',
      cell: ({ row }) => {
        return row.original.is_personal_account ? 'Personal' : 'Team';
      },
    },
    {
      id: 'apiKeys',
      header: 'API Keys',
      cell: ({ row }) => {
        const keyCount = row.original.openai_key_count?.[0]?.count ?? 0;
        return keyCount;
      },
    },
    {
      id: 'details',
      cell: ({ row }) => (
        <Link href={`/admin/api-keys-activity/${row.original.id}`}>
          <Button size="sm" variant="outline">
            View More
          </Button>
        </Link>
      )
    }
  ];
}
