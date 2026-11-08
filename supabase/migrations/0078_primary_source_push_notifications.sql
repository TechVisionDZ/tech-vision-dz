-- ============================================================================
-- 0078_primary_source_push_notifications.sql
--
-- MSA-only push notifications.
--
-- A notification is enqueued only when all of the following are true:
--   * the article is published,
--   * the article is eligible (created after this migration, or created by a
--     trusted service-role writer that is not a historical import),
--   * a completed Modern Standard Arabic ('ar') translation has a non-blank
--     title,
--   * a completed primary-language ('arq') translation supplies a non-blank
--     canonical slug.
--
-- The 'ar' title/excerpt is the ONLY notification text source. The 'arq'
-- translation is used exclusively for the canonical article URL slug. There is
-- no 'arq' fallback for title or excerpt. If 'ar' is missing, pending, failed,
-- or invalid, no queue row is created and the article remains eligible for a
-- later completion.
--
-- Three paths enqueue through the same helper:
--   1. the existing AFTER UPDATE OF status trigger on public.articles
--      (trg_articles_queue_push_notification),
--   2. a new AFTER INSERT OR UPDATE OF status trigger on
--      public.article_translations that fires when 'ar' becomes 'completed', and
--   3. a new AFTER INSERT OR UPDATE trigger on public.article_translations that
--      fires when the primary ('arq') translation is completed with a usable
--      slug, including a late slug correction.
--
-- This migration deliberately does NOT create, drop, or replace:
--   * public.push_notification_queue,
--   * trg_articles_queue_push_notification,
--   * the queue indexes, RLS, or table grants.
-- Migration 0075 was intentionally skipped in production. The confirmed
-- production objects, plus migrations 0076 and 0077, are the baseline.
--
-- Ordinary catchable enqueue errors are logged without aborting the publishing
-- or translation transaction. PostgreSQL query cancellation and assertion
-- failures are not caught. The claim function recovers eligible missed rows on
-- a later invocation.
-- ============================================================================

-- Existing articles receive FALSE; the insert trigger marks only rows created
-- after this migration as eligible unless a trusted service-role writer marks
-- them as historical imports. Both markers are immutable after insertion.
ALTER TABLE public.articles
    ADD COLUMN IF NOT EXISTS is_historical_import BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS push_notification_eligible BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN public.articles.is_historical_import IS
    'Set TRUE by trusted server-side historical import workflows on INSERT; immutable thereafter.';
COMMENT ON COLUMN public.articles.push_notification_eligible IS
    'Internal queue-recovery boundary. Derived from authenticated article creation or trusted import provenance; immutable thereafter.';

CREATE OR REPLACE FUNCTION public.set_push_notification_eligibility()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_request_role TEXT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_request_role := auth.role();

        IF v_request_role = 'authenticated' THEN
            IF NEW.is_historical_import THEN
                RAISE EXCEPTION
                    'Historical import provenance may only be set by a trusted server-side writer';
            END IF;

            NEW.push_notification_eligible := TRUE;
        ELSIF v_request_role = 'service_role' THEN
            NEW.push_notification_eligible := NOT NEW.is_historical_import;
        ELSE
            NEW.push_notification_eligible := FALSE;
        END IF;
    ELSE
        NEW.is_historical_import := OLD.is_historical_import;
        NEW.push_notification_eligible := OLD.push_notification_eligible;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_articles_push_notification_eligibility
    ON public.articles;

CREATE TRIGGER trg_articles_push_notification_eligibility
BEFORE INSERT OR UPDATE ON public.articles
FOR EACH ROW
EXECUTE FUNCTION public.set_push_notification_eligibility();

