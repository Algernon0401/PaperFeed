'use server';

import { z } from 'zod';

import { getSupabaseServerClient } from '@kit/supabase/server-client';
import { enhanceAction } from '@kit/next/actions';
import { encrypt } from './encryption';

import OpenAI from 'openai';
import { APIConnectionError, APIError, AuthenticationError } from 'openai/error';
import { logEvent } from '~/lib/server/log/log-event';


// ===== Create Key =====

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
        await logEvent({
        level: 'error',
        module: 'api_keys',
        event_type: 'create_failed',
        message: 'ENCRYPTION_KEY missing',
        actor_user_id: user.id,
        // account_id: params.accountId ?? undefined,
        context: { name: params.name },
        });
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
      update_by: user.id,
      update_by_name: (user?.email as string) ?? 'Unknown',
    });

    if (insertError) {
        await logEvent({
          level: 'error',
          module: 'api_keys',
          event_type: 'create_failed',
          entity_table: 'openai_api_configs',
          actor_user_id: user.id,
          // account_id: params.accountId ?? undefined,
          message: insertError.message,
          context: {
            code: insertError.code,
            name: params.name,
            priority: params.priority,
            models: params.allowedModels,
          },
      });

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


// ===== Test Key =====

const TestApiKeySchema = z.object({
  apiKey: z.string().min(1, 'API Key is required'),
  customApiUrl: z.string().url('Invalid Custom API URL').optional(), // 可选，因为可能有默认值
  // accountId: z.string().uuid().optional(),
});

export const testApiKeyAction = enhanceAction(
  async (params,user) => {
    const { apiKey, customApiUrl } = params;
    // const { apiKey, customApiUrl, accountId } = params;

    const baseUrlInput = customApiUrl ?? 'https://api.openai.com';
    const baseUrlForLibrary = baseUrlInput.replace(/\/$/, ''); // 移除末尾斜杠

    const openai = new OpenAI({
      apiKey: apiKey,
      // 如果 baseUrlForLibrary 为空字符串或无效（不太可能，因为 Zod 验证了），
      // 则传递 undefined 让库使用默认值。
      baseURL: baseUrlForLibrary || undefined,
    });

    console.log(`Testing API Key against resolved base URL: ${openai.baseURL}`);

    try {
      // 调用一个简单的、只读 API 端点作为测试
      await openai.models.list();
      await logEvent({
        level: 'info',
        module: 'api_keys',
        event_type: 'test_ok',
        entity_table: 'openai_api_configs',
        actor_user_id: user.id,
        // account_id: accountId ?? undefined,
        message: `connectivity ok`,
        context: { baseUrl: openai.baseURL },
      });
      console.log('API Key test successful.');
      return { success: true, message: 'API Key is valid and connected successfully.' };
    } catch (error: unknown) {
      console.error('Error during API Key test:', error);

      // if (error instanceof AuthenticationError) {
      //   // 401 错误
      //   throw new Error(`Authentication failed: The API Key is invalid or revoked. (Status: ${error.status})`);
      // } else if (error instanceof APIConnectionError) {
      //   // 网络连接问题，DNS 问题，或者 baseURL 错误
      //   throw new Error('Connection error. Please check the Custom API URL and your network connection.');
      // } else if (error instanceof APIError) {
      //   // 其他 OpenAI 错误
      //   throw new Error(`API returned an error: ${error.message} (Status: ${error.status})`);
      // } else {
      //   // 其他非 OpenAI 错误，把 unknown 收窄成字符串消息
      //   const message =
      //     error instanceof Error
      //       ? error.message
      //       : typeof error === 'string'
      //       ? error
      //       : 'An unexpected error occurred during the test.';
      //   throw new Error(message);
      // }
      let msg = 'An unexpected error occurred during the test.';
      let type = 'test_failed';

      if (error instanceof AuthenticationError) {
        msg = `Authentication failed: invalid or revoked (status: ${error.status})`;
        type = 'test_auth_failed';
      } else if (error instanceof APIConnectionError) {
        msg = 'Connection error. Please check the Custom API URL and your network.';
        type = 'test_connect_failed';
      } else if (error instanceof APIError) {
        msg = `API error: ${error.message} (status: ${error.status})`;
        type = 'test_api_error';
      } else if (error instanceof Error) {
        msg = error.message;
      }

      await logEvent({
        level: 'error',
        module: 'api_keys',
        event_type: type,
        entity_table: 'openai_api_configs',
        entity_id: '',
        actor_user_id: user.id,
        // account_id: accountId ?? undefined,
        message: msg,
        context: {
          baseUrl: openai.baseURL,
        },
      });
      throw new Error(msg);

    }

},
  {
    schema: TestApiKeySchema,
    auth: true, // 需要用户登录才能测试
  }
);