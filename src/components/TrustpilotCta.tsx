import { Container } from './Container'

const TRUSTPILOT_REVIEW_URL = 'https://www.trustpilot.com/review/techvisiondz.com'

const COPY: Record<string, { title: string; body: string; cta: string }> = {
  arq: {
    title: 'رأيك يهمنا',
    body: 'جرّبت TECH VISION DZ؟ شارك تجربتك على Trustpilot وساعد الآخرين يكتشفونا.',
    cta: 'شارك تجربتك على Trustpilot',
  },
  ar: {
    title: 'رأيك يهمنا',
    body: 'هل جرّبت TECH VISION DZ؟ شارك تجربتك على Trustpilot وساعد الآخرين على اكتشافنا.',
    cta: 'شارك تجربتك على Trustpilot',
  },
  en: {
    title: 'Your feedback matters',
    body: 'Tried TECH VISION DZ? Share your experience on Trustpilot and help others discover us.',
    cta: 'Share your experience on Trustpilot',
  },
  fr: {
    title: 'Votre avis compte',
    body: 'Vous avez essayé TECH VISION DZ ? Partagez votre expérience sur Trustpilot et aidez les autres à nous découvrir.',
    cta: 'Partager votre avis sur Trustpilot',
  },
  ru: {
    title: 'Ваше мнение важно',
    body: 'Пользовались TECH VISION DZ? Поделитесь опытом на Trustpilot и помогите другим найти нас.',
    cta: 'Оставить отзыв на Trustpilot',
  },
}

export function TrustpilotCta({ lang }: { lang: string }) {
  const copy = COPY[lang] ?? COPY.ar

  return (
    <section className="page-section trustpilot-cta" aria-labelledby="trustpilot-cta-title">
      <Container>
        <div className="trustpilot-cta__card">
          <div className="trustpilot-cta__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" focusable="false">
              <path d="M12 1.6l3.09 6.26 6.91 1-5 4.87 1.18 6.87L12 17.35 5.82 20.6 7 13.73l-5-4.87 6.91-1L12 1.6z" />
            </svg>
          </div>
          <div className="trustpilot-cta__body">
            <h2 className="trustpilot-cta__title" id="trustpilot-cta-title">{copy.title}</h2>
            <p className="trustpilot-cta__text">{copy.body}</p>
          </div>
          <a
            className="button button--secondary trustpilot-cta__btn"
            href={TRUSTPILOT_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            {copy.cta}
          </a>
        </div>
      </Container>
    </section>
  )
}
