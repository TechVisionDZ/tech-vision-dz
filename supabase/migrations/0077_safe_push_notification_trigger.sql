-- ============================================================================
-- 0077_safe_push_notification_trigger.sql
--
-- Fire-and-forget push notification queue trigger.
--
-- Replaces public.queue_push_notification_on_publish() from 0075 so that if an
-- article has no Arabic translation when published, the trigger returns NEW
-- instead of raising an exception. This ensures missing translations cannot
-- block or abort article publication.
-- ============================================================================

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
        RETURN NEW;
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

COMMENT ON FUNCTION public.queue_push_notification_on_publish() IS
  'Fire-and-forget: enqueue push notification when an article goes live. '
  'If no Arabic translation exists, returns NEW cleanly without blocking '
  'article publication.';
