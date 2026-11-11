import { Outlet } from 'react-router-dom'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'
import { PrayerTimesWidget } from '../components/PrayerTimesWidget'
import { AppDownloadWidget } from '../components/AppDownloadWidget'
import { AnnouncementTicker } from '../components/AnnouncementTicker'
import { SiteProvider } from '../lib/useSiteSettings'

export function PublicLayout() {
  return (
    <SiteProvider>
      <a href="#main" className="skip-link">
        تخطَّ إلى المحتوى الرئيسي
      </a>
      <Header />
      <AnnouncementTicker />
      <PrayerTimesWidget />
      {/* Programmatic focus target for route changes (tabIndex -1 keeps it out
          of the tab order while still being focusable). */}
      <main id="main" className="page" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <AppDownloadWidget />
    </SiteProvider>
  )
}
