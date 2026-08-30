import { Link } from 'react-router-dom'
import { footerNav, socialLinks } from '../lib/nav'
import { site } from '../data/mock'

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div className="footer__brand">
            <Link to="/" className="brand" aria-label={site.name}>
              <img
                className="brand__logo brand__logo--light"
                src="/images/logo.png"
                alt="TECH VISION DZ"
                width={1023}
                height={522}
              />
              <img
                className="brand__logo brand__logo--dark"
                src="/images/logo-dark.png"
                alt=""
                aria-hidden="true"
              />
            </Link>
            <p className="footer__tagline">{site.tagline}</p>
          </div>

          <nav className="footer__nav" aria-label="روابط الصفحة">
            {footerNav.map((item) => (
              <Link key={item.to} to={item.to} className="footer__link">
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="footer__social">
            <span className="footer__label">تابعنا</span>
            <div className="footer__social-links">
              {socialLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.to}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer__social-link"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="footer__bottom">
          <p>
            © {new Date().getFullYear()} {site.name}. جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </footer>
  )
}
