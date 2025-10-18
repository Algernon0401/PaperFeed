import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '~/lib/database.types';

export function createApiKeysService(client: SupabaseClient<Database>) {
  return new ApiKeysService(client);
}


// ########################################################
class ApiKeysService {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async getApiKeys(params: {
    accountSlug: string;
    // accountId: string;
    page: number;
    limit?: number;
    query?: string;
  }) {
    const limit = params.limit ?? 10;
    const startOffset = (params.page - 1) * limit;
    const endOffset = startOffset + limit;
    let query = this.client
      .from('openai_api_configs')
      .select('*, account_id !inner (slug)', {
        count: 'exact',
      })
      .eq('account_id.slug', params.accountSlug)
      .order('created_at', { ascending: false })
      .range(startOffset, endOffset);

    if (params.query) {
      query = query.ilike('display_name', `%${params.query}%`);
    }

    const { data, error, count } = await query;

    if (error) {
      throw error;
    }

    return {
      data: data ?? [],
      count: count ?? 0,
      pageSize: limit,
      page: params.page,
      pageCount: Math.ceil((count ?? 0) / limit),
    };
  }
}

// ########################################################
// class ApiKeysService {
//   constructor(private readonly client: SupabaseClient<Database>) {}

//   async getApiKeys(params: { accountSlug: string; page: number; limit?: number; query?: string }) {
//     const limit = params.limit ?? 10;
//     const start = (params.page - 1) * limit;
//     const end = start + limit - 1;

//     // --- 冒烟测试：不按账号过滤，直接查整张表 ---
//     let query = this.client
//       .from('openai_api_configs')
//       .select('*', { count: 'exact' })
//       .order('updated_at', { ascending: false })
//       .range(start, end);

//     if (params.query && params.query.trim()) {
//       const q = `%${params.query.trim()}%`;
//       query = query.or(
//         [`display_name.ilike.${q}`, `custom_api_url.ilike.${q}`, `notes.ilike.${q}`].join(',')
//       );
//     }

//     const { data, error, count } = await query;
//     if (error) throw error;

//     return {
//       data: data ?? [],
//       count: count ?? 0,
//       pageSize: limit,
//       page: params.page,
//       pageCount: Math.ceil((count ?? 0) / limit),
//     };
//   }
// }
