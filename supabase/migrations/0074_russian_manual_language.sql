-- ============================================================================
-- 0074_russian_manual_language.sql
--
-- Registers Russian ('ru') as an ACTIVE, public, MANUAL-ONLY translation
-- language. Russian articles are authored by administrators through the
-- existing admin article editor; no machine-translation job is ever enqueued
-- for Russian.
--
-- WHAT THIS DOES
--   1. Adds `languages.is_auto_translate` (default true). Existing languages
--      (ar, en, fr, ...) keep their current behaviour unchanged because every
--      existing row receives the default `true`.
--   2. Inserts/updates the 'ru' language row with is_active = true and
--      is_auto_translate = false. It remains selectable in the admin editor
--      and publicly readable like any other active language.
--   3. Replaces the two translation queue triggers so they only consider
--      languages with is_auto_translate = true. Russian is therefore excluded
--      from both:
--        - the publish/republish queue trigger;
--        - the source-change trigger that marks translations outdated and
--          re-queues missing jobs.
--      Automatic translation for ar/en/fr (and any future language left at the
--      default) is unchanged.
--
-- WHAT THIS DOES NOT DO
--   - No backfill: existing articles do NOT get Russian translation jobs.
--   - No deletion or modification of existing translation_jobs rows.
--   - No automatic taxonomy translation.
--   - No OpenAI/API dependency.
--   - No change to the public article RPCs or API contracts.
--
-- Both trigger functions are recreated as SECURITY DEFINER with a pinned empty
-- search_path, matching migrations 0057/0058/0061. CREATE OR REPLACE preserves
-- the existing ownership and ACL (PUBLIC execute already revoked in 0061).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Manual-only marker on the language registry.
--    Default true keeps every pre-existing language on the automatic path.
-- ----------------------------------------------------------------------------
alter table public.languages
    add column if not exists is_auto_translate boolean not null default true;

comment on column public.languages.is_auto_translate is
    'When true, publishing/editing a source article may enqueue automatic AI '
    'translation jobs for this language. When false, the language is active '
    'and publicly available but translated manually (Russian).';

-- ----------------------------------------------------------------------------
-- 2. Register Russian: active, non-primary, LTR, manual-only.
--    Idempotent. Only the 'ru' row is written.
-- ----------------------------------------------------------------------------
insert into public.languages (
    code,
    name,
    native_name,
    is_rtl,
    is_primary,
    is_active,
    sort_order,
    is_auto_translate
)
values (
    'ru',
    'Russian',
    'Русский',
    false,
    false,
    true,
    40,
    false
)
on conflict (code) do update
   set name              = excluded.name,
       native_name       = excluded.native_name,
       is_rtl            = excluded.is_rtl,
       is_primary        = excluded.is_primary,
       is_active         = excluded.is_active,
       sort_order        = excluded.sort_order,
       is_auto_translate = excluded.is_auto_translate;

-- ----------------------------------------------------------------------------
-- 3. Publish queue trigger: enqueue only automatic languages.
--    Identical to 0057 except for the `l.is_auto_translate = true` predicate.
-- ----------------------------------------------------------------------------
create or replace function public.queue_translations_on_publish()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_primary text;
begin
    select code into v_primary
      from public.languages
     where is_primary;

    if v_primary is null then
        return new;
    end if;

    insert into public.translation_jobs (article_id, language_code, status)
    select new.id, l.code, 'pending'
      from public.languages l
     where l.is_active = true
       and l.is_auto_translate = true
       and l.code <> v_primary
    on conflict (article_id, language_code) do update
       set status       = case
                             when translation_jobs.status in ('failed', 'outdated') then 'pending'
                             else translation_jobs.status
                           end,
           error_message = case
                             when translation_jobs.status in ('failed', 'outdated') then null
                             else translation_jobs.error_message
                           end,
           updated_at   = now()
     where translation_jobs.status in ('failed', 'outdated')
        or translation_jobs.status = 'pending';

    return new;
end;
$$;

comment on function public.queue_translations_on_publish() is
    'Fire-and-forget: enqueue AI translation jobs after an article goes live. '
    'Only languages with is_auto_translate = true are queued. Publication is '
    'never blocked or delayed by this trigger.';

-- ----------------------------------------------------------------------------
-- 4. Source-change trigger: only automatic languages are marked outdated and
--    re-queued. Manual-only translations (Russian) are left untouched.
-- ----------------------------------------------------------------------------
create or replace function public.mark_translations_outdated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_primary text;
begin
    select code into v_primary
      from public.languages
     where is_primary;

    if v_primary is null or old.language_code <> v_primary then
        return new;
    end if;

    if (old.title, old.excerpt, old.body) is distinct from (new.title, new.excerpt, new.body) then
        -- Mark automatic non-primary translations 'outdated' if completed.
        update public.article_translations at_
           set status     = 'outdated',
               updated_at = now()
         where at_.article_id = old.article_id
           and at_.language_code <> v_primary
           and at_.status = 'completed'
           and exists (
               select 1
                 from public.languages l
                where l.code = at_.language_code
                  and l.is_auto_translate = true
           );

        -- Re-queue failed / outdated automatic jobs.
        update public.translation_jobs tj
           set status       = 'pending',
               error_message = null,
               updated_at   = now()
         where tj.article_id = old.article_id
           and tj.language_code <> v_primary
           and tj.status in ('failed', 'outdated')
           and exists (
               select 1
                 from public.languages l
                where l.code = tj.language_code
                  and l.is_auto_translate = true
           );

        -- Ensure pending jobs exist for active automatic targets without a row.
        insert into public.translation_jobs (article_id, language_code, status)
        select old.article_id, l.code, 'pending'
          from public.languages l
         where l.is_active = true
           and l.is_auto_translate = true
           and l.code <> v_primary
           and not exists (
               select 1
                 from public.translation_jobs tj
                where tj.article_id = old.article_id
                  and tj.language_code = l.code
           )
        on conflict (article_id, language_code) do nothing;
    end if;

    return new;
end;
$$;

comment on function public.mark_translations_outdated() is
    'When the source (primary) translation content changes, mark automatic '
    'machine translations outdated and re-queue failed/outdated jobs. '
    'Manual-only languages (is_auto_translate = false) are not modified.';

-- Re-assert the 0061 posture (CREATE OR REPLACE keeps ACLs, this is a no-op
-- unless a previous deployment diverged).
revoke execute on function public.queue_translations_on_publish() from public;
revoke execute on function public.mark_translations_outdated() from public;
