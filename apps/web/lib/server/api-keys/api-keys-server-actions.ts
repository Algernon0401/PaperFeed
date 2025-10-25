'use server';

import { z } from 'zod';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { enhanceAction } from '@kit/next/actions';
import { encrypt } from './encryption';

const CreateApiKeySchema = z.object({
  name: z.string().min(1, 'Key name is required'),
  priority: z.number().int().min(0),
  customApiUrl: z.string().url(),
  apiKey: z.string().min(1),
  allowedModels: z.array(z.string()),
  notes: z.string().optional(),
  accountId: z.string().uuid(),
});

export const createApiKeyAction = enhanceAction(
  async (params, user) => {
    const client = getSupabaseServerClient();
    const encryptionKey = process.env.ENCRYPTION_KEY;

    if (!encryptionKey) {
        throw new Error('ENCRYPTION_KEY is not set in environment variables.');
    }
//回头给OPENAI传key调用decrypt函数
    const encryptedApiKey = encrypt(params.apiKey, encryptionKey);
    // 在 insert 语句中直接使用传入的 accountId
    const { error: insertError } = await client.from('openai_api_configs').insert({
      display_name: params.name,
      api_key:encryptedApiKey,
      created_by: user.id,
      account_id: params.accountId,
      custom_api_url: params.customApiUrl,
      priority: params.priority,
      notes: params.notes,
      allowed_models: params.allowedModels, // 确保数据库中有此列
    });

    if (insertError) {
      if (insertError.code === '23505') {
        throw new Error('This API key already exists in the system.');
      }

      console.error('Error inserting API key:', insertError); // 添加日志记录
      throw new Error(`Failed to create API key: ${insertError.message}`);
    }

    return {
      success: true,
      message: 'API Key created successfully!',
    };
  },
  // enhanceAction 的配置
  {
    schema: CreateApiKeySchema, // 使用更新后的 Schema 进行验证
    auth: true, // 要求用户必须登录
  },
);