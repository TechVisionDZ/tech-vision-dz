-- ============================================================================
-- 0057_translation_jobs_and_publish_trigger.sql
--
-- Phase 2 async translation queue (DB-side only).
--
-- HOW TRANSLATION IS TRIGGERED (no secrets in Postgres)
--   When an article is published or republished, an AFTER trigger inserts
--   'pending' rows into translation_jobs for every active target language.
--   The jobs sit there until they are picked up by one of:
--     a) Supabase Database Webhook on translation_jobs (dashboard-configured;
--        the platform attaches the x-supabase-webhook-secret header
--        automatically — no secret value stored in any migration);
--     b) pg_cron polling (also configured via dashboard);
--     c) Admin "Translate" button (supabase.functions.invoke with session JWT).
--   Publication is already committed the moment the status becomes 'published';
--   this trigger is fire-and-forget; the article is live before any AI runs.
--
-- ALSO: a companion AFTER UPDATE trigger on article_translations marks
-- non-primary translations 'outdated' whenever the primary source row's
-- title/excerpt/body changes, ensuring stale machine translations are
-- re-queued on next republish or admin action.
--
-- SECURITY: RLS is disabled on translation_jobs. Only the service_role
-- (the Edge Function) and the postgres owner can see/manage these rows.
-- The table is purely internal bookkeeping — no public/authenticated grants.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Queue table
-- ----------------------------------------------------------------------------
create table if not exists public.translation_jobs (
    article_id      uuid not null references public.articles (id) on delete cascade,
    language_code   text not null references public.languages (code) on delete cascade,
    status          text not null default 'pending',
    error_message   text,
    attempts_count  integer not null default 0,
    last_attempt_at timestamptz,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now(),

    primary key (article_id, language_code),

    constraint translation_jobs_status_check
        check (status in ('pending', 'translating', 'completed', 'failed', 'outdated', 'skipped'))
);

comment on table public.translation_jobs is
    'Internal bookkeeping: pending AI translation jobs for published articles. '
    'Not exposed via any public/authenticated grant — only service_role (Edge Function).';

create trigger trg_translation_jobs_updated_at
    before update on public.translation_jobs
    for each row execute function public.set_updated_at();

alter table public.translation_jobs disable row level security;

create index if not exists translation_jobs_status_idx
    on public.translation_jobs (status, created_at)
    where status in ('pending', 'failed');

-- ----------------------------------------------------------------------------
-- 2. Publish trigger: enqueue jobs for every active target language.
--    Idempotent: completed jobs stay completed; failed/outdated get re-queued.
--    Source (primary) language is excluded.
-- ----------------------------------------------------------------------------
create or replace function public.queue_translations_on_publish()
returns trigger
language plpgsql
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
    'Publication is never blocked or delayed by this trigger.';

create trigger trg_articles_queue_translations
    after update of status on public.articles
    for each row
    when (new.status = 'published')
    execute function public.queue_translations_on_publish();

-- ----------------------------------------------------------------------------
-- 3. Source-change trigger: mark machine translations 'outdated' + re-queue
--    failed/outdated jobs for the affected article.
-- ----------------------------------------------------------------------------
create or replace function public.mark_translations_outdated()
returns trigger
language plpgsql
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
        -- Mark all non-primary translations 'outdated' if they were 'completed'.
        update public.article_translations
           set status     = 'outdated',
               updated_at = now()
         where article_id = old.article_id
           and language_code <> v_primary
           and status = 'completed';

        -- Re-queue failed / outdated jobs so they can be picked up again.
        update public.translation_jobs
           set status       = 'pending',
               error_message = null,
               updated_at   = now()
         where article_id = old.article_id
           and language_code <> v_primary
           and status in ('failed', 'outdated');

        -- Ensure pending jobs exist for any active targets that had no job row.
        insert into public.translation_jobs (article_id, language_code, status)
        select old.id, l.code, 'pending'
          from public.languages l
         where l.is_active = true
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
    'When the source (primary) translation content changes, mark all machine '
    'translations outdated and re-queue failed/outdated jobs.';

create trigger trg_article_translations_outdated
    after update on public.article_translations
    for each row execute function public.mark_translations_outdated();

-- ----------------------------------------------------------------------------
-- 4. Backfill: enqueue jobs for articles that are ALREADY published before this
--    migration. The publish trigger only fires on future status changes, so
--    existing published articles would otherwise never get AI translations.
--    Idempotent (on conflict do nothing); active target languages only.
-- ----------------------------------------------------------------------------
insert into public.translation_jobs (article_id, language_code, status)
select a.id, l.code, 'pending'
  from public.articles a
 cross join public.languages l
 where a.status = 'published'
   and l.is_active = true
   and l.code <> (select code from public.languages where is_primary)
on conflict (article_id, language_code) do nothing;