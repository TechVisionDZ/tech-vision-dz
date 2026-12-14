import { FOOTER_APPS } from '../lib/footer-apps'

export function FooterApps() {
  return (
    <div className="footer__apps">
      <span className="footer__label footer__apps-title">
        تطبيقاتنا · OUR APPS
      </span>
      <ul className="footer__apps-list">
        {FOOTER_APPS.map((app) => (
          <li key={app.id}>
            <a
              className="footer__app"
              href={app.downloadUrl}
              download
              rel="noopener noreferrer"
              aria-label={`تحميل تطبيق ${app.name} (APK)`}
            >
              <img
                className="footer__app-icon"
                src={app.icon}
                alt=""
                width={40}
                height={40}
                loading="lazy"
                decoding="async"
              />
              <span className="footer__app-text">
                <span className="footer__app-name">{app.name}</span>
                <span className="footer__app-tag">APK</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
