'use server';

import { z } from 'zod';

import { enhanceAction } from '@kit/next/actions';
import { getSupabaseServerClient } from '@kit/supabase/server-client';

const CreateWebhookSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  webhook_url: z.string().url('Invalid Webhook URL'),
  account_id: z.string().uuid('Invalid Account ID'),
});

export const createDiscordWebhookAction = enhanceAction(
  async (data) => {
    const client = getSupabaseServerClient();

    const { error } = await client.from('discord_webhooks').insert(data);

    if (error) {
      console.error(error);
      throw new Error('Failed to create webhook');
    }

    return { success: true };
  },
  {
    schema: CreateWebhookSchema,
  },
);

const DeleteWebhookSchema = z.object({
  id: z.string().uuid('Invalid ID'),
});

export const deleteDiscordWebhookAction = enhanceAction(
  async ({ id }) => {
    const client = getSupabaseServerClient();

    const { error } = await client.from('discord_webhooks').delete().match({ id });

    if (error) {
      console.error(error);
      throw new Error('Failed to delete webhook');
    }

    return { success: true };
  },
  {
    schema: DeleteWebhookSchema,
  },
);
