-- 0047: allow service_role to read public article lookup relations
grant select on table
  public.authors,
  public.author_translations,
  public.categories,
  public.category_translations,
  public.article_tags,
  public.tags,
  public.tag_translations
to service_role;
