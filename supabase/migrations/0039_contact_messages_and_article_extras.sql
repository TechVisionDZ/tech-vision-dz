-- ============================================================================
-- 0039_contact_messages_and_article_extras.sql
--
-- Two additive feature groups:
--
--   A. Contact messages (Feature "Contact Us").
--      A public form posts into contact_messages. Visitor data is PRIVATE, so
--      the table deliberately exposes NO public read path: anonymous visitors
--      may INSERT a message (limited to name/email/subject/message columns
--      only), while every other operation is restricted to admins via
--      public.is_admin(). This mirrors the privacy model of newsletter
--      subscribers (0035).
--
--   B. Article media extras (Features "video in articles" and
--      "software/app support").
--      articles gains four optional columns:
--        * video_url          — external video (e.g. YouTube / direct mp4).
--        * software_name      — app/software name for the download block.
--        * software_version   — optional version label.
--        * download_url       — optional external download link.
--      Uploaded video/download files do NOT need a schema change: the media
--      registry (0013) already supports 'video' and 'file' types, and
--      article_media already accepts the 'video' and 'download' roles — the
--      article_media_role_check constraint lists them. The article editor
--      attaches such media rows exactly like covers.
--
--      get_published_article_by_slug (0037) is re-created (same name) to also
--      include the video/software/download data in the composed JSON doc.
--      `create or replace` preserves existing grants; the execute grant is
--      re-stated for clarity anyway. Nothing is broadened: anon callers still
--      only ever see data the public RLS policies allow.
--
-- ADDITIVE + NON-DESTRUCTIVE: one new table, four new columns, and a
-- function re-creation. No existing table/policy/privilege is removed or
-- broadened.
-- ============================================================================

-- ============================================================================
-- A. contact_messages
-- ============================================================================
create table if not exists public.contact_messages (
    id         uuid primary key default gen_random_uuid(),
    name       text not null,
    email      text not null,
    subject    text not null,
    message    text not null,
    status     text not null default 'new',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint contact_messages_status_check    check (status in ('new', 'read', 'archived')),
    constraint contact_messages_name_check      check (char_length(name) between 1 and 120),
    constraint contact_messages_email_check     check (char_length(email) between 3 and 254),
    constraint contact_messages_subject_check   check (char_length(subject) between 1 and 200),
    constraint contact_messages_message_check   check (char_length(message) between 1 and 4000)
);

comment on column public.contact_messages.status is
    'Workflow state for the admin inbox: new | read | archived.';

create index if not exists contact_messages_status_idx
    on public.contact_messages (status);

create index if not exists contact_messages_created_at_idx
    on public.contact_messages (created_at desc);

create trigger trg_contact_messages_updated_at
    before update on public.contact_messages
    for each row execute function public.set_updated_at();

alter table public.contact_messages enable row level security;

-- Public: a visitor may submit their own message (column insert only).
create policy "contact_messages_insert_public" on public.contact_messages
    for insert
    to anon, authenticated
    with check (true);

-- Admin: view / manage the inbox.
create policy "contact_messages_select_admin" on public.contact_messages
    for select
    to authenticated
    using (public.is_admin());

create policy "contact_messages_update_admin" on public.contact_messages
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "contact_messages_delete_admin" on public.contact_messages
    for delete
    to authenticated
    using (public.is_admin());

-- Least-privilege table grants. Public may INSERT the visitor columns only;
-- admin gets full CRUD via the is_admin() policies above. Anon is never
-- granted SELECT/UPDATE/DELETE, so message contents can never leak.
grant insert (name, email, subject, message) on public.contact_messages to anon, authenticated;
grant select on public.contact_messages to authenticated;
grant update (status) on public.contact_messages to authenticated;
grant delete on public.contact_messages to authenticated;

-- ============================================================================
-- B. articles extras
-- ============================================================================
alter table public.articles
    add column if not exists video_url         text,
    add column if not exists software_name     text,
    add column if not exists software_version  text,
    add column if not exists download_url      text;

comment on column public.articles.video_url is
    'Optional external video URL (e.g. a YouTube watch link or a direct .mp4). '
    'When present it renders as the article''s video; otherwise a video attached '
    'through article_media with role ''video'' is used.';
