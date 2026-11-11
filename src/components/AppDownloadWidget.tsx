import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ButtonLink } from './Button'
import { appRelease } from '../lib/app-release'

const DISMISS_KEY = 'tvdz_app_dl_dismissed'

// The widget is a fixed overlay, so on a desktop viewport it would otherwise
// sit on top of the homepage featured card, which fills the first screen: the
// content column is 74rem wide, leaving gutters too narrow to host the card.
// From this width up the widget only appears once the first screen has been
// scrolled past, which is the smallest change that removes the overlap without
// covering content at rest. Phone and tablet layouts keep the original
// always-visible behaviour.
const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)'
const DESKTOP_REVEAL_SCROLL_Y = 160

function readDesktopViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches
}

function readPastRevealPoint(): boolean {
  if (typeof window === 'undefined') {
    return true
  }
  return window.scrollY >= DESKTOP_REVEAL_SCROLL_Y
}

function readDismissed(): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  try {
    return window.localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

function persistDismissed(): void {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.localStorage.setItem(DISMISS_KEY, '1')
  } catch {
    // Storage unavailable (private mode / disabled): stay visible for the session.
  }
}

export function AppDownloadWidget() {
  const { pathname } = useLocation()
  const [dismissed, setDismissed] = useState(readDismissed)
  const [desktop, setDesktop] = useState(readDesktopViewport)
  const [revealed, setRevealed] = useState(readPastRevealPoint)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const query = window.matchMedia(DESKTOP_MEDIA_QUERY)
    const syncViewport = () => {
      setDesktop(query.matches)
      setRevealed(readPastRevealPoint())
    }
    const syncScroll = () => setRevealed(readPastRevealPoint())

    syncViewport()
    window.addEventListener('scroll', syncScroll, { passive: true })
    window.addEventListener('resize', syncViewport)
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', syncViewport)
    }

    return () => {
      window.removeEventListener('scroll', syncScroll)
      window.removeEventListener('resize', syncViewport)
      if (typeof query.removeEventListener === 'function') {
        query.removeEventListener('change', syncViewport)
      }
    }
  }, [])

  if (pathname === '/app' || pathname === '/Noor') return null
  if (dismissed) return null
  if (desktop && !revealed) return null

  return (
    <aside className="app-download-widget" aria-label="تحميل تطبيق TECH VISION DZ">
      <span className="app-download-widget__icon" aria-hidden="true">
        <SmartphoneIcon />
      </span>
      <div className="app-download-widget__body">
        <p className="app-download-widget__title">تطبيق TECH VISION DZ للأندرويد</p>
        <p className="app-download-widget__version">الإصدار {appRelease.version}</p>
      </div>
      <ButtonLink to={appRelease.downloadUrl} size="sm" className="app-download-widget__cta">
        حمّل APK
      </ButtonLink>
      <button
        type="button"
        className="app-download-widget__dismiss"
        onClick={() => {
          persistDismissed()
          setDismissed(true)
        }}
        aria-label="إغلاق إشعار تحميل التطبيق"
        title="إغلاق"
      >
        <CloseIcon />
      </button>
    </aside>
  )
}

function SmartphoneIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <path d="M12 18h.01" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}