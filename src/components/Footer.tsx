import { Link, useLocation } from 'react-router-dom'
import { footerNav } from '../lib/nav'
import { useSite } from '../lib/site'
import { SocialIcon } from './SocialIcon'
import { BrandLogo } from './BrandLogo'
import { FooterApps } from './FooterApps'

// Official Trustpilot review page for the site. Kept as a fixed external link
// (no widget, script, or rating data) per the review-link integration scope.
const TRUSTPILOT_REVIEW_URL =
  'https://www.trustpilot.com/review/techvisiondz.com'

export function Footer() {
  const { settings, socialLinks, categories } = useSite()
  const { pathname } = useLocation()
  const isHomePage = pathname === '/'

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div className="footer__brand">
            <Link to="/" className="brand" aria-label={settings.site_name}>
              <BrandLogo
                siteName={settings.site_name}
                logoPath="/images/logo.png"
                logoDarkPath="/images/logo-dark.png"
              />
            </Link>
            {settings.tagline && (
              <p className="footer__tagline">{settings.tagline}</p>
            )}
            {!isHomePage && (
              <a
                href={TRUSTPILOT_REVIEW_URL}
                className="footer__trustpilot"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="شارك تجربتك على Trustpilot (يفتح في نافذة جديدة)"
              >
                <svg
                  className="footer__trustpilot-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M12 1.6l3.09 6.26 6.91 1-5 4.87 1.18 6.87L12 17.35 5.82 20.6 7 13.73l-5-4.87 6.91-1L12 1.6z" />
                </svg>
                <span>شارك تجربتك على Trustpilot</span>
              </a>
            )}
          </div>

          <nav className="footer__nav" aria-label="روابط الصفحة">
            {footerNav.map((item) => (
              <Link key={item.to} to={item.to} className="footer__link">
                {item.label}
              </Link>
            ))}
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/category/${category.slug}`}
                className="footer__link"
              >
                {category.name}
              </Link>
            ))}
          </nav>

          <div className="footer__social">
            <span className="footer__label">تابعنا</span>
            {socialLinks.length > 0 ? (
              <div className="footer__social-links">
                {socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer__social-link"
                    aria-label={link.platform}
                    title={link.platform}
                  >
                    <SocialIcon platform={link.platform} size={18} />
                  </a>
                ))}
              </div>
            ) : (
              <p className="footer__tagline">لا توجد روابط تواصل بعد</p>
            )}
            {!isHomePage && <FooterApps />}
          </div>
        </div>

        <div className="footer__bottom">
          <p>
            © {new Date().getFullYear()} {settings.site_name}. جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </footer>
  )
}
