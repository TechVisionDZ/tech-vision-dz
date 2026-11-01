-- ============================================================================
-- 0073_newsletter_auto_queue.sql
--
-- Phase 2 newsletter automation (part 2 of 2): the durable publish-time queue.
--
-- ADDITIVE ONLY: does not modify any already-applied migration.
--
-- HOW IT WORKED, AND HOW IT WORKS NOW
--   Before this migration there was NO automatic newsletter trigger at all —
--   the send-newsletter Edge Function was admin/manual only. This migration
--   adds a fire-and-forget AFTER trigger on public.articles that enqueues ONE
--   durable row the first time an article goes live. A dispatcher (the new
--   newsletter-autosend Edge Function, invoked by a scheduled workflow) later
--   claims rows and delegates the real send to the *existing* send-newsletter
--   function. No secret is ever stored in Postgres; the queue only records work.
--
--   Mirroring 0057, publication is never blocked or delayed — the trigger just
--   inserts a row and returns.
--
-- NEVER BACKFILLS
--   Unlike 0057 there is deliberately NO `insert ... select ... from articles
--   where status = 'published'` at the end of this migration. Articles that
--   were already published before automation is enabled are out of scope by
--   explicit decision.
--
-- SKIPPED IS TERMINAL
--   If the dispatcher cannot build a campaign (no Arabic content, invalid
--   slug, ...) it marks the row 'skipped'. Because the row persists and the
--   trigger uses ON CONFLICT DO NOTHING, editing or republishing the article
--   can never enqueue it again. Fixing the article later does NOT auto-send.
--
-- SECURITY
--   RLS is enabled with no policies and all anon/authenticated grants are
--   revoked; only the service_role (dispatcher) and the table owner can touch
--   the table. The trigger function is SECURITY DEFINER so an admin publishing
--   an article never needs a direct grant on this table.
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Queue table
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.newsletter_auto_queue (
  article_id      uuid PRIMARY KEY
                  REFERENCES public.articles (id) ON DELETE CASCADE,
  status          text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'processing', 'sent', 'skipped', 'failed')),
  attempts_count  integer NOT NULL DEFAULT 0,
  campaign_id     uuid REFERENCES public.newsletter_campaigns (id) ON DELETE SET NULL,
  reason          text,
  last_error      text,
  last_attempt_at timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.newsletter_auto_queue IS
  'Phase 2: durable publish-time queue for automatic newsletter dispatch. One '
  'row per article (article_id PK). ''sent'' and ''skipped'' are terminal.';

COMMENT ON COLUMN public.newsletter_auto_queue.article_id IS
  'Primary key: at most one queue row per article, so re-publishing can never '
  'queue a second campaign nor revive a skipped article.';

CREATE TRIGGER trg_newsletter_auto_queue_updated_at
  BEFORE UPDATE ON public.newsletter_auto_queue
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.newsletter_auto_queue ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.newsletter_auto_queue FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.newsletter_auto_queue TO service_role;

CREATE INDEX IF NOT EXISTS newsletter_auto_queue_claimable_idx
  ON public.newsletter_auto_queue (status, created_at)
  WHERE status IN ('pending', 'processing', 'failed');

-- ---------------------------------------------------------------------------
-- 2. Publish trigger (enqueue once, never backfill)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.queue_newsletter_on_publish()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.newsletter_auto_queue (article_id, status)
  VALUES (new.id, 'pending')
  ON CONFLICT (article_id) DO NOTHING;

  RETURN new;
END;
$$;

COMMENT ON FUNCTION public.queue_newsletter_on_publish() IS
  'Fire-and-forget: enqueue one auto-dispatch row when an article first goes '
  'live. Never blocks publication. ON CONFLICT DO NOTHING means a republish '
  '(or a previously skipped row) is never re-queued.';

CREATE TRIGGER trg_articles_queue_newsletter
  AFTER UPDATE OF status ON public.articles
  FOR EACH ROW
  WHEN (new.status = 'published')
  EXECUTE FUNCTION public.queue_newsletter_on_publish();

REVOKE ALL ON FUNCTION public.queue_newsletter_on_publish() FROM public;

-- ---------------------------------------------------------------------------
-- 3. Atomic claim RPC (safe concurrent dispatch + interrupted-job recovery)
-- ---------------------------------------------------------------------------

-- FOR UPDATE SKIP LOCKED lets two dispatcher runs claim disjoint rows instead
-- of colliding. A row stuck in 'processing' (crashed run) is reclaimable after
-- a 15-minute lease. Attempts are capped at 3, matching the campaign cap.
CREATE OR REPLACE FUNCTION public.claim_newsletter_auto_queue(
  p_limit integer DEFAULT 5
) RETURNS SETOF public.newsletter_auto_queue
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  UPDATE public.newsletter_auto_queue q
     SET status = 'processing',
         attempts_count = q.attempts_count + 1,
         last_attempt_at = now()
   WHERE q.article_id IN (
     SELECT article_id
       FROM public.newsletter_auto_queue
      WHERE (status = 'pending' AND attempts_count < 3)
         OR (status = 'failed' AND attempts_count < 3)
         OR (status = 'processing'
             AND (last_attempt_at IS NULL
                  OR last_attempt_at < now() - interval '15 minutes')
             AND attempts_count < 3)
      ORDER BY created_at
      LIMIT greatest(1, least(coalesce(p_limit, 5), 20))
      FOR UPDATE SKIP LOCKED
   )
  RETURNING q.*;
$$;

COMMENT ON FUNCTION public.claim_newsletter_auto_queue(integer) IS
  'Atomically claims up to p_limit (1-20) dispatchable queue rows, skipping '
  'rows locked by another run. Reclaims stale ''processing'' rows (crashed '
  'jobs) after a 15-minute lease. ''skipped'' and ''sent'' rows are never '
  'claimed. Attempts are capped at 3.';

REVOKE ALL ON FUNCTION public.claim_newsletter_auto_queue(integer) FROM public;
GRANT EXECUTE ON FUNCTION public.claim_newsletter_auto_queue(integer) TO service_role;

COMMIT;
