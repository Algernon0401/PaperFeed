'use server';

import { z } from 'zod';
import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { enhanceAction } from '@kit/next/actions';

const DeleteApiKeySchema = z.object({
  id: z.string().uuid(),
});

export const deleteApiKeyAction = enhanceAction(
  async ({ id }, user) => {
    const client = getSupabaseServerClient();

    const { error } = await client
      .from('openai_api_configs')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Delete error:', error);
      throw new Error(error.message);
    }

    return { success: true, message: 'API Key deleted.' };
  },
  {
    schema: DeleteApiKeySchema,
    auth: true,
  }
);
