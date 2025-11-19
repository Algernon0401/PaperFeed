
DROP FUNCTION IF EXISTS public.match_papers_weighted(VECTOR(1536), FLOAT, FLOAT, FLOAT, INT, INT);

CREATE OR REPLACE FUNCTION public.match_papers_weighted (
  query_embedding VECTOR(1536),
  title_weight FLOAT,
  abstract_weight FLOAT,
  metadata_weight FLOAT,
  match_threshold FLOAT,        -- NEW: similarity threshold (e.g. 0.1)
  page_limit INT,
  page_offset INT
)
RETURNS TABLE (
  paper_id UUID,
  weighted_similarity FLOAT,
  total_count BIGINT
)
LANGUAGE sql STABLE AS $$
  WITH ranked_papers AS (
    SELECT
      pv.paper_id,
      ( (1 - (pv.title_embedding <=> query_embedding)) * title_weight ) +
      ( (1 - (pv.abstract_embedding <=> query_embedding)) * abstract_weight ) +
      ( (1 - (pv.metadata_embedding <=> query_embedding)) * metadata_weight )
      AS weighted_similarity
    FROM
      public.paper_vectors AS pv
    WHERE 
      pv.title_embedding IS NOT NULL
      AND pv.abstract_embedding IS NOT NULL
      AND pv.metadata_embedding IS NOT NULL
  ),
  filtered_papers AS (
    SELECT 
      *,
      COUNT(*) OVER() as total_count
    FROM 
      ranked_papers
    WHERE 
      weighted_similarity > match_threshold
  )
  SELECT
    fp.paper_id,
    fp.weighted_similarity,
    fp.total_count
  FROM
    filtered_papers AS fp
  ORDER BY
    fp.weighted_similarity DESC
  LIMIT
    page_limit
  OFFSET
    page_offset;
$$;

GRANT EXECUTE 
ON FUNCTION public.match_papers_weighted(VECTOR(1536), FLOAT, FLOAT, FLOAT, FLOAT, INT, INT)
TO authenticated;