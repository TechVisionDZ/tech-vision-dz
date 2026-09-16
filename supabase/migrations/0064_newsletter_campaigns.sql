-- ============================================================================
-- 0064_newsletter_campaigns.sql
--
-- Phase 2 newsletter campaign management.
--
-- ADDS:
--   * newsletter_campaigns table (first-class campaign records)
--   * is_test marker on newsletter_delivery_log
--   * campaign_id FK on newsletter_delivery_log (was an unconstrained uuid)
--
-- SECURITY MODEL (admin-only surface)
--   * RLS enabled; all four policies are gated on public.is_admin().
--   * The authenticated admin REST path can CREATE, and can only UPDATE/DELETE
--     while the campaign is 'draft' — every status transition is reserved for
--     the send-newsletter Edge Function (service_role, RLS bypass).
--   * NO grants to anon. No new public or authenticated reads of subscriber
--     emails — the newsletter_subscribers privacy posture is untouched.
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Campaigns table
-- ---------------------------------------------------------------------------

CREATE TABLE public.newsletter_campaigns (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject         text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 200),
  html_content    text NOT NULL CHECK (char_length(html_content) <= 100000),
  text_content    text CHECK (text_content IS NULL OR char_length(text_content) <= 100000),
  status          text NOT NULL DEFAULT 'draft'
                  CHECK (status IN ('draft', 'sending', 'sent', 'failed')),
  created_by      uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  recipient_count integer NOT NULL DEFAULT 0,
  sent_count      integer NOT NULL DEFAULT 0,
  failed_count    integer NOT NULL DEFAULT 0,
  metadata        jsonb,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  sent_at         timestamptz
);

COMMENT ON TABLE public.newsletter_campaigns IS
  'Phase 2: managed newsletter campaigns. Status transitions are performed '
  'server-side by the send-newsletter Edge Function via the service-role '
  'client; the authenticated admin surface can only edit drafts.';

CREATE INDEX newsletter_campaigns_status_idx
  ON public.newsletter_campaigns (status);

CREATE INDEX newsletter_campaigns_created_at_idx
  ON public.newsletter_campaigns (created_at DESC);

CREATE INDEX newsletter_campaigns_created_by_idx
  ON public.newsletter_campaigns (created_by);

CREATE TRIGGER trg_newsletter_campaigns_updated_at
  BEFORE UPDATE ON public.newsletter_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. is_test marker on the delivery log
-- ---------------------------------------------------------------------------

ALTER TABLE public.newsletter_delivery_log
  ADD COLUMN IF NOT EXISTS is_test boolean NOT NULL DEFAULT false;

-- ---------------------------------------------------------------------------
-- 3. Connect the delivery log to campaigns
-- ---------------------------------------------------------------------------

-- The pre-Phase-2 delivery log stored an ad-hoc campaign uuid that maps to no
-- real row. The column is NOT NULL (from 0062), so relax it first, then null
-- the orphans so the ON DELETE SET NULL FK below can be created.
ALTER TABLE public.newsletter_delivery_log
  ALTER COLUMN campaign_id DROP NOT NULL;

UPDATE public.newsletter_delivery_log
   SET campaign_id = NULL
 WHERE NOT EXISTS (
   SELECT 1 FROM public.newsletter_campaigns c
    WHERE c.id = public.newsletter_delivery_log.campaign_id
 );

ALTER TABLE public.newsletter_delivery_log
  ADD CONSTRAINT newsletter_delivery_log_campaign_id_fkey
  FOREIGN KEY (campaign_id) REFERENCES public.newsletter_campaigns(id)
  ON DELETE SET NULL;

-- ---------------------------------------------------------------------------
-- 4. RLS policies (admin-only, draft-only editing via the REST path)
-- ---------------------------------------------------------------------------

ALTER TABLE public.newsletter_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "newsletter_campaigns_select_admin"
  ON public.newsletter_campaigns
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "newsletter_campaigns_insert_admin"
  ON public.newsletter_campaigns
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- Admins may edit content only while the campaign is a draft. Any status
-- change (draft -> sending -> sent/failed) must flow through the Edge
-- Function via service_role, so a UI/API caller can never flip a campaign to
-- 'sending' or 'sent' without actually sending it.
CREATE POLICY "newsletter_campaigns_update_admin_draft"
  ON public.newsletter_campaigns
  FOR UPDATE
  TO authenticated
  USING (public.is_admin() AND (status = 'draft'))
  WITH CHECK (public.is_admin() AND (status = 'draft'));

-- Deletion is likewise limited to drafts so send history is preserved.
CREATE POLICY "newsletter_campaigns_delete_admin_draft"
  ON public.newsletter_campaigns
  FOR DELETE
  TO authenticated
  USING (public.is_admin() AND (status = 'draft'));

-- ---------------------------------------------------------------------------
-- 5. Least-privilege grants
-- ---------------------------------------------------------------------------

REVOKE ALL ON public.newsletter_campaigns FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.newsletter_campaigns TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.newsletter_campaigns TO service_role;

-- The send-newsletter Edge Function records send outcomes in the append-only
-- audit trail server-side (actor known from the admin session JWT).
GRANT INSERT, SELECT ON public.admin_audit_log TO service_role;

COMMIT;