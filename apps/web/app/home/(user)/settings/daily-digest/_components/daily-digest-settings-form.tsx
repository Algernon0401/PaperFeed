'use client';

import { useCallback, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { toast } from '@kit/ui/sonner';
import { Button } from '@kit/ui/button';
import { Switch } from '@kit/ui/switch';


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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@kit/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@kit/ui/card';
import { Trans } from '@kit/ui/trans';

import { Tables } from '~/lib/database.types';
import {
  updateDailyDigestSettingsAction,
  sendDailyDigestNowAction,
} from '../_lib/server/server-actions';

const DailyDigestSettingsSchema = z.object({
  enabled: z.boolean(),
  email: z.string().email().optional().or(z.literal('')),
  time: z.string(),
  rss_enabled: z.boolean(),
  rss_feed_url: z.string().url().optional().or(z.literal('')),
});

type DailyDigestFormValues = z.infer<typeof DailyDigestSettingsSchema>;

export function DailyDigestSettingsForm({
  account,
}: {
  account: Tables<'accounts'>;
}) {
  const [isPending, startTransition] = useTransition();
  const [isSending, startSendingTransition] = useTransition();

  const form = useForm<DailyDigestFormValues>({
    resolver: zodResolver(DailyDigestSettingsSchema),
    defaultValues: {
      enabled: account.daily_digest_enabled ?? true,
      email: account.daily_digest_email ?? '',
      time: account.daily_digest_time?.substring(0, 5) ?? '09:00',
      rss_enabled: account.rss_enabled ?? false,
      rss_feed_url: account.rss_feed_url ?? '',
    },
  });

  const onSubmit = useCallback(
    (data: DailyDigestFormValues) => {
      startTransition(async () => {
        try {
          await updateDailyDigestSettingsAction(data);
          toast.success('Settings updated successfully!');
        } catch (error) {
          toast.error(`Failed to update settings: ${(error as Error).message}`);
        }
      });
    },
    [startTransition],
  );

  const onSendNow = useCallback(() => {
    startSendingTransition(async () => {
      try {
        await sendDailyDigestNowAction({});
        toast.success('Daily digest is on its way!');
      } catch (error) {
        toast.error(`Failed to send daily digest: ${(error as Error).message}`);
      }
    });
  }, [startSendingTransition]);

  const hours = Array.from({ length: 24 }, (_, i) => {
    const hour = i.toString().padStart(2, '0');
    return `${hour}:00`;
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Trans i18nKey="Manage your Daily Digest Delivery" />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              name="enabled"
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      <Trans i18nKey="Receive Daily Digest" />
                    </FormLabel>
                    <FormDescription>
                      <Trans i18nKey="Receive email of newest papers about your chosen topics everyday" />
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              name="email"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Trans i18nKey="Manage Delivery Email" />
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={account.email ?? 'Your email'}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    <Trans i18nKey="Set the email to receive your daily delivery" />
                  </FormDescription>
                </FormItem>
              )}
            />

            <FormField
              name="time"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Trans i18nKey="Manage Delivery Time" />
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a time" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {hours.map((hour) => (
                        <SelectItem key={hour} value={hour}>
                          {hour}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    <Trans i18nKey="Set the time you like to receive your delivery" />
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="rss_enabled"
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      Enable RSS Feed in Digest
                    </FormLabel>
                    <FormDescription>
                      Include posts from an external RSS feed in your daily
                      digest.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {form.watch('rss_enabled') ? (
              <FormField
                name="rss_feed_url"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>RSS Feed URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com/feed.xml" {...field} />
                    </FormControl>
                    <FormDescription>
                      The URL of the external RSS feed to include.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}

            <div className="flex space-x-2">
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Saving...' : 'Save Settings'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={onSendNow}
                disabled={isSending}
              >
                {isSending ? 'Sending...' : 'Send Now'}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}