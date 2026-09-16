-- ============================================================================
-- 0062_newsletter_delivery_and_unsubscribe.sql
--
-- Phase 1 newsletter delivery infrastructure.
--
-- ADDITIVE ONLY: does not modify existing newsletter_subscribers columns,
-- constraints, or RLS policies. Adds:
--   * Unsubscribe token column + SECURITY DEFINER unsubscribe RPC
--   * Delivery log table for campaign tracking
--
-- SECURITY MODEL
--   * newsletter_unsubscribe(): SECURITY DEFINER runs as postgres, bypassing
--     RLS. Returns only a boolean — never exposes email, id, or subscriber
--     data. Safe to call repeatedly (idempotent). Granted to anon + authenticated
--     so public users can unsubscribe without login.
--   * newsletter_delivery_log: RLS enabled. Only admins may SELECT. Writes
--     are performed server-side via the service-role client (RLS bypass).
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Unsubscribe token on newsletter_subscribers
-- ---------------------------------------------------------------------------

-- Backfill: DEFAULT gen_random_uuid() evaluates per-row at ADD COLUMN time,
-- giving every existing subscriber a cryptographically random token (122 bits
-- of entropy). New subscribers also receive a token automatically.
ALTER TABLE public.newsletter_subscribers
  ADD COLUMN IF NOT EXISTS unsubscribe_token text DEFAULT gen_random_uuid()::text;

ALTER TABLE public.newsletter_subscribers
  ALTER COLUMN unsubscribe_token SET NOT NULL;

-- Unique index prevents collisions and supports token lookup.
CREATE UNIQUE INDEX IF NOT EXISTS newsletter_subscribers_unsubscribe_token_idx
  ON public.newsletter_subscribers (unsubscribe_token);

-- ---------------------------------------------------------------------------
-- 2. Public unsubscribe RPC (SECURITY DEFINER)
-- ---------------------------------------------------------------------------

-- Bypasses RLS to perform a targeted UPDATE by token.
-- Returns boolean only — no row data, no email leakage.
-- Idempotent: first call deactivates, subsequent calls return false (no error).
CREATE OR REPLACE FUNCTION public.newsletter_unsubscribe(p_token text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF p_token IS NULL OR char_length(trim(p_token)) = 0 THEN
    RETURN false;
  END IF;

  SELECT id INTO v_id
    FROM public.newsletter_subscribers
   WHERE unsubscribe_token = trim(p_token)
     AND is_active = true
     AND unsubscribed_at IS NULL;

  IF v_id IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.newsletter_subscribers
     SET is_active = false,
         unsubscribed_at = now(),
         updated_at = now()
   WHERE id = v_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.newsletter_unsubscribe(text) FROM public;
GRANT EXECUTE ON FUNCTION public.newsletter_unsubscribe(text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Delivery log table
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.newsletter_delivery_log (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id         uuid NOT NULL,
  subscriber_id       uuid REFERENCES public.newsletter_subscribers(id) ON DELETE SET NULL,
  email               text NOT NULL,
  status              text NOT NULL CHECK (status IN ('queued', 'sent', 'failed')),
  provider_message_id text,
  error_text          text,
  attempted_at        timestamptz NOT NULL DEFAULT now(),
  sent_at             timestamptz
);

COMMENT ON TABLE public.newsletter_delivery_log IS
  'Phase 1: per-recipient delivery record. Populated server-side by the '
  'send-newsletter Edge Function using the service-role client (RLS bypass).';

ALTER TABLE public.newsletter_delivery_log ENABLE ROW LEVEL SECURITY;

-- Admin read only — no write policies (server-only via service-role).
CREATE POLICY "newsletter_delivery_log_select_admin"
  ON public.newsletter_delivery_log
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Least-privilege grants.
REVOKE ALL ON public.newsletter_delivery_log FROM anon, authenticated;
GRANT SELECT ON public.newsletter_delivery_log TO authenticated;

-- Indexes for campaign and subscriber lookups.
CREATE INDEX IF NOT EXISTS newsletter_delivery_log_campaign_idx
  ON public.newsletter_delivery_log (campaign_id);

CREATE INDEX IF NOT EXISTS newsletter_delivery_log_subscriber_idx
  ON public.newsletter_delivery_log (subscriber_id);

COMMIT;
