GRANT EXECUTE 
ON FUNCTION public.match_papers_weighted(
  query_embedding VECTOR(1536), 
  title_weight FLOAT, 
  abstract_weight FLOAT, 
  metadata_weight FLOAT, 
  page_limit INT, 
  page_offset INT
)
TO authenticated;