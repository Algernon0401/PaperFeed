import { SupabaseClient } from '@supabase/supabase-js';

import { Database } from '~/lib/database.types';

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

    // 全文搜索逻辑 (在 display_name 上搜索，因为数据库 schema 中没有 'title' 列)
    if (params.query) {
      query = query.textSearch('display_name', params.query, { 
        // 可以根据需要配置 textSearch
        // config: 'english' // 示例：指定语言配置
      });
    }

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching API keys:', error); // 添加日志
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

  // 未来可能需要添加其他方法，如：
  // async deleteApiKey(apiKeyId: string) { ... }
  // async updateApiKey(...) { ... }
}