-- Shared enqueue path. This is the only place that decides whether a
-- notification may be created and the only place that reads notification text.
-- It is called by both the publication trigger and the translation-completion
-- trigger so the two paths cannot drift.
CREATE OR REPLACE FUNCTION public.enqueue_push_notification_for_article(
    p_article_id UUID
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_primary_language TEXT;
    v_article RECORD;
    v_primary_slug TEXT;
    v_arabic_title TEXT;
    v_arabic_excerpt TEXT;
BEGIN
    SELECT
        a.status,
        a.published_at,
        a.push_notification_eligible,
        a.is_historical_import
    INTO v_article
    FROM public.articles AS a
    WHERE a.id = p_article_id;

    IF NOT FOUND THEN
        RETURN;
    END IF;

    IF v_article.status <> 'published'
       OR v_article.published_at IS NULL THEN
        RETURN;
    END IF;

    IF v_article.push_notification_eligible IS NOT TRUE
       OR v_article.is_historical_import IS TRUE THEN
        RETURN;
    END IF;

    SELECT l.code
    INTO v_primary_language
    FROM public.languages AS l
    WHERE l.is_primary = TRUE;

    IF v_primary_language IS NULL THEN
        RAISE WARNING
            'Push notification not queued for article %: primary language is not configured',
            p_article_id;
        RETURN;
    END IF;

    -- The primary translation supplies the canonical link slug only. It must
    -- be completed and carry a non-blank slug.
    SELECT t.slug
    INTO v_primary_slug
    FROM public.article_translations AS t
    WHERE t.article_id = p_article_id
      AND t.language_code = v_primary_language
      AND t.status = 'completed'
      AND btrim(t.slug, E' \t\n\r\f\v') <> ''
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE WARNING
            'Push notification not queued for article %: no completed primary-language translation with a usable slug',
            p_article_id;
        RETURN;
    END IF;

    -- MSA text is the only notification text source. There is deliberately no
    -- primary-language fallback here.
    SELECT
        t.title,
        CASE
            WHEN btrim(t.excerpt, E' \t\n\r\f\v') = '' THEN NULL
            ELSE t.excerpt
        END
    INTO v_arabic_title, v_arabic_excerpt
    FROM public.article_translations AS t
    WHERE t.article_id = p_article_id
      AND t.language_code = 'ar'
      AND t.status = 'completed'
      AND btrim(t.title, E' \t\n\r\f\v') <> ''
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE WARNING
            'Push notification not queued for article %: no completed Modern Standard Arabic translation with a usable title',
            p_article_id;
        RETURN;
    END IF;

    INSERT INTO public.push_notification_queue (
        article_id,
        title,
        excerpt,
        slug,
        published_at
    )
    VALUES (
        p_article_id,
        v_arabic_title,
        v_arabic_excerpt,
        v_primary_slug,
        v_article.published_at
    )
    ON CONFLICT (article_id) DO NOTHING;
-- PL/pgSQL WHEN OTHERS catches all catchable errors except query_canceled and
-- assert_failure. A query cancellation/timeout or failed ASSERT can still abort
-- the enclosing transaction.
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING
            'Push notification queue insert failed for article % (SQLSTATE %)',
            p_article_id,
            SQLSTATE;
END;
$$;

COMMENT ON FUNCTION public.enqueue_push_notification_for_article(UUID) IS
    'Single enqueue path: publishes one MSA-text notification for an eligible article. '
    'Title/excerpt come only from a completed ar translation; the canonical arq slug is used for the link.';

-- The production trigger trg_articles_queue_push_notification stays bound to
-- this function (CREATE OR REPLACE preserves the function OID and ACL).
CREATE OR REPLACE FUNCTION public.queue_push_notification_on_publish()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NEW.push_notification_eligible IS NOT TRUE
       OR NEW.is_historical_import IS TRUE THEN
        RETURN NEW;
    END IF;

    PERFORM public.enqueue_push_notification_for_article(NEW.id);
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.queue_push_notification_on_publish() IS
    'Publication path: delegates to enqueue_push_notification_for_article. '
    'Skips silently when no completed ar translation is available and never blocks publication.';

-- Late completion path: when an ar translation becomes completed, enqueue for
-- an already-published article. The helper re-checks publication and
-- eligibility, so drafts remain untouched.
CREATE OR REPLACE FUNCTION public.queue_push_notification_on_translation_complete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NEW.language_code = 'ar' AND NEW.status = 'completed' THEN
        PERFORM public.enqueue_push_notification_for_article(NEW.article_id);
    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.queue_push_notification_on_translation_complete() IS
    'Translation path: enqueues an MSA-text notification when ar becomes completed, '
    'but only if the article is already published and eligible.';

DROP TRIGGER IF EXISTS trg_article_translations_queue_push_notification
    ON public.article_translations;

CREATE TRIGGER trg_article_translations_queue_push_notification
AFTER INSERT OR UPDATE OF status ON public.article_translations
FOR EACH ROW
WHEN (NEW.language_code = 'ar' AND NEW.status = 'completed')
EXECUTE FUNCTION public.queue_push_notification_on_translation_complete();

-- Late primary-language path: when the primary ('arq') translation becomes
-- completed or its slug is repaired to a non-blank value, enqueue for an
-- already-published article. The helper still requires a completed 'ar'
-- translation for the notification text, so this cannot bypass the MSA-only
-- rule. The trigger fires on INSERT and on UPDATEs that touch status, slug, or
-- language_code; ON CONFLICT (article_id) DO NOTHING makes duplicate events
-- harmless.
CREATE OR REPLACE FUNCTION public.queue_push_notification_on_primary_translation_complete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_primary_language TEXT;
BEGIN
    SELECT l.code
    INTO v_primary_language
    FROM public.languages AS l
    WHERE l.is_primary = TRUE;

    IF v_primary_language IS NULL THEN
        RETURN NEW;
    END IF;

    IF NEW.language_code = v_primary_language
       AND NEW.status = 'completed'
       AND btrim(NEW.slug, E' \t\n\r\f\v') <> '' THEN
        PERFORM public.enqueue_push_notification_for_article(NEW.article_id);
    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.queue_push_notification_on_primary_translation_complete() IS
    'Primary-language path: enqueues an MSA-text notification when the primary '
    'translation becomes completed with a usable slug, including a late slug repair.';

DROP TRIGGER IF EXISTS trg_article_translations_queue_push_notification_primary
    ON public.article_translations;

CREATE TRIGGER trg_article_translations_queue_push_notification_primary
AFTER INSERT OR UPDATE OF status, slug, language_code ON public.article_translations
FOR EACH ROW
WHEN (NEW.status = 'completed' AND btrim(NEW.slug, E' \t\n\r\f\v') <> '')
EXECUTE FUNCTION public.queue_push_notification_on_primary_translation_complete();

-- Recover queue rows if a previous enqueue was missed. Recovery never falls
-- back to arq text: it only selects articles with a completed ar translation
-- and a completed primary-language slug. Only articles marked at insertion
-- after migration 0078 are eligible.
CREATE OR REPLACE FUNCTION public.claim_push_notification_queue()
RETURNS SETOF public.push_notification_queue
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_primary_language TEXT;
BEGIN
    SELECT l.code
    INTO v_primary_language
    FROM public.languages AS l
    WHERE l.is_primary = TRUE;

    WITH recovery_candidates AS (
        SELECT
            a.id,
            arabic_translation.title,
            arabic_translation.excerpt,
            primary_translation.slug,
            a.published_at
        FROM public.articles AS a
        JOIN LATERAL (
            SELECT t.slug
            FROM public.article_translations AS t
            WHERE t.article_id = a.id
              AND v_primary_language IS NOT NULL
              AND t.language_code = v_primary_language
              AND t.status = 'completed'
              AND btrim(t.slug, E' \t\n\r\f\v') <> ''
            LIMIT 1
        ) AS primary_translation ON TRUE
        JOIN LATERAL (
            SELECT
                t.title,
                CASE
                    WHEN btrim(t.excerpt, E' \t\n\r\f\v') = '' THEN NULL
                    ELSE t.excerpt
                END AS excerpt
            FROM public.article_translations AS t
            WHERE t.article_id = a.id
              AND t.language_code = 'ar'
              AND t.status = 'completed'
              AND btrim(t.title, E' \t\n\r\f\v') <> ''
            LIMIT 1
        ) AS arabic_translation ON TRUE
        WHERE v_primary_language IS NOT NULL
          AND a.status = 'published'
          AND a.published_at IS NOT NULL
          AND a.push_notification_eligible IS TRUE
          AND a.is_historical_import IS NOT TRUE
          AND NOT EXISTS (
              SELECT 1
              FROM public.push_notification_queue AS existing
              WHERE existing.article_id = a.id
          )
        ORDER BY a.published_at ASC, a.id ASC
        FOR UPDATE OF a SKIP LOCKED
        LIMIT 20
    )
    INSERT INTO public.push_notification_queue (
        article_id,
        title,
        excerpt,
        slug,
        published_at
    )
    SELECT
        recovery_candidates.id,
        recovery_candidates.title,
        recovery_candidates.excerpt,
        recovery_candidates.slug,
        recovery_candidates.published_at
    FROM recovery_candidates
    ON CONFLICT (article_id) DO NOTHING;

    RETURN QUERY
    WITH candidates AS (
        SELECT q.article_id
        FROM public.push_notification_queue AS q
        WHERE (
            q.status IN ('pending', 'failed')
            AND q.attempts_count < 3
        )
        OR (
            q.status = 'processing'
            AND q.last_attempt_at < now() - interval '15 minutes'
            AND q.attempts_count < 3
        )
        ORDER BY q.created_at ASC
        FOR UPDATE SKIP LOCKED
        LIMIT 20
    )
    UPDATE public.push_notification_queue AS q
    SET
        status = 'processing',
        attempts_count = q.attempts_count + 1,
        last_attempt_at = now(),
        updated_at = now(),
        last_error = NULL
    FROM candidates
    WHERE q.article_id = candidates.article_id
    RETURNING q.*;
END;
$$;

REVOKE ALL ON FUNCTION public.enqueue_push_notification_for_article(UUID)
    FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.queue_push_notification_on_publish()
    FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.queue_push_notification_on_translation_complete()
    FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.queue_push_notification_on_primary_translation_complete()
    FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.claim_push_notification_queue()
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.claim_push_notification_queue()
    TO service_role;
