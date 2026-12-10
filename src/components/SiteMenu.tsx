import { useEffect, useRef, type ReactNode } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { mainNav } from '../lib/nav'
import { NOOR_HOME_PATH } from '../lib/noor-routes'
import { NOTEY_HOME_PATH } from '../lib/notey-routes'
import { useSite } from '../lib/site'
import { useAuth } from '../lib/auth-context'
import {
  AppIcon,
  CloseIcon,
  DashboardIcon,
  HomeIcon,
  InfoIcon,
  MailIcon,
  NewsIcon,
  NoorIcon,
  NoteyIcon,
} from './NavIcons'

interface SiteMenuProps {
  open: boolean
  onClose: () => void
}

// Section icons for the fixed main navigation. Categories come from Supabase
// and carry no icon column, so they use the shared editorial marker instead of
// inventing per-category artwork.
const sectionIcons: Record<string, ReactNode> = {
  '/': <HomeIcon />,
  '/news': <NewsIcon />,
  '/app': <AppIcon />,
  [NOOR_HOME_PATH]: <NoorIcon />,
  [NOTEY_HOME_PATH]: <NoteyIcon />,
  '/about': <InfoIcon />,
  '/contact': <MailIcon />,
}

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

// One drawer for the whole site: every fixed section plus every category the
// backend currently publishes, so no destination is dropped. It slides in from
// the inline-start edge, which is the right side in Arabic and the left side in
// French/English, and closes from the button, the backdrop or Escape.
export function SiteMenu({ open, onClose }: SiteMenuProps) {
  const { loading, session, isAdmin, signOut } = useAuth()
  const { categories } = useSite()
  const panelRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const showDashboard = !loading && isAdmin

  const displayName =
    (session?.user.user_metadata?.display_name as string | undefined)?.trim() ||
    'حسابي'

  useEffect(() => {
    if (!open) {
      return
    }

    const panel = panelRef.current
    const previouslyFocused = document.activeElement as HTMLElement | null
    // Move focus into the dialog so keyboard and screen-reader users land on
    // the navigation instead of staying behind the backdrop.
    panel?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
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

    // Keep the page behind the drawer from scrolling while it is open.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [open, onClose])

  function handleSignOut() {
    onClose()
    void signOut()
    navigate('/')
  }

  return (
    <>
      <div
        className={`site-menu__backdrop${open ? ' is-open' : ''}`}
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        id="site-menu"
        ref={panelRef}
        tabIndex={-1}
        className={`site-menu${open ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="قائمة التنقل"
      >
        <div className="site-menu__head">
          <span className="site-menu__title">القائمة</span>
          <button
            type="button"
            className="site-menu__close"
            onClick={onClose}
            aria-label="إغلاق قائمة التنقل"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="site-menu__body">
          <nav className="site-menu__nav" aria-label="التنقل الرئيسي">
            <p className="site-menu__label">التنقل</p>
            {mainNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  `site-menu__link${isActive ? ' site-menu__link--active' : ''}`
                }
              >
                <span className="site-menu__icon" aria-hidden="true">
                  {sectionIcons[item.to] ?? <span className="site-menu__marker" />}
                </span>
                {item.label}
              </NavLink>
            ))}
            {showDashboard && (
              <NavLink
                to="/admin"
                onClick={onClose}
                className={({ isActive }) =>
                  `site-menu__link${isActive ? ' site-menu__link--active' : ''}`
                }
              >
                <span className="site-menu__icon" aria-hidden="true">
                  <DashboardIcon />
                </span>
                لوحة التحكم
              </NavLink>
            )}
          </nav>

          {categories.length > 0 && (
            <nav className="site-menu__nav" aria-label="التصنيفات">
              <p className="site-menu__label">التصنيفات</p>
              {categories.map((category) => (
                <NavLink
                  key={category.id}
                  to={`/category/${category.slug}`}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `site-menu__link site-menu__link--category${
                      isActive ? ' site-menu__link--active' : ''
                    }`
                  }
                >
                  <span className="site-menu__icon" aria-hidden="true">
                    <span className="site-menu__marker" />
                  </span>
                  {category.name}
                </NavLink>
              ))}
            </nav>
          )}

          {!loading && (
            <div className="site-menu__auth">
              {session ? (
                <>
                  <Link
                    to="/account"
                    className="site-menu__link"
                    onClick={onClose}
                  >
                    {displayName}
                  </Link>
                  <Link
                    to="/account/saved"
                    className="site-menu__link"
                    onClick={onClose}
                  >
                    المقالات المحفوظة
                  </Link>
                  <Link
                    to="/account/security"
                    className="site-menu__link"
                    onClick={onClose}
                  >
                    الأمان
                  </Link>
                  <button
                    type="button"
                    className="site-menu__link site-menu__link--button"
                    onClick={handleSignOut}
                  >
                    تسجيل الخروج
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/auth/login"
                    className="site-menu__link"
                    onClick={onClose}
                  >
                    تسجيل الدخول
                  </Link>
                  <Link
                    to="/auth/register"
                    className="site-menu__link"
                    onClick={onClose}
                  >
                    حساب جديد
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
