// Static Adsterra referral banner (300x250 PNG behind a plain <a>).
// Intentionally script-free: no Adsterra JS, no MultiTag, no popunder/IVT.
const REFERRAL_URL = 'https://beta.publishers.adsterra.com/referral/KLasZx1DeD'
const BANNER_IMAGE_SRC =
  'https://landings-cdn.adsterratech.com/referralBanners/png/300%20x%20250%20px.png'

export function AdsterraReferralBanner() {
  return (
    <div className="adsterra-referral-banner">
      <a
        className="adsterra-referral-banner__link"
        href={REFERRAL_URL}
        rel="nofollow"
      >
        <img
          className="adsterra-referral-banner__image"
          src={BANNER_IMAGE_SRC}
          alt="banner"
          width={300}
          height={250}
          loading="lazy"
          decoding="async"
        />
      </a>
    </div>
  )
}
