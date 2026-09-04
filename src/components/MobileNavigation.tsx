import { useEffect, useRef } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { mainNav } from '../lib/nav'
import { useSite } from '../lib/site'
import { useAuth } from '../lib/auth-context'

interface MobileNavigationProps {
  open: boolean
  onClose: () => void
}

export function MobileNavigation({ open, onClose }: MobileNavigationProps) {
  const { loading, session, isAdmin, signOut } = useAuth()
  const { categories } = useSite()
  const navigate = useNavigate()
  const panelRef = useRef<HTMLDivElement>(null)
  const showDashboard = !loading && isAdmin

  const displayName =
    (session?.user.user_metadata?.display_name as string | undefined)?.trim() ||
    'حسابي'

  useEffect(() => {
    if (!open) {
      return
    }

    // Move focus into the panel so keyboard users start inside the navigation.
    const panel = panelRef.current
    panel?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab' || !panel) {
        return
      }
      // Simple focus trap: keep Tab within the open panel.
      const focusable = panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      )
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

    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  function handleSignOut() {
    onClose()
    void signOut()
    navigate('/')
  }

  return (
    <>
      <button
        type="button"
        className={`mobile-nav__backdrop${open ? ' is-open' : ''}`}
        aria-label="إغلاق قائمة التنقل"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <div
        id="mobile-nav"
        ref={panelRef}
        tabIndex={-1}
        className={`mobile-nav${open ? ' is-open' : ''}`}
      >
        <nav className="mobile-nav__list" aria-label="قائمة الهاتف">
          {mainNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `mobile-nav__link${isActive ? ' mobile-nav__link--active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
          {categories.map((category) => (
            <NavLink
              key={category.id}
              to={`/category/${category.slug}`}
              onClick={onClose}
              className={({ isActive }) =>
                `mobile-nav__link${isActive ? ' mobile-nav__link--active' : ''}`
              }
            >
              {category.name}
            </NavLink>
          ))}
          {showDashboard && (
            <NavLink
              to="/admin"
              className="mobile-nav__link"
              onClick={onClose}
            >
              لوحة التحكم
            </NavLink>
          )}
        </nav>

        {!loading && (
          <div className="mobile-nav__auth">
            {session ? (
              <>
                <Link to="/account" className="mobile-nav__link" onClick={onClose}>
                  {displayName}
                </Link>
                <Link
                  to="/account/saved"
                  className="mobile-nav__link"
                  onClick={onClose}
                >
                  المقالات المحفوظة
                </Link>
                <Link
                  to="/account/security"
                  className="mobile-nav__link"
                  onClick={onClose}
                >
                  الأمان
                </Link>
                <button
                  type="button"
                  className="mobile-nav__link mobile-nav__link--button"
                  onClick={handleSignOut}
                >
                  تسجيل الخروج
                </button>
              </>
            ) : (
              <>
                <Link to="/auth/login" className="mobile-nav__link" onClick={onClose}>
                  تسجيل الدخول
                </Link>
                <Link
                  to="/auth/register"
                  className="mobile-nav__link"
                  onClick={onClose}
                >
                  حساب جديد
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </>
  )
}
