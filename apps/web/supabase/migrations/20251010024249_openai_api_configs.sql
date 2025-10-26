-- API part
-- 1. 先创建API状态枚举类型
CREATE TYPE public.api_status AS ENUM ('active', 'inactive');

-- 2. 创建API配置表
CREATE TABLE public.openai_api_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE, -- 关联账号，账号删除时级联删除配置
  display_name TEXT NOT NULL,
  custom_api_url TEXT NOT NULL CHECK (custom_api_url ~ '^https?://'), -- 简单校验URL格式
  api_key TEXT NOT NULL, -- 存储加密后的key（需在应用层或触发器中加密）
  priority INTEGER NOT NULL DEFAULT 0 CHECK (priority >= 0),
  notes TEXT,
  status public.api_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES auth.users(id), -- 记录创建者
  UNIQUE(account_id, display_name) -- 确保账号内显示名称唯一
);

-- 3. 添加索引（优化查询性能）
CREATE INDEX idx_openai_api_configs_account_id ON public.openai_api_configs(account_id);

-- 4. 创建触发器（自动更新updated_at）
CREATE TRIGGER set_openai_api_configs_updated_at
BEFORE UPDATE ON public.openai_api_configs
FOR EACH ROW EXECUTE FUNCTION public.trigger_set_timestamps();


-- 启用行级安全
-- 1. 读取权限：个人账号所有者或团队成员可读取
CREATE POLICY select_openai_api_configs ON public.openai_api_configs
  FOR SELECT
  TO authenticated
  USING (
    -- 个人账号：当前用户是账号的主所有者
    (SELECT a.is_personal_account FROM public.accounts a WHERE a.id = account_id) = true
    AND (SELECT a.primary_owner_user_id FROM public.accounts a WHERE a.id = account_id) = auth.uid()
    OR
    -- 团队账号：当前用户是团队成员（无论角色，均允许读取）
    (SELECT a.is_personal_account FROM public.accounts a WHERE a.id = account_id) = false
    AND public.has_role_on_account(account_id, NULL) -- 复用现有函数检查是否为团队成员
  );

-- 2. 创建权限：个人账号所有者或团队owner可创建
CREATE POLICY insert_openai_api_configs ON public.openai_api_configs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- 个人账号：当前用户是账号的主所有者
    (SELECT a.is_personal_account FROM public.accounts a WHERE a.id = account_id) = true
    AND (SELECT a.primary_owner_user_id FROM public.accounts a WHERE a.id = account_id) = auth.uid()
    OR
    -- 团队账号：当前用户是团队owner角色
    (SELECT a.is_personal_account FROM public.accounts a WHERE a.id = account_id) = false
    AND public.has_role_on_account(account_id, 'owner') -- 检查是否为owner
  );

-- 3. 更新权限
CREATE POLICY update_openai_api_configs ON public.openai_api_configs
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT a.is_personal_account FROM public.accounts a WHERE a.id = account_id) = true
    AND (SELECT a.primary_owner_user_id FROM public.accounts a WHERE a.id = account_id) = auth.uid()
    OR
    (SELECT a.is_personal_account FROM public.accounts a WHERE a.id = account_id) = false
    AND public.has_role_on_account(account_id, 'owner')
  );

-- 4. 删除权限
CREATE POLICY delete_openai_api_configs ON public.openai_api_configs
  FOR DELETE
  TO authenticated
  USING (
    (SELECT a.is_personal_account FROM public.accounts a WHERE a.id = account_id) = true
    AND (SELECT a.primary_owner_user_id FROM public.accounts a WHERE a.id = account_id) = auth.uid()
    OR
    (SELECT a.is_personal_account FROM public.accounts a WHERE a.id = account_id) = false
    AND public.has_role_on_account(account_id, 'owner')
  );