import { Link, useLocation } from 'react-router-dom'
import {
  BookmarkIcon,
  HomeIcon,
  MenuIcon,
  SearchIcon,
} from './NavIcons'

interface BottomNavigationProps {
  onOpenMenu: () => void
}

// Phones get four practical destinations instead of a scrolling category list.
// Categories open the same drawer the header uses, so the full navigation is
// always one tap away and nothing is duplicated.
export function BottomNavigation({ onOpenMenu }: BottomNavigationProps) {
  const { pathname } = useLocation()

  function isActive(to: string) {
    return to === '/' ? pathname === '/' : pathname === to
  }

  const menuActive = pathname.startsWith('/category/')

  return (
    <nav className="bottom-nav" aria-label="التنقل السريع">
      <ul className="bottom-nav__list">
        <li className="bottom-nav__item">
          <Link
            to="/"
            className={`bottom-nav__link${
              isActive('/') ? ' bottom-nav__link--active' : ''
            }`}
            aria-current={isActive('/') ? 'page' : undefined}
          >
            <HomeIcon className="bottom-nav__icon" />
            <span className="bottom-nav__label">الرئيسية</span>
          </Link>
        </li>
        <li className="bottom-nav__item">
          <Link
            to="/search"
            className={`bottom-nav__link${
              isActive('/search') ? ' bottom-nav__link--active' : ''
            }`}
            aria-current={isActive('/search') ? 'page' : undefined}
          >
            <SearchIcon className="bottom-nav__icon" />
            <span className="bottom-nav__label">البحث</span>
          </Link>
        </li>
        <li className="bottom-nav__item">
          <Link
            to="/account/saved"
            className={`bottom-nav__link${
              isActive('/account/saved') ? ' bottom-nav__link--active' : ''
            }`}
            aria-current={isActive('/account/saved') ? 'page' : undefined}
          >
            <BookmarkIcon className="bottom-nav__icon" />
            <span className="bottom-nav__label">المحفوظات</span>
          </Link>
        </li>
        <li className="bottom-nav__item">
          <button
            type="button"
            className={`bottom-nav__link bottom-nav__link--button${
              menuActive ? ' bottom-nav__link--active' : ''
            }`}
            onClick={onOpenMenu}
            aria-haspopup="dialog"
            aria-controls="site-menu"
          >
            <MenuIcon className="bottom-nav__icon" />
            <span className="bottom-nav__label">التصنيفات</span>
          </button>
        </li>
      </ul>
    </nav>
  )
}
