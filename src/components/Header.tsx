import { NavLink, Link } from 'react-router-dom'
import { useState } from 'react'
import { mainNav } from '../lib/nav'
import { useSite } from '../lib/site'
import { useAuth } from '../lib/auth-context'
import { ThemeToggle } from './ThemeToggle'
import { MobileNavigation } from './MobileNavigation'
import { BrandLogo } from './BrandLogo'
import { FennecMascot } from './FennecMascot'
import { UserActions } from './UserActions'

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { loading, isAdmin } = useAuth()
  const { settings, categories } = useSite()
  const showDashboard = !loading && isAdmin

  return (
    <>
      <header className="header">
        <div className="container header__inner">
          <Link to="/" className="brand" aria-label={settings.site_name}>
            <FennecMascot />
            <BrandLogo
              siteName={settings.site_name}
              logoPath={settings.logo_path}
              logoDarkPath={settings.logo_dark_path}
            />
          </Link>

          <div className="header__actions">
            <Link
              to="/search"
              className="header__search"
              aria-label="البحث"
              title="البحث"
            >
              <SearchIcon />
            </Link>
            <ThemeToggle />
            <UserActions />
            <button
              type="button"
              className="header__menu-toggle"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="فتح قائمة التنقل"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
            >
              {mobileOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        <MobileNavigation
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />
      </header>

      <div className="header__channels">
        <div className="container header__channels-inner">
          <nav className="header__nav" aria-label="التنقل الرئيسي">
            {mainNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `header__link${isActive ? ' header__link--active' : ''}`
                }
                end={item.to === '/'}
              >
                {item.label}
              </NavLink>
            ))}
            {categories.map((category) => (
              <NavLink
                key={category.id}
                to={`/category/${category.slug}`}
                className={({ isActive }) =>
                  `header__link${isActive ? ' header__link--active' : ''}`
                }
              >
                {category.name}
              </NavLink>
            ))}
            {showDashboard && (
              <NavLink to="/admin" className="header__link">
                لوحة التحكم
              </NavLink>
            )}
          </nav>
        </div>
      </div>
    </>
  )
}

function SearchIcon() {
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
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      width="22"
      height="22"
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
