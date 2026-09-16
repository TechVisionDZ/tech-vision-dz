GRANT SELECT ON public.newsletter_subscribers TO service_role;

GRANT SELECT, INSERT, UPDATE
ON public.newsletter_delivery_log
TO service_role;