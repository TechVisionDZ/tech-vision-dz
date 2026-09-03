-- Facebook archive importer: required service_role table privileges
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.articles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.article_translations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.media TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.article_media TO service_role;
