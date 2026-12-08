import { useCallback, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'
import { BottomNavigation } from '../components/BottomNavigation'
import { SiteMenu } from '../components/SiteMenu'
import { SiteVisitTracker } from '../components/SiteVisitTracker'
import { SiteProvider } from '../lib/useSiteSettings'

export function PublicLayout() {
  // One drawer serves both the header trigger and the phone bar's Categories
  // button, so the site never mounts two competing navigation panels.
  const [menuOpen, setMenuOpen] = useState(false)
  const openMenu = useCallback(() => setMenuOpen(true), [])
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  return (
    <SiteProvider>
      <SiteVisitTracker />
      <a href="#main" className="skip-link">
        تجاوز إلى المحتوى الرئيسي
      </a>
      <Header
        menuOpen={menuOpen}
        onOpenMenu={openMenu}
        onCloseMenu={closeMenu}
      />
      {/* Programmatic focus target for route changes (tabIndex -1 keeps it out
          of the tab order while still being focusable). */}
      <main id="main" className="page" tabIndex={-1}>
        <Outlet />
      </main>
      <BottomNavigation onOpenMenu={openMenu} />
      <Footer />
      <SiteMenu open={menuOpen} onClose={closeMenu} />
    </SiteProvider>
  )
}
