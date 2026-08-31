import { Link } from 'react-router-dom'
import { footerNav } from '../lib/nav'
import { useSite } from '../lib/site'
import { SocialIcon } from './SocialIcon'
import { BrandLogo } from './BrandLogo'

export function Footer() {
  const { settings, socialLinks, categories } = useSite()

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div className="footer__brand">
            <Link to="/" className="brand" aria-label={settings.site_name}>
              <BrandLogo
                siteName={settings.site_name}
                logoPath={settings.logo_path}
                logoDarkPath={settings.logo_dark_path}
              />
            </Link>
            {settings.tagline && (
              <p className="footer__tagline">{settings.tagline}</p>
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
