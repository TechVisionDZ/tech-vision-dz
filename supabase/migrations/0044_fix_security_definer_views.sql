-- Fix Supabase Advisor: Security Definer Views
-- Make public views execute with the querying user's permissions.

CREATE OR REPLACE VIEW public.public_authors
WITH (security_invoker = true)
AS
SELECT
  a.id,
  a.slug,
  a.avatar_url,
  a.is_active,
  COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'language_code', t.language_code,
        'display_name', t.display_name,
        'bio', t.bio,
        'slug', t.slug
      )
      ORDER BY t.language_code
    ) FILTER (WHERE t.author_id IS NOT NULL),
    '[]'::jsonb
  ) AS author_translations
FROM public.authors AS a
LEFT JOIN public.author_translations AS t
  ON t.author_id = a.id
WHERE a.is_active = true
GROUP BY a.id;

CREATE OR REPLACE VIEW public.public_profile_identity
WITH (security_invoker = true)
AS
SELECT
  p.id,
  p.display_name
FROM public.profiles AS p;