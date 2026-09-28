import { Outlet } from 'react-router-dom'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'
import { PrayerTimesWidget } from '../components/PrayerTimesWidget'
import { AppDownloadWidget } from '../components/AppDownloadWidget'
import { SiteVisitBeacon } from '../components/SiteVisitBeacon'
import { SiteProvider } from '../lib/useSiteSettings'

export function PublicLayout() {
  return (
    <SiteProvider>
      <a href="#main" className="skip-link">
        تخطَّ إلى المحتوى الرئيسي
      </a>
      <Header />
      <PrayerTimesWidget />
      <main id="main" className="page">
        <Outlet />
      </main>
      <Footer />
      <AppDownloadWidget />
      <SiteVisitBeacon />
    </SiteProvider>
  )
}
