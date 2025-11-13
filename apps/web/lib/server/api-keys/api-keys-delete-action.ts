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
      //event log ----------------------------
      await client.from('event_log').insert([{
        level: 'error',
        module: 'api_keys',
        event_type: 'delete_failed',
        entity_table: 'openai_api_configs',
        entity_id: id,
        actor_user_id: user.id,
        message: error.message, 
                context: {
          phase: 'delete',
          code: error.code,
          details: error.details,
          hint: error.hint,
        },
      }]);
      //end of event log ----------------------------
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
