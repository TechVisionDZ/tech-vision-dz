import { Outlet } from 'react-router-dom'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'
import { SiteProvider } from '../lib/useSiteSettings'

export function PublicLayout() {
  return (
    <SiteProvider>
      <a href="#main" className="skip-link">
        تخطَّ إلى المحتوى الرئيسي
      </a>
      <Header />
      <main id="main" className="page">
        <Outlet />
      </main>
      <Footer />
    </SiteProvider>
  )
}
