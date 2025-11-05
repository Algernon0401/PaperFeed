'use server';

import { z } from 'zod';
import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { enhanceAction } from '@kit/next/actions';

const UpdateApiKeySchema = z.object({
  id: z.string().uuid(),
  display_name: z.string().min(1),
  custom_api_url: z.string().url(),
  priority: z.number().int().min(0),
  status: z.enum(['active', 'inactive']),
  allowed_models: z.array(z.string()).nullable(),
});

export const updateApiKeyAction = enhanceAction(
  async (params,user) => {
    const client = getSupabaseServerClient();
    
    const { error } = await client
      .from('openai_api_configs')
      .update({
        display_name: params.display_name,
        custom_api_url: params.custom_api_url,
        priority: params.priority,
        status: params.status,
        allowed_models: params.allowed_models,
        update_by: user.id,
        update_by_name: (user?.email as string) ?? 'Unknown',
      })
      .eq('id', params.id);

    if (error) {
      console.error('Update error:', error);
      throw new Error(error.message);
    }

    return { success: true, message: 'API Key updated.' };
  },
  {
    schema: UpdateApiKeySchema,
    auth: true,
  }
);
