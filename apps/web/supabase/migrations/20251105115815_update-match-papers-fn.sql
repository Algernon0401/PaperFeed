-- 删除旧函数
DROP FUNCTION IF EXISTS public.match_papers_weighted(VECTOR(1536), FLOAT, FLOAT, FLOAT, INT);

-- 新函数
CREATE FUNCTION match_papers_weighted (
  query_embedding VECTOR(1536), -- topic 向量
  title_weight FLOAT,           -- 标题权重
  abstract_weight FLOAT,        -- 摘要权重
  metadata_weight FLOAT,        -- 元数据权重
  page_limit INT,               -- 每页数量
  page_offset INT               -- 偏移量
)
RETURNS TABLE (
  paper_id UUID,
  weighted_similarity FLOAT,
  total_count BIGINT            -- 返回总行数
)
LANGUAGE sql STABLE AS $$
  WITH ranked_papers AS (
    SELECT
      pv.paper_id,
      ( (1 - (pv.title_embedding <=> query_embedding)) * title_weight ) +
      ( (1 - (pv.abstract_embedding <=> query_embedding)) * abstract_weight ) +
      ( (1 - (pv.metadata_embedding <=> query_embedding)) * metadata_weight )
      AS weighted_similarity,
      COUNT(*) OVER() AS total_count
    FROM
      public.paper_vectors AS pv
    WHERE 
      pv.title_embedding IS NOT NULL
      AND pv.abstract_embedding IS NOT NULL
      AND pv.metadata_embedding IS NOT NULL
  )
  SELECT
    rp.paper_id,
    rp.weighted_similarity,
    rp.total_count
  FROM
    ranked_papers AS rp
  ORDER BY
    rp.weighted_similarity DESC
  LIMIT
    page_limit
  OFFSET
    page_offset;
$$;