import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ButtonLink } from './Button'
import { appRelease } from '../lib/app-release'

const DISMISS_KEY = 'tvdz_app_dl_dismissed'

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

  if (pathname === '/app' || pathname === '/Noor') return null
  if (dismissed) return null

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