comment on column public.articles.software_name is
    'Software/app name for the optional download block rendered on the article. '
    'A non-empty value activates the block.';
comment on column public.articles.software_version is
    'Optional version label shown inside the download block.';
comment on column public.articles.download_url is
    'Optional external download link for the block; an uploaded download file '
    'attached via article_media role ''download'' takes precedence when both exist.';

-- ============================================================================
-- get_published_article_by_slug: include video / software / download
-- ============================================================================
create or replace function public.get_published_article_by_slug(
    p_slug text,
    p_lang text default 'ar'
)
returns jsonb
language sql
stable
set search_path = ''
as $$
    select jsonb_build_object(
        'id', a.id,
        'status', a.status,
        'featured', a.featured,
        'published_at', a.published_at,
        'reading_time_minutes', a.reading_time_minutes,
        'views_count', a.views_count,
        'author_id', a.author_id,
        'category_id', a.category_id,
        'translation', jsonb_build_object(
            'language_code', at_.language_code,
            'title', at_.title,
            'slug', at_.slug,
            'excerpt', at_.excerpt,
            'body', at_.body,
            'seo_title', at_.seo_title,
            'meta_description', at_.meta_description,
            'keywords', at_.keywords
        ),
        'author', case when au.id is not null then jsonb_build_object(
            'id', au.id,
            'slug', au.slug,
            'avatar_url', au.avatar_url,
            'name', autr.display_name,
            'bio', autr.bio
        ) else null end,
        'category', case when ca.id is not null then jsonb_build_object(
            'id', ca.id,
            'slug', catr.slug,
            'name', catr.name,
            'description', catr.description
        ) else null end,
        'tags', coalesce((
            select jsonb_agg(jsonb_build_object(
                'id', t.id,
                'slug', ttr.slug,
                'label', ttr.label
            ) order by t.sort_order)
            from public.article_tags atg
            join public.tags t on t.id = atg.tag_id
            join public.tag_translations ttr
              on ttr.tag_id = t.id and ttr.language_code = p_lang
            where atg.article_id = a.id
        ), '[]'::jsonb),
        'cover', (
            select jsonb_build_object(
                'storage_path', m.storage_path,
                'bucket', m.bucket,
                'alt', m.alt_text
            )
            from public.article_media am
            join public.media m on m.id = am.media_id
            where am.article_id = a.id and am.role = 'cover'
            order by am.sort_order, am.created_at
            limit 1
        ),
        'video', case
            when a.video_url is not null and btrim(a.video_url) <> '' then jsonb_build_object(
                'kind', 'embed',
                'url', a.video_url
            )
            else (
                select jsonb_build_object(
                    'kind', 'upload',
                    'storage_path', m.storage_path,
                    'bucket', m.bucket
                )
                from public.article_media am
                join public.media m on m.id = am.media_id
                where am.article_id = a.id and am.role = 'video'
                order by am.sort_order, am.created_at
                limit 1
            )
        end,
        'software', case
            when a.software_name is not null and btrim(a.software_name) <> '' then jsonb_build_object(
                'name', a.software_name,
                'version', a.software_version,
                'download_url', a.download_url
            )
            else null
        end,
        'download', (
            select jsonb_build_object(
                'storage_path', m.storage_path,
                'bucket', m.bucket,
                'original_name', m.original_name
            )
            from public.article_media am
            join public.media m on m.id = am.media_id
            where am.article_id = a.id and am.role = 'download'
            order by am.sort_order, am.created_at
            limit 1
        )
    )
    from public.articles a
    join public.article_translations at_
      on at_.article_id = a.id
     and at_.language_code = p_lang
     and at_.slug = p_slug
    left join public.authors au on au.id = a.author_id
    left join public.author_translations autr
      on autr.author_id = au.id and autr.language_code = p_lang
    left join public.categories ca on ca.id = a.category_id
    left join public.category_translations catr
      on catr.category_id = ca.id and catr.language_code = p_lang
    where a.status = 'published'
    limit 1
$$;

-- Keep the anonymous/authenticated execute grant (best-effort re-statement;
-- existing grants are preserved by `create or replace` anyway).
grant execute on function public.get_published_article_by_slug(text, text) to anon, authenticated;