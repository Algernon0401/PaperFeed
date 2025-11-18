'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { useQuery } from '@tanstack/react-query';
import { toast } from '@kit/ui/sonner';

import { getSupabaseBrowserClient } from '@kit/supabase/browser-client';
import { Button } from '@kit/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@kit/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@kit/ui/form';
import { Input } from '@kit/ui/input';
import { LoadingOverlay } from '@kit/ui/loading-overlay';

import { createDiscordWebhookAction, deleteDiscordWebhookAction } from '../_lib/server-actions';

const WebhookSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  webhook_url: z.string().url('Invalid Webhook URL'),
});

export function DiscordWebhooksManager({ accountId }: { accountId: string }) {
  const client = getSupabaseBrowserClient();

  const { data: webhooks, isLoading, refetch } = useQuery({
    queryKey: ['discord-webhooks', accountId],
    queryFn: async () => {
      const { data, error } = await client
        .from('discord_webhooks')
        .select('id, name, webhook_url')
        .eq('account_id', accountId);

      if (error) {
        throw error;
      }

      return data;
    },
  });

  const form = useForm<z.infer<typeof WebhookSchema>>({
    resolver: zodResolver(WebhookSchema),
    defaultValues: {
      name: '',
      webhook_url: '',
    },
  });

  const onSubmit = async (data: z.infer<typeof WebhookSchema>) => {
    try {
      await createDiscordWebhookAction({ ...data, account_id: accountId });
      toast.success('Webhook created successfully');
      form.reset();
      await refetch();
    } catch (error) {
      toast.error(`Failed to create webhook: ${(error as Error).message}`);
    }
  };

  const onDelete = async (id: string) => {
    try {
      await deleteDiscordWebhookAction({ id });
      toast.success('Webhook deleted successfully');
      await refetch();
    } catch (error) {
      toast.error(`Failed to delete webhook: ${(error as Error).message}`);
    }
  };

  return (
    <div className='flex flex-col space-y-8'>
      <Card>
        <CardHeader>
          <CardTitle>Add New Webhook</CardTitle>
          <CardDescription>
            Add a new Discord webhook to send notifications to.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
              <FormField
                name='name'
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder='e.g., General Channel' />
                    </FormControl>
                    <FormDescription>
                      A friendly name for your webhook.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name='webhook_url'
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Webhook URL</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type='url'
                        placeholder='https://discord.com/api/webhooks/...'
                      />
                    </FormControl>
                    <FormDescription>
                      The URL of the Discord webhook.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type='submit' disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Adding...' : 'Add Webhook'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Manage Webhooks</CardTitle>
          <CardDescription>
            Your existing Discord webhooks.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingOverlay />
          ) : (
            <div className='flex flex-col space-y-4'>
              {webhooks?.length === 0 ? (
                <p>No webhooks found.</p>
              ) : (
                webhooks?.map((webhook) => (
                  <div
                    key={webhook.id}
                    className='flex items-center justify-between rounded-md border p-4'
                  >
                    <div>
                      <p className='font-medium'>{webhook.name}</p>
                      <p className='text-muted-foreground text-sm'>
                        {webhook.webhook_url}
                      </p>
                    </div>
                    <Button
                      variant='destructive'
                      size='sm'
                      onClick={() => onDelete(webhook.id)}
                    >
                      Delete
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
