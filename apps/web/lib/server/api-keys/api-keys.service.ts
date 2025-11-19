import 'server-only';
import { getSupabaseServerClient } from '@kit/supabase/server-client';
import OpenAI from 'openai';
import { SupabaseClient } from '@supabase/supabase-js';

import { Database } from '~/lib/database.types';
import { decrypt } from '~/lib/server/api-keys/encryption';

// 工厂函数保持不变
export function createApiKeysService(client: SupabaseClient<Database>) {
  return new ApiKeysService(client);
}

class ApiKeysService {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async getApiKeys(params: {
    accountId: string;
    accountSlug?:string;
    page: number;
    limit?: number;
    query?: string;
  }) {
    const limit = params.limit ?? 10;
    const startOffset = (Math.max(params.page, 1) - 1) * limit;
    const endOffset = startOffset + limit - 1; 

    let targetAccountId = params.accountId;
    if (params.accountSlug?.trim()) {
    const slug = params.accountSlug.trim();
    const { data: acc, error: accErr } = await this.client
      .from('accounts')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (accErr) throw accErr;
    if (!acc) {
        targetAccountId = params.accountId;
    }else{
        targetAccountId = acc.id;
    }}

    let query = this.client
      .from('openai_api_configs')
      .select('*', { count: 'exact' }) 
      .eq('account_id', targetAccountId) 
      .order('created_at', { ascending: false })
      .range(startOffset, endOffset);
    
    // 全文搜索 (数据库没有 title 列，在 display_name 上搜)
    if (params.query) {
      query = query.textSearch('display_name', params.query, { 
        // 按需配置 textSearch
        // config: 'english'
      });
    }

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching API keys:', error);
      throw error;
    }

    // 返回结果结构保持不变
    return {
      data: data ?? [],
      count: count ?? 0,
      pageSize: limit,
      page: params.page,
      pageCount: Math.ceil((count ?? 0) / limit),
    };
  }
  // 其他方法？
  // async deleteApiKey(apiKeyId: string) { ... }
  // async updateApiKey(...) { ... }
}

/**
 * @name getApiClientForAccount
 * @description 根据 accountId 获取优先级最高（数字最小）的活动 API 密钥，
 * 并返回一个已初始化的 OpenAI 客户端。
 * 是 Embedding 的核心辅助函数。
 */
export async function getApiClientForAccount(accountId: string) {
  const client = getSupabaseServerClient<Database>();
  
  // 获取 Key
  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (!encryptionKey) {
      throw new Error('ENCRYPTION_KEY is not set in environment variables.');
  }

  // 选 Key
  const { data: keyConfig, error } = await client
    .from('openai_api_configs')
    .select('api_key, custom_api_url')
    .eq('account_id', accountId)
    .eq('status', 'active')
    .order('priority', { ascending: true })
    .order('created_at', { ascending: true })
    .limit(1)
    .single();

  if (error || !keyConfig || !keyConfig.api_key) {
    console.error(`[API Key Service] 账户 ${accountId} 没有找到有效的 API 密钥:`, error);
    throw new Error('No active API key found for your account. Please add or activate a key in settings.');
  }

  // 解密 Key
  let decryptedApiKey: string;
  try {
    decryptedApiKey = decrypt(keyConfig.api_key, encryptionKey);
  } catch (e) {
    console.error(`[API Key Service] 账户 ${accountId} 的 API 密钥解密失败:`, e);
    throw new Error('Failed to decrypt API key. The key may be corrupted or the ENCRYPTION_KEY has changed.');
  }

  // 处理 baseURL
  const baseUrlForLibrary = (keyConfig.custom_api_url ?? 'https://api.openai.com').replace(/\/$/, '');
  
  // 返回 OpenAI 客户端
  return new OpenAI({
    apiKey: decryptedApiKey,
    baseURL: baseUrlForLibrary || undefined,
  });
}