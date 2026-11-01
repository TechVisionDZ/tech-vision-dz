-- ============================================================================
-- 0072_newsletter_campaign_retry_batching.sql
--
-- Phase 2 newsletter automation (part 1 of 2): campaign batching + retry
-- semantics.
--
-- ADDITIVE ONLY: does not modify any already-applied migration. Adds to
-- public.newsletter_campaigns:
--   * source_article_id  — links an auto-generated campaign to its article
--   * attempts_count     — delivery attempts (bounded by MAX_SEND_ATTEMPTS = 3)
--   * batches_count      — every claim, including safe batch continuations
--   * locked_at          — claim lease; makes interrupted jobs recoverable
--   * last_attempt_at
--   * a 'partial' status — some recipients delivered, more remain
--
-- Plus two SECURITY DEFINER RPCs used by the existing send-newsletter Edge
-- Function (which stays the single sender):
--   * claim_newsletter_campaign()              — the one atomic claim
--   * create_newsletter_campaign_for_article() — idempotent auto-campaign insert
--
-- WHY THIS EXISTS
--   The Phase-1 sender refused to send when active subscribers exceeded its
--   100-recipient cap, and it marked ANY partial delivery 'sent' (see
--   send-newsletter/index.ts, "finalStatus"). A partial send therefore looked
--   complete and could never be retried. Batching (many ≤100 sends) plus a
--   distinct 'partial' state fix both problems *before* automation is switched
--   on. Nothing in this migration sends anything by itself: automatic sending
--   remains disabled by default (NEWSLETTER_AUTOSEND_ENABLED).
--
-- CONCURRENCY
--   claim_newsletter_campaign() performs a single conditional UPDATE. Two
--   concurrent invocations cannot both win: the loser's WHERE no longer
--   matches (status is already 'sending'). A stale 'sending' row (locked_at
--   older than p_stale_seconds) is reclaimable, which is how an interrupted
--   job recovers without a second campaign ever being created.
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. New campaign columns
-- ---------------------------------------------------------------------------

ALTER TABLE public.newsletter_campaigns
  ADD COLUMN IF NOT EXISTS source_article_id uuid
    REFERENCES public.articles (id) ON DELETE SET NULL;

ALTER TABLE public.newsletter_campaigns
  ADD COLUMN IF NOT EXISTS attempts_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.newsletter_campaigns
  ADD COLUMN IF NOT EXISTS batches_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.newsletter_campaigns
  ADD COLUMN IF NOT EXISTS locked_at timestamptz;

ALTER TABLE public.newsletter_campaigns
  ADD COLUMN IF NOT EXISTS last_attempt_at timestamptz;

COMMENT ON COLUMN public.newsletter_campaigns.source_article_id IS
  'Set only for an automatically generated campaign; null for admin campaigns. '
  'A partial unique index guarantees at most one campaign per article.';

COMMENT ON COLUMN public.newsletter_campaigns.attempts_count IS
  'Delivery attempts (first send + failure retries + interrupted-job '
  'recoveries). Bounded by the sender at MAX_SEND_ATTEMPTS = 3. Batch '
  'continuations from ''partial'' deliberately do not increment it.';

COMMENT ON COLUMN public.newsletter_campaigns.batches_count IS
  'Number of consumed claim leases (one per sender invocation). A hard ceiling '
  'stops an unbounded batching loop.';

COMMENT ON COLUMN public.newsletter_campaigns.locked_at IS
  'Claim lease timestamp. A ''sending'' row whose lease is older than the '
  'stale window may be reclaimed by a later invocation (interrupted-job '
  'recovery).';

-- ---------------------------------------------------------------------------
-- 2. Allow the 'partial' status
-- ---------------------------------------------------------------------------

ALTER TABLE public.newsletter_campaigns
  DROP CONSTRAINT IF EXISTS newsletter_campaigns_status_check;

ALTER TABLE public.newsletter_campaigns
  ADD CONSTRAINT newsletter_campaigns_status_check
  CHECK (status IN ('draft', 'sending', 'partial', 'sent', 'failed'));

-- ---------------------------------------------------------------------------
-- 3. One campaign per article (never two)
-- ---------------------------------------------------------------------------

CREATE UNIQUE INDEX IF NOT EXISTS newsletter_campaigns_source_article_idx
  ON public.newsletter_campaigns (source_article_id)
  WHERE source_article_id IS NOT NULL;

COMMENT ON INDEX public.newsletter_campaigns_source_article_idx IS
  'At most one newsletter campaign per source article. Enforced here and '
  'relied on by create_newsletter_campaign_for_article() (ON CONFLICT).';

-- ---------------------------------------------------------------------------
-- 4. Claim RPC (the single atomic send claim)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.claim_newsletter_campaign(
  p_id uuid,
  p_max_attempts integer DEFAULT 3,
  p_stale_seconds integer DEFAULT 900
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_max_attempts integer := greatest(1, coalesce(p_max_attempts, 3));
  v_stale_seconds integer := greatest(30, coalesce(p_stale_seconds, 900));
  v_id uuid;
BEGIN
  UPDATE public.newsletter_campaigns c
     SET status = 'sending',
         attempts_count = CASE
             WHEN c.status = 'draft'   THEN 1
             WHEN c.status = 'partial' THEN c.attempts_count
             ELSE c.attempts_count + 1
           END,
         batches_count = c.batches_count + 1,
         locked_at = now(),
         last_attempt_at = now()
   WHERE c.id = p_id
     AND c.batches_count < 500
     AND (
       c.status = 'draft'
       OR c.status = 'partial'
       OR (c.status = 'failed' AND c.attempts_count < v_max_attempts)
       OR (c.status = 'sending'
           AND coalesce(c.locked_at, c.updated_at) < now() - make_interval(secs => v_stale_seconds)
           AND c.attempts_count < v_max_attempts)
     )
  RETURNING c.id INTO v_id;

  RETURN v_id;
END;
$$;

COMMENT ON FUNCTION public.claim_newsletter_campaign(uuid, integer, integer) IS
  'Atomically claims a campaign for sending. Returns the campaign id on '
  'success, NULL when the campaign is already sending/sent or has exhausted '
  'its attempts. A ''partial'' continuation does not consume an attempt; a '
  'stale ''sending'' recovery does.';

REVOKE ALL ON FUNCTION public.claim_newsletter_campaign(uuid, integer, integer) FROM public;
GRANT EXECUTE ON FUNCTION public.claim_newsletter_campaign(uuid, integer, integer) TO service_role;

-- ---------------------------------------------------------------------------
-- 5. Idempotent auto-campaign creation
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_newsletter_campaign_for_article(
  p_article_id uuid,
  p_subject text,
  p_html_content text,
  p_text_content text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
BEGIN
  INSERT INTO public.newsletter_campaigns
      (subject, html_content, text_content, source_article_id, status)
  VALUES
      (p_subject, p_html_content, p_text_content, p_article_id, 'draft')
  ON CONFLICT (source_article_id) WHERE source_article_id IS NOT NULL DO NOTHING
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

COMMENT ON FUNCTION public.create_newsletter_campaign_for_article(uuid, text, text, text) IS
  'Creates exactly one draft auto-campaign per article. Returns NULL if a '
  'campaign for the article already exists (the partial unique index makes '
  'this conflict-safe under concurrency), so a duplicate publish can never '
  'produce a second campaign.';

REVOKE ALL ON FUNCTION public.create_newsletter_campaign_for_article(uuid, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_newsletter_campaign_for_article(uuid, text, text, text) TO service_role;

COMMIT;
