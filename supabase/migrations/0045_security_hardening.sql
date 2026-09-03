-- 0045_security_hardening.sql
-- Security hardening for public submission tables and internal helpers.

BEGIN;

-- 1. Pin the trigger helper search_path.
ALTER FUNCTION public.set_updated_at()
SET search_path = pg_catalog;

-- 2. rls_auto_enable() is used by the event trigger, not by API callers.
-- Keep SECURITY DEFINER, but prevent direct execution through API roles.
REVOKE EXECUTE
ON FUNCTION public.rls_auto_enable()
FROM PUBLIC, anon, authenticated;

-- 3. Public Contact form:
-- Allow inserting only the fields supplied by the public form.
GRANT INSERT (name, email, subject, message)
ON public.contact_messages
TO anon, authenticated;

DROP POLICY IF EXISTS contact_messages_insert_public
ON public.contact_messages;

CREATE POLICY contact_messages_insert_public
ON public.contact_messages
FOR INSERT
TO anon, authenticated
WITH CHECK (
  status = 'new'
  AND char_length(trim(name)) BETWEEN 1 AND 120
  AND char_length(trim(email)) BETWEEN 3 AND 254
  AND char_length(trim(subject)) BETWEEN 1 AND 200
  AND char_length(trim(message)) BETWEEN 1 AND 4000
);

-- 4. Public Newsletter:
-- Allow inserting only the email column.
GRANT INSERT (email)
ON public.newsletter_subscribers
TO anon, authenticated;

DROP POLICY IF EXISTS newsletter_subscribers_insert_public
ON public.newsletter_subscribers;

CREATE POLICY newsletter_subscribers_insert_public
ON public.newsletter_subscribers
FOR INSERT
TO anon, authenticated
WITH CHECK (
  is_active = true
  AND unsubscribed_at IS NULL
  AND char_length(trim(email)) BETWEEN 3 AND 254
);

-- 5. Remove unnecessary table-level privileges from API roles.
-- These operations are not needed by the public forms or admin UI.
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN
ON public.contact_messages
FROM anon, authenticated;

REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN
ON public.newsletter_subscribers
FROM anon, authenticated;

COMMIT;