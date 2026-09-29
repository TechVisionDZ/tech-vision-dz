import { useEffect, useState } from 'react'

// Bilingual announcement ticker. Shows one message at a time (Arabic and English
// together), holds it, then fades out and cycles to the next one forever.
//
// Two deliberate choices:
//   * `role="note"` (not aria-live/role="alert"): a polite live region would
//     re-announce every rotation, which is exactly the kind of interruption a
//     screen-reader user does not want. A note is reachable but silent.
//   * The containing band reserves a fixed height in CSS, and this component
//     only ever animates opacity/transform, so cycling can never shift layout.
const ANNOUNCEMENTS = [
  {
    ar: 'أصبح تحميل التطبيقات والبرامج متاحًا الآن مجانًا — بسرعة وسهولة.',
    en: 'Free apps and software downloads are now available — quick and easy.',
  },
  {
    ar: 'استمتع بتجربة تصفح سلسة وبدون إعلانات مزعجة.',
    en: 'Enjoy a smooth browsing experience with no intrusive ads.',
  },
  {
    ar: 'تطبيق Android متوفر الآن — تجربة نظيفة وآمنة وخالية من البرمجيات الضارة.',
    en: 'The Android app is now available — a clean and secure experience, free from malware.',
  },
] as const

const FADE_MS = 650
const HOLD_MS = 7000
const GAP_MS = 400

export function AnnouncementTicker() {
  const [index, setIndex] = useState(0)
  const [shown, setShown] = useState(false)

  // One timer chain per announcement, keyed on `index` so each cycle re-runs
  // from the top: fade in -> hold -> fade out -> brief gap -> next message.
  useEffect(() => {
    const timers = [
      window.setTimeout(() => setShown(true), FADE_MS),
      window.setTimeout(() => setShown(false), FADE_MS + HOLD_MS),
      window.setTimeout(
        () => setIndex((current) => (current + 1) % ANNOUNCEMENTS.length),
        FADE_MS + HOLD_MS + GAP_MS,
      ),
    ]
    return () => {
      for (const timer of timers) window.clearTimeout(timer)
    }
  }, [index])

  const announcement = ANNOUNCEMENTS[index]

  return (
    <aside className="announcement" role="note" aria-label="إعلانات الموقع">
      <div className="container announcement__inner">
        <p
          className={`announcement__text announcement__text--ar${
            shown ? ' is-visible' : ''
          }`}
          lang="ar"
          dir="rtl"
        >
          {announcement.ar}
        </p>
        <p
          className={`announcement__text announcement__text--en${
            shown ? ' is-visible' : ''
          }`}
          lang="en"
          dir="ltr"
        >
          {announcement.en}
        </p>
      </div>
    </aside>
  )
}
