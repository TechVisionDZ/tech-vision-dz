CREATE OR REPLACE FUNCTION public.claim_push_notification_queue()
RETURNS SETOF public.push_notification_queue
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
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
$$;

REVOKE ALL ON FUNCTION public.claim_push_notification_queue()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.claim_push_notification_queue()
TO service_role;