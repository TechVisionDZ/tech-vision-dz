import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { mainNav } from '../lib/nav'
import { useSite } from '../lib/site'
import { useAuth } from '../lib/auth-context'

interface MobileNavigationProps {
  open: boolean
  onClose: () => void
}

export function MobileNavigation({ open, onClose }: MobileNavigationProps) {
  const { loading, isAdmin } = useAuth()
  const { categories } = useSite()
  const showDashboard = !loading && isAdmin

  useEffect(() => {
    if (!open) {
      return
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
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

  return (
    <>
      <button
        type="button"
        className={`mobile-nav__backdrop${open ? ' is-open' : ''}`}
        aria-label="إغلاق قائمة التنقل"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <div id="mobile-nav" className={`mobile-nav${open ? ' is-open' : ''}`}>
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
      </div>
    </>
  )
}
