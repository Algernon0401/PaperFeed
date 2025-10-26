-- 1. 为 openai_api_configs 表添加 allowed_models 列
-- 类型为 TEXT[] (文本数组)，允许存储一个或多个模型名称
-- 设置默认值为空数组 '{}'，以避免 NULL 值问题
ALTER TABLE public.openai_api_configs
ADD COLUMN allowed_models TEXT[] DEFAULT '{}';

-- 2. 为 openai_api_configs 表添加 allowed_users 列
-- 类型为 UUID[] (UUID数组)，允许存储一个或多个用户ID
-- 设置默认值为空数组 '{}'
ALTER TABLE public.openai_api_configs
ADD COLUMN allowed_users UUID[] DEFAULT '{}';

-- 3. 为新列添加注释，以方便日后维护
COMMENT ON COLUMN public.openai_api_configs.allowed_models IS 'List of model names allowed to be used with this API key.';
COMMENT ON COLUMN public.openai_api_configs.allowed_users IS 'List of user UUIDs allowed to use this API key.';