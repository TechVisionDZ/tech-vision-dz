import { NavLink } from 'react-router-dom'
import { mainNav } from '../lib/nav'
import { useAuth } from '../admin/lib/auth'

interface MobileNavigationProps {
  open: boolean
  onClose: () => void
}

export function MobileNavigation({ open, onClose }: MobileNavigationProps) {
  const { loading, isAdmin } = useAuth()
  const showDashboard = !loading && isAdmin
  return (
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
  )
}
