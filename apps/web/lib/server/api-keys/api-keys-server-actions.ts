'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { enhanceAction } from '@kit/next/actions';

// 接收前端字段
const CreateApiKeySchema = z.object({
  name: z.string().min(1, 'Key name is required'),
  priority: z.number().int().min(0),
  customApiUrl: z.string().url(),
  apiKey: z.string().min(1),
  allowedModels: z.array(z.string()),
  notes: z.string().optional(),
  accountSlug: z.string(),
});

export const createApiKeyAction = enhanceAction(
  async (params, user) => {
    const client = getSupabaseServerClient();

    const { data: account, error: accountError } = await client
      .from('accounts')
      .select('id')
      .eq('slug', params.accountSlug)
      .single();

    if (accountError || !account) {
      throw new Error(`Account not found: ${params.accountSlug}`);
    }
    
    // 注入数据库
    const { error: insertError } = await client.from('openai_api_configs').insert({
      display_name: params.name,
      api_key: params.apiKey, // 使用用户提供的 Key
      created_by: user.id,
      account_id: account.id,
      custom_api_url: params.customApiUrl,
      priority: params.priority,
      notes: params.notes,
      allowed_models: params.allowedModels,
    });

    if (insertError) {
      if (insertError.code === '23505') { // unique_violation 可能是 api_key 重复
        throw new Error('This API key already exists in the system.');
      }
      
      throw insertError;
    }

    revalidatePath(`/home/${params.accountSlug}/settings/api-keys`);

    return {
      success: true,
      message: 'API Key created successfully!',
    };
  },
  {
    schema: CreateApiKeySchema,
    auth: true,
  },
);