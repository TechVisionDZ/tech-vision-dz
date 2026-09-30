import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'
import { PrayerTimesWidget } from '../components/PrayerTimesWidget'
import { AppDownloadWidget } from '../components/AppDownloadWidget'
import { AnnouncementTicker } from '../components/AnnouncementTicker'
import { SiteVisitBeacon } from '../components/SiteVisitBeacon'
import { loadMonetagScript } from '../lib/monetag'
import { SiteProvider } from '../lib/useSiteSettings'

export function PublicLayout() {
  useEffect(() => {
    loadMonetagScript()
  }, [])

  return (
    <SiteProvider>
      <a href="#main" className="skip-link">
        تخطَّ إلى المحتوى الرئيسي
      </a>
      <Header />
      <AnnouncementTicker />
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
