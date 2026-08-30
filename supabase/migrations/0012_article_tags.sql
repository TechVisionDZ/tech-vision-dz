-- ============================================================================
-- 0012_article_tags.sql
--
-- Junction between articles and tags. Append/remove only; no updated_at.
-- Authors manage the tags on their own drafts; admins manage all.
-- ============================================================================

create table if not exists public.article_tags (
    article_id uuid not null references public.articles (id) on delete cascade,
    tag_id     uuid not null references public.tags (id) on delete cascade,

    primary key (article_id, tag_id)
);

create index if not exists article_tags_article_id_idx on public.article_tags (article_id);
create index if not exists article_tags_tag_id_idx     on public.article_tags (tag_id);

alter table public.article_tags enable row level security;

-- Author: manage tags on their own drafts.
create policy "article_tags_insert_author" on public.article_tags
    for insert
    to authenticated
    with check (
        public.is_admin()
        or public.is_author_of(article_id)
    );

create policy "article_tags_delete_author" on public.article_tags
    for delete
    to authenticated
    using (public.is_admin() or public.is_author_of(article_id));

-- Admin full control (insert/delete above already cover admin; nothing else
-- is needed — this table has no update or select beyond it).
create policy "article_tags_select_admin" on public.article_tags
    for select
    to authenticated
    using (public.is_admin());
