-- ============================================================================
-- 0056_multilingual_source_and_translation_status.sql — ROLLBACK
--
-- Reverses every change made by 0056 and 0057 to restore the schema to its
-- pre-migration state. Apply ONLY if a forward migration must be undone.
-- NOT applied automatically; kept as documentation and emergency tooling.
-- ============================================================================

-- 0057 rollback: drop the queue infrastructure (safe to drop with CASCADE
-- because no other objects depend on them).
drop trigger if exists trg_article_translations_outdated on public.article_translations;
drop trigger if exists trg_articles_queue_translations on public.articles;
drop trigger if exists trg_translation_jobs_updated_at on public.translation_jobs;
drop table if exists public.translation_jobs cascade;
drop function if exists public.mark_translations_outdated();
drop function if exists public.queue_translations_on_publish();

-- 0056 rollback: restore the original 'ar'-hardcoded trigger functions.
create or replace function public.enforce_article_publish_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if tg_op = 'INSERT' and new.status = 'published' then
        raise exception 'An article cannot be created in the published state; publish it after adding translations.';
    end if;

    if new.status = 'published'
       and not exists (
           select 1
           from public.article_translations t
           where t.article_id = new.id
             and t.language_code = 'ar'
       ) then
        raise exception 'Cannot publish an article without an Arabic (ar) translation.';
    end if;

    if new.status = 'published' and new.published_at is null then
        new.published_at := now();
    end if;

    return new;
end;
$$;

create or replace function public.protect_article_ar_translation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if old.language_code = 'ar'
       and exists (
           select 1
           from public.articles a
           where a.id = old.article_id
             and a.status = 'published'
       ) then
        raise exception 'Cannot delete the Arabic (ar) translation of a published article.';
    end if;
    return old;
end;
$$;

create or replace function public.enforce_author_ar_translation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if new.is_active = true
       and not exists (
           select 1
           from public.author_translations t
           where t.author_id = new.id
             and t.language_code = 'ar'
       ) then
        raise exception 'An active author must have an Arabic (ar) translation in author_translations.';
    end if;
    return new;
end;
$$;

create or replace function public.protect_author_ar_translation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if old.language_code = 'ar'
       and exists (
           select 1
           from public.authors a
           where a.id = old.author_id
             and a.is_active = true
       ) then
        raise exception 'Cannot delete the Arabic translation of an active author.';
    end if;
    return old;
end;
$$;

-- Restore the original 0037 RPC (no status filter, default 'ar').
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

grant execute on function public.get_published_article_by_slug(text, text) to anon, authenticated;

-- Remove the status index added by 0056.
drop index if exists public.article_translations_article_status_idx;

-- Remove the status CHECK constraint and the nine new columns.
alter table public.article_translations drop constraint if exists article_translations_status_check;

-- Restore the pre-0056 public select policy (no translation-status filter)
-- BEFORE dropping the status column so the column drop has no policy dependency.
drop policy if exists "article_translations_select_public" on public.article_translations;
create policy "article_translations_select_public" on public.article_translations
    for select
    to anon, authenticated
    using (
        exists (
            select 1
            from public.articles a
            where a.id = article_id
              and a.status = 'published'
        )
    );

alter table public.article_translations
    drop column if exists status,
    drop column if exists provider,
    drop column if exists model,
    drop column if exists source_content_hash,
    drop column if exists is_machine_generated,
    drop column if exists error_message,
    drop column if exists translated_at,
    drop column if exists last_attempt_at,
    drop column if exists attempts_count;

-- Move taxonomy + article rows back to 'ar'.
update public.article_translations set language_code = 'ar' where language_code = 'arq';
update public.author_translations  set language_code = 'ar' where language_code = 'arq';
update public.category_translations set language_code = 'ar' where language_code = 'arq';
update public.tag_translations     set language_code = 'ar' where language_code = 'arq';

-- Restore site_settings default.
update public.site_settings set default_language = 'ar' where default_language = 'arq';

-- Remove the Darija language row (safe: no other table references it directly
-- after the re-badging back to 'ar').
delete from public.languages where code = 'arq';

-- Restore Arabic as primary.
update public.languages set is_primary = true where code = 'ar';