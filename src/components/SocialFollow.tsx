import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSite } from '../lib/site'
import { getUiStrings, uiLanguageFromDocument } from '../lib/uiStrings'
import { SocialIcon } from './SocialIcon'
import { htmlDir, htmlLang, type LanguageCode } from '../lib/locale'

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface SocialFollowProps {
  language?: LanguageCode
}

// "Follow TECH VISION DZ" — one button that opens the CMS-managed list of
// official accounts. The accounts come from `social_links` (the same rows the
// footer icons and the admin settings page use), so there is exactly one place
// the URLs live and no duplicated configuration. No follower counts, no
// embeds, no third-party scripts: each entry is a plain external link.
export function SocialFollow({ language }: SocialFollowProps) {
  const { socialLinks, settings } = useSite()
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const activeLanguage = language ?? uiLanguageFromDocument()
  const strings = getUiStrings(activeLanguage)
  // The dialog is portaled to <body>, outside the article's language wrapper,
  // so it must carry its own direction: an English modal on an RTL page was
  // otherwise laid out right-to-left and moved its punctuation to the wrong end.
  const panelLang = htmlLang(activeLanguage)
  const panelDir = htmlDir(activeLanguage)
  const siteName = settings.site_name || 'TECH VISION DZ'

  useEffect(() => {
    if (!open) {
      return
    }
    const panel = panelRef.current
    const previouslyFocused = document.activeElement as HTMLElement | null
    panel?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        return
      }
      if (event.key !== 'Tab' || !panel) {
        return
      }
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((element) => element.offsetParent !== null || element === panel)
      if (focusable.length === 0) {
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement as HTMLElement | null
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [open])

  if (socialLinks.length === 0) {
    return null
  }

  return (
    <>
      <button
        type="button"
        className="social-follow__trigger"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-controls="social-follow-dialog"
        aria-expanded={open}
      >
        <span className="social-follow__trigger-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 21s-7.5-4.7-9.4-9A5.6 5.6 0 0 1 12 5.6 5.6 5.6 0 0 1 21.4 12c-1.9 4.3-9.4 9-9.4 9Zm0-2.4c1.9-1.3 6.3-4.6 7.4-7.4a3.6 3.6 0 0 0-6.6-2.4l-.8 1.3-.8-1.3a3.6 3.6 0 0 0-6.6 2.4c1.1 2.8 5.5 6.1 7.4 7.4Z" />
          </svg>
        </span>
        {strings.followCta}
      </button>

      {open &&
        createPortal(
          <div
            className="social-follow"
            onClick={() => setOpen(false)}
            data-scroll-lock="true"
          >
            <div
              id="social-follow-dialog"
              ref={panelRef}
              tabIndex={-1}
              className="social-follow__dialog"
              role="dialog"
              aria-modal="true"
              lang={panelLang}
              dir={panelDir}
              aria-labelledby="social-follow-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="social-follow__close"
                onClick={() => setOpen(false)}
                aria-label={strings.close}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>

              <header className="social-follow__head">
                <h2 id="social-follow-title" className="social-follow__title">
                  {strings.followTitle}
                </h2>
                <p className="social-follow__intro">{strings.followIntro}</p>
              </header>

              <ul className="social-follow__grid">
                {socialLinks.map((link) => (
                  <li key={link.id}>
                    <a
                      className="social-follow__link"
                      data-platform={link.platform}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${strings.platforms[link.platform]} — ${siteName}`}
                    >
                      <span className="social-follow__icon" aria-hidden="true">
                        <SocialIcon platform={link.platform} size={20} />
                      </span>
                      <span className="social-follow__label">
                        {strings.platforms[link.platform]}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
