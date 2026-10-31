-- Firebase push notification queue
CREATE TABLE IF NOT EXISTS public.push_notification_queue (
    article_id UUID PRIMARY KEY
        REFERENCES public.articles(id) ON DELETE CASCADE,

    title TEXT NOT NULL,
    excerpt TEXT,
    slug TEXT NOT NULL,
    published_at TIMESTAMPTZ NOT NULL,

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'processing',
            'sent',
            'skipped',
            'failed'
        )),

    attempts_count INTEGER NOT NULL DEFAULT 0,
    last_error TEXT,
    last_attempt_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX push_notification_queue_pending_idx
ON public.push_notification_queue (created_at)
WHERE status IN ('pending', 'failed');

ALTER TABLE public.push_notification_queue
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.push_notification_queue
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE
ON public.push_notification_queue
TO service_role;

-- Queue an article only when it becomes published.
CREATE OR REPLACE FUNCTION public.queue_push_notification_on_publish()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    arabic_translation RECORD;
BEGIN
    SELECT title, excerpt, slug
    INTO arabic_translation
    FROM public.article_translations
    WHERE article_id = NEW.id
      AND language_code = 'ar';

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Arabic translation missing for published article %',
            NEW.id;
    END IF;

    INSERT INTO public.push_notification_queue (
        article_id,
        title,
        excerpt,
        slug,
        published_at
    )
    VALUES (
        NEW.id,
        arabic_translation.title,
        arabic_translation.excerpt,
        arabic_translation.slug,
        NEW.published_at
    )
    ON CONFLICT (article_id) DO NOTHING;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_articles_queue_push_notification
AFTER UPDATE OF status ON public.articles
FOR EACH ROW
WHEN (
    OLD.status IS DISTINCT FROM 'published'
    AND NEW.status = 'published'
)
EXECUTE FUNCTION public.queue_push_notification_on_publish();