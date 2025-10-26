// // apps/web/lib/services/openai-api-config.ts

// import { supabase } from '@/lib/supabase';
// import { Database } from '@/lib/server/database.types';
// import { getCurrentUser } from '@/lib/auth';

// // 类型定义：直接复用数据库表的Row/Insert/Update类型，保持类型安全
// export type OpenaiApiConfig = Database['public']['Tables']['openai_api_configs']['Row'];
// export type OpenaiApiConfigInsert = Database['public']['Tables']['openai_api_configs']['Insert'];
// export type OpenaiApiConfigUpdate = Database['public']['Tables']['openai_api_configs']['Update'];

// /**
//  * 权限校验：检查当前用户是否有权限操作指定账号的配置
//  * （客户端校验，与服务端RLS策略双重保障）
//  */
// async function checkAccountPermission(accountId: string): Promise<boolean> {
//   const user = await getCurrentUser();
//   if (!user) return false;

//   // 1. 检查是否为账号的主所有者（关联accounts表的primary_owner_user_id）
//   const { data: account, error: accountError } = await supabase
//     .from('accounts')
//     .select('primary_owner_user_id, is_personal_account')
//     .eq('id', accountId)
//     .single();

//   if (accountError) return false;

//   // 个人账号：必须是主所有者
//   if (account.is_personal_account) {
//     return account.primary_owner_user_id === user.id;
//   }

//   // 团队账号：检查是否有成员权限（复用has_role_on_account函数）
//   const { data: hasRole } = await supabase.rpc('has_role_on_account', {
//     account_id: accountId,
//     user_id: user.id,
//   });

//   return hasRole as boolean;
// }

// /**
//  * 创建OpenAI API配置
//  * @param config 包含account_id、display_name等字段的配置数据（不含id和时间戳）
//  */
// export async function createOpenaiApiConfig(
//   config: OpenaiApiConfigInsert
// ): Promise<OpenaiApiConfig> {
//   // 1. 权限校验：确保用户有权操作目标账号
//   const hasPermission = await checkAccountPermission(config.account_id);
//   if (!hasPermission) {
//     throw new Error('无权限创建配置：您不是该账号的所有者或成员');
//   }

//   // 2. 额外校验：确保API URL合法、优先级非负
//   if (!config.custom_api_url.startsWith('http')) {
//     throw new Error('API URL必须以http或https开头');
//   }
//   if (config.priority < 0) {
//     throw new Error('优先级必须为非负整数');
//   }

//   // 3. 插入数据（自动触发RLS策略二次校验）
//   const { data, error } = await supabase
//     .from('openai_api_configs')
//     .insert([{ ...config, created_by: (await getCurrentUser())?.id }]) // 关联创建者
//     .select()
//     .single();

//   if (error) throw new Error(`创建失败：${error.message}`);
//   return data;
// }

// /**
//  * 获取指定账号的所有配置（排除加密的api_key，仅客户端展示用）
//  * @param accountId 账号ID
//  */
// export async function getOpenaiApiConfigsByAccount(
//   accountId: string
// ): Promise<OpenaiApiConfig[]> {
//   // 1. 权限校验
//   const hasPermission = await checkAccountPermission(accountId);
//   if (!hasPermission) {
//     throw new Error('无权限查看配置：您不是该账号的所有者或成员');
//   }

//   // 2. 查询数据（显式排除api_key，避免客户端泄露）
//   const { data, error } = await supabase
//     .from('openai_api_configs')
//     .select(`
//       id,
//       account_id,
//       display_name,
//       custom_api_url,
//       priority,
//       notes,
//       status,
//       created_at,
//       updated_at,
//       created_by
//     `)
//     .eq('account_id', accountId)
//     .order('priority', { ascending: false }); // 按优先级降序

//   if (error) throw new Error(`查询失败：${error.message}`);
//   return data || [];
// }

// /**
//  * 获取单个配置的完整信息（含解密逻辑，仅服务端/Edge Functions调用）
//  * 注意：客户端不应直接调用此函数，避免泄露api_key
//  * @param id 配置ID
//  */
// export async function getOpenaiApiConfigById(id: string): Promise<OpenaiApiConfig | null> {
//   const { data: config, error } = await supabase
//     .from('openai_api_configs')
//     .select('*')
//     .eq('id', id)
//     .single();

//   if (error) {
//     if (error.code === 'PGRST116') return null; // 未找到
//     throw new Error(`获取配置失败：${error.message}`);
//   }

//   // 权限校验：检查配置所属账号的权限
//   const hasPermission = await checkAccountPermission(config.account_id);
//   if (!hasPermission) {
//     throw new Error('无权限访问此配置');
//   }

//   return config;
// }

// /**
//  * 更新配置（不含api_key，密钥更新建议单独处理）
//  * @param id 配置ID
//  * @param updates 要更新的字段（如display_name、priority等）
//  */
// export async function updateOpenaiApiConfig(
//   id: string,
//   updates: OpenaiApiConfigUpdate
// ): Promise<OpenaiApiConfig> {
//   // 1. 先获取原配置，验证存在性和权限
//   const originalConfig = await getOpenaiApiConfigById(id);
//   if (!originalConfig) {
//     throw new Error('配置不存在');
//   }

//   // 2. 额外校验（如优先级）
//   if (updates.priority !== undefined && updates.priority < 0) {
//     throw new Error('优先级必须为非负整数');
//   }

//   // 3. 执行更新
//   const { data, error } = await supabase
//     .from('openai_api_configs')
//     .update({ ...updates, updated_at: new Date().toISOString() })
//     .eq('id', id)
//     .select()
//     .single();

//   if (error) throw new Error(`更新失败：${error.message}`);
//   return data;
// }

// /**
//  * 删除配置
//  * @param id 配置ID
//  */
// export async function deleteOpenaiApiConfig(id: string): Promise<boolean> {
//   // 1. 验证配置存在性和权限
//   const originalConfig = await getOpenaiApiConfigById(id);
//   if (!originalConfig) {
//     throw new Error('配置不存在');
//   }

//   // 2. 执行删除
//   const { error } = await supabase
//     .from('openai_api_configs')
//     .delete()
//     .eq('id', id);

//   if (error) throw new Error(`删除失败：${error.message}`);
//   return true;
// }

// /**
//  * 切换配置状态（激活/禁用）
//  * @param id 配置ID
//  * @param status 新状态（'active' | 'inactive'）
//  */
// export async function toggleOpenaiApiConfigStatus(
//   id: string,
//   status: OpenaiApiConfig['status']
// ): Promise<OpenaiApiConfig> {
//   return updateOpenaiApiConfig(id, { status });
// }