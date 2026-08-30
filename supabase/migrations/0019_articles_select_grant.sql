-- Allow public clients to query articles.
-- RLS still restricts visibility to published articles only.
grant select on public.articles to anon, authenticated;
