-- 1. 创建用于存向量的表
-- embedding 模型是 text-embedding-3-small (维度 1536)
CREATE TABLE public.paper_vectors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 关联到 `papers` 表
  paper_id UUID NOT NULL REFERENCES public.papers(id) ON DELETE CASCADE,
  
  -- 存3个独立的向量
  title_embedding VECTOR(1536),
  abstract_embedding VECTOR(1536),
  metadata_embedding VECTOR(1536),
  
  -- 记录是哪个账户的 Key 生成的
  generated_by_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,

  generated_at TIMESTAMPTZ DEFAULT NOW(),

  -- 确保一篇论文只有一组向量，防止重复生成
  CONSTRAINT paper_vectors_paper_id_uniq UNIQUE (paper_id)
);

-- 2. 为向量列创建索引以加速查询 (HNSW 索引)
CREATE INDEX ON public.paper_vectors USING hnsw (title_embedding vector_cosine_ops);
CREATE INDEX ON public.paper_vectors USING hnsw (abstract_embedding vector_cosine_ops);
CREATE INDEX ON public.paper_vectors USING hnsw (metadata_embedding vector_cosine_ops);


-- 3. 创建用于存储用户 Topic 向量的表
CREATE TABLE public.user_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  topic_text TEXT NOT NULL,
  
  -- 存储 Topic 自身的向量
  topic_embedding VECTOR(1536),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- 确保每个账户的 Topic 是唯一的
  CONSTRAINT user_topics_account_topic_uniq UNIQUE (account_id, topic_text)
);

-- 4. 为 Topic 向量创建索引
CREATE INDEX ON public.user_topics USING hnsw (topic_embedding vector_cosine_ops);


-- 5. 创建 SQL 函数，用于执行加权求和排序
CREATE FUNCTION match_papers_weighted (
  query_embedding VECTOR(1536), -- 用户的 topic 向量
  title_weight FLOAT,           -- 标题权重
  abstract_weight FLOAT,        -- 摘要权重
  metadata_weight FLOAT,        -- 元数据权重
  match_count INT               -- 返回的论文数量
)
RETURNS TABLE (
  paper_id UUID,
  weighted_similarity FLOAT
)
LANGUAGE sql STABLE AS $$
  SELECT
    pv.paper_id,
    
    -- 计算加权相似度分数 (1 - 余弦距离 = 余弦相似度)
    ( (1 - (pv.title_embedding <=> query_embedding)) * title_weight ) +
    ( (1 - (pv.abstract_embedding <=> query_embedding)) * abstract_weight ) +
    ( (1 - (pv.metadata_embedding <=> query_embedding)) * metadata_weight )
    AS weighted_similarity
  FROM
    public.paper_vectors AS pv
  
  -- 过滤掉没有向量的论文
  WHERE 
    pv.title_embedding IS NOT NULL
    AND pv.abstract_embedding IS NOT NULL
    AND pv.metadata_embedding IS NOT NULL
    
  ORDER BY
    weighted_similarity DESC
  LIMIT
    match_count;
$$;