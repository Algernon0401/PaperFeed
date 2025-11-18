'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { enhanceAction } from '@kit/next/actions';
import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { getMailer } from '@kit/mailers';
import { renderDailyDigestEmail } from '~/lib/server/delivery/render-daily-digest';

const DailyDigestSettingsSchema = z.object({
  enabled: z.boolean(),
  email: z.string().email().optional().or(z.literal('')),
  time: z.string(),
  rss_enabled: z.boolean(),
  rss_feed_url: z.string().optional().or(z.literal('')),
});

export const updateDailyDigestSettingsAction = enhanceAction(
  async (data, user) => {
    const client = getSupabaseServerClient();

    const settings = {
      daily_digest_enabled: data.enabled,
      daily_digest_email: data.email || null,
      daily_digest_time: `${data.time}:00`,
      rss_enabled: data.rss_enabled,
      rss_feed_url: data.rss_feed_url || null,
    };

    const { error } = await client
      .from('accounts')
      .update(settings)
      .eq('id', user.id);

    if (error) {
      throw error;
    }

    revalidatePath('/home/settings/daily-digest');

    return {
      success: true,
    };
  },
  {
    schema: DailyDigestSettingsSchema,
  },
);

export const sendDailyDigestNowAction = enhanceAction(async (_, user) => {
  const client = getSupabaseServerClient();

  const { data: account, error: accountError } = await client
    .from('accounts')
    .select(`name, email, daily_digest_email`)
    .eq('id', user.id)
    .single();

  if (accountError) {
    throw accountError;
  }

  if (!account) {
    throw new Error('User account not found.');
  }

  const mailer = await getMailer();
  const from = process.env.EMAIL_SENDER;
  const productName = 'Daily Paper';

  if (!from) {
    throw new Error('EMAIL_SENDER environment variable is not set.');
  }

  const userDisplayName = account.name || 'there';
  const deliveryEmail = account.daily_digest_email || account.email;

  if (!deliveryEmail) {
    throw new Error('No email address found for the user.');
  }

  const digestResult = await renderDailyDigestEmail({
    accountId: user.id,
    userDisplayName,
  });

  if (!digestResult) {
    throw new Error('Could not generate email. Make sure papers exist and AI service is valid.');
  }

  const { subject, html } = digestResult;

  await mailer.sendEmail({
    to: deliveryEmail,
    from,
    subject,
    html,
  });

  return {
    success: true,
  };
}, {
  auth: true,
});