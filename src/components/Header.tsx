import { Link } from 'react-router-dom'
import { useSite } from '../lib/site'
import { ThemeToggle } from './ThemeToggle'
import { BrandLogo } from './BrandLogo'
import { UserActions } from './UserActions'
import { CloseIcon, MenuIcon, SearchIcon } from './NavIcons'

interface HeaderProps {
  menuOpen: boolean
  onOpenMenu: () => void
  onCloseMenu: () => void
}

// The masthead is a single clean row: the navigation trigger and the utility
// controls on the inline-start edge, the brand alone on the opposite edge.
// Every section and category lives in the drawer that the trigger opens (see
// SiteMenu), so nothing is clipped or scrolled here.
export function Header({ menuOpen, onOpenMenu, onCloseMenu }: HeaderProps) {
  const { settings } = useSite()

  return (
    <header className="header">
      <div className="container header__inner">
        <button
          type="button"
          className="header__menu-toggle"
          onClick={menuOpen ? onCloseMenu : onOpenMenu}
          aria-label={menuOpen ? 'إغلاق قائمة التنقل' : 'فتح قائمة التنقل'}
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          aria-haspopup="dialog"
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>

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
        </div>

        <Link to="/" className="brand" aria-label={settings.site_name}>
          <BrandLogo
            siteName={settings.site_name}
            logoPath="/images/logo-new.png"
            logoDarkPath="/images/logo-new-dark.png"
          />
        </Link>
      </div>
    </header>
  )
}
