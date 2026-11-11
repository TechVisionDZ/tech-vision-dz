# Phase 15 — Final UX & Privacy Polish Report

Two fixes only: the Aladhan privacy disclosure and the desktop overlap of the sticky app-download
promo. Local work only — no commit, push, deploy, or backend operation.

## 1. Initial Git state

| | |
|---|---|
| Branch | `main` |
| HEAD | `7061c8a` (unchanged throughout) |
| Working tree before edits | 204 entries — 84 modified, 11 deleted, 109 untracked |
| Working tree after edits | 210 entries — 86 modified, 11 deleted, 113 untracked |

`src/pages/PrivacyPolicyPage.tsx` was already modified before this phase (Phase 9/10 privacy work);
`src/components/AppDownloadWidget.tsx` and `src/test/app-download-widget.test.tsx` were clean and became
newly modified during it, which is why the modified count moved from 84 to 86. The untracked count rose
by exactly four: the new test file, this report and the two screenshots. Every pre-existing
modification and untracked file is untouched.

## 2. Files changed

| File | Change |
|---|---|
| `src/pages/PrivacyPolicyPage.tsx` | One disclosure paragraph in the Arabic policy, one matching paragraph in the English policy |
| `src/components/AppDownloadWidget.tsx` | Desktop-only reveal gate (no CSS change) |
| `src/test/app-download-widget.test.tsx` | Four new tests for the reveal gate |
| `src/test/privacy-policy-aladhan-disclosure.test.tsx` | New test file (three tests) for the disclosure |

Screenshot: `phase15-news-1440-top.png` (desktop, page top). The desktop scrolled state has no
screenshot: the capture tooling available in this environment composites a frame without fixed
overlays on a scrolled page, so no valid image could be produced; that state is evidenced by DOM
geometry instead (see section 6 and `docs/phase-16-final-diff-review.md`).

## 3. Task A — Aladhan disclosure

Both policies already listed "Aladhan: مواقيت الصلاة / prayer times" in the third-party services
list. That line named the provider but said nothing about what the request actually sends, so a
paragraph was added to the end of that section in each language, immediately after the embedded-media
paragraph.

Added Arabic text (section **خدمات وموفّرو الطرف الثالث**):

> مواقيت الصلاة تُجلَب من خدمة Aladhan. يستخدم الطلب إحداثيات ثابتة مضبوطة في الموقع نفسه (مدينة
> البليدة)، ولا يقرأ موقعك الجغرافي من جهازك ولا يطلب منك إذن الوصول إلى الموقع. يُرسَل الطلب من
> متصفحك مباشرة إلى خادم Aladhan، الذي قد يطّلع على عنوان IP الخاص بك وعلى بيانات الطلب المعتادة مثل
> وقت الطلب ونوع المتصفح. الغرض من الطلب واحد فقط: جلب مواقيت الصلاة لليوم المعروض. تُحفظ المواقيت
> المستلمة في متصفحك لليوم نفسه، فلا يتكرر الطلب عادةً أكثر من مرة واحدة في اليوم. ولا يوفّر الموقع
> خيارًا لتعطيل هذا الطلب.

Added English text (section **Third-Party Services**):

> Prayer times come from the Aladhan service. The request uses fixed coordinates configured in the
> website itself (the city of Blida); it never reads your device's location and never asks you for
> location permission. Your browser sends the request directly to Aladhan's server, which may see your
> IP address and the usual request information, such as the request time and browser type. The request
> serves one purpose only: fetching the prayer times for the displayed day. The returned times are
> cached in your browser for that same day, so the request normally happens no more than once a day.
> The website does not offer a way to disable this request.

**Factual basis** (verified in source, not assumed):

| Claim | Evidence |
|---|---|
| Fixed coordinates, city of Blida | `src/lib/prayer-times.ts` — `PRAYER_LOCATION` constant: `latitude 36.4704`, `longitude 2.8277`, `city: 'Blida'` |
| No device location, no permission prompt | The request URL is built only from those constants (`latitude`, `longitude`, `method=19`, `school=0`, `timezonestring=Africa/Algiers`); no `navigator.geolocation` call exists anywhere in `src/` |
| Request goes from the visitor's browser to Aladhan | `fetchPrayerTimes()` calls `fetch()` in the browser; CSP `connect-src` lists `api.aladhan.com` |
| Provider may see IP and ordinary request metadata | Any browser-originated HTTPS request carries them; the policy says "may see", not a guarantee in either direction |
| Purpose is only prayer times | The response is parsed for Fajr/Dhuhr/Asr/Maghrib/Isha and nothing else |
| Cached for the same day, about once per day | `usePrayerTimes` reads `readCachedPrayerTimes()` keyed by `dateKey`; `fetchPrayerTimes` is skipped while today's cache exists |
| No way to disable it | The widget is rendered by `PublicLayout` on every public route with no opt-out flag |

Deliberately not claimed: retention periods, provider guarantees, contractual terms, a consent or
consent-bypass story, or that the provider receives no personal data. The prayer widget and its API
integration were not modified.

## 4. Task B — Promo overlap

### Root cause

`.app-download-widget` is a fixed overlay: `position: fixed; inset-inline-end: var(--space-4);
bottom: var(--space-4); max-inline-size: min(92vw, 26rem)`. The site is RTL, so `inset-inline-end`
resolves to the **left** edge — exactly where the homepage featured card begins.

At 1440px the content column is `--container-max: 74rem` (1184px) with `--container-pad: 2rem`, which
leaves roughly 128px of gutter on each side. A readable 26rem (416px) card cannot fit in a 128px
gutter, so while the widget was always visible it necessarily covered the featured card at rest. No
`bottom`/`inset` value can avoid that: the overlay is larger than the free space, and any offset large
enough to clear the card would push the promo off-screen.

### Fix

From 1024px up, the widget stays unmounted until the visitor has scrolled past the first screen
(`window.scrollY >= 160`, roughly the promo's own height plus its 1rem offset). Below that width it
renders immediately, exactly as before. Implementation in `src/components/AppDownloadWidget.tsx`:

- `DESKTOP_MEDIA_QUERY = '(min-width: 1024px)'` and `DESKTOP_REVEAL_SCROLL_Y = 160`, both commented.
- `readDesktopViewport()` / `readPastRevealPoint()` are pure, defensive helpers (no `window` → not
  desktop / revealed).
- One `useEffect` registers a passive `scroll` listener, a `resize` listener and the media-query
  `change` listener, and removes all three on cleanup. No polling, no observers, no timers.
- Render guard: `if (desktop && !revealed) return null`, after the existing `/app`, `/Noor` and
  dismissed guards, so dismissal and route exclusions keep priority.

No CSS was changed, no new dependency added, and the component's markup, CTA, version line, dismiss
button and `aria-label` are unchanged.

## 5. Tests and validation

| Check | Result |
|---|---|
| `npx tsc -b` | exit 0 |
| `npm run lint` | exit 0 |
| `npx vitest run app-download-widget / privacy-policy-aladhan-disclosure / legal-pages / app-privacy-page` | exit 0 — 4 files, 23 tests |

New tests: the widget stays hidden at the top of a desktop viewport; appears after scrolling; renders
immediately at phone/tablet widths; re-evaluates on resize. The disclosure tests assert the Arabic and
English paragraphs name Aladhan, Blida, fixed coordinates, the absence of device-location access, IP
and browser metadata, and that neither policy claims the provider receives no personal data. Existing
legal-page and app-privacy tests still pass unchanged.

`npm run build` was not run (its `prebuild` reads Supabase). No `dist-verify` build was needed.

## 6. Browser verification

Local Vite dev server on `http://localhost:5178` (restarted during the phase; currently listening as
PID 13276), driven through the Local browser panel.

| Check | Viewport | Result |
|---|---|---|
| Arabic policy contains the disclosure | 390, desktop | Present; "البليدة", "إحداثيات ثابتة", "لا يقرأ موقعك الجغرافي", "IP", "نوع المتصفح", "لا يوفّر الموقع خيارًا لتعطيل هذا الطلب" all found in the rendered text |
| English policy contains the disclosure | 390, 834 | Present; "Blida", "fixed coordinates", "never reads your device's location", "IP address", "browser type" all found |
| Policy pages: no horizontal overflow | 390, 834 | `scrollWidth − clientWidth` = 0 |
| Homepage / listing at page top, desktop | 1440 | Widget not rendered → nothing overlaps the featured card (`phase15-news-1440-top.png`) |
| Homepage after scrolling | 1440 | Widget renders — verified by DOM measurement, not by image: `.app-download-widget` present with `display: flex`, `visibility: visible`, `opacity: 1`, `z-index: 38`, rect 16×822 to 432×884 inside the 1440×900 viewport, at `scrollY` ≈ 700 and ≈ 1800 |
| Mobile | 390 | Widget renders immediately at the top; overflow 0 |
| Tablet | 834 | Widget renders immediately at the top; overflow 0 |
| Dismissal | 390 | Clicking the dismiss control sets `tvdz_app_dl_dismissed = "1"` and the widget disappears |
| Console | all | Clean; no React errors, no failed requests |

Harness caveat, stated for honesty: real wheel gestures (`preview_scroll`) and pointer clicks on
**inactive** tabs timed out or silently missed the element in this panel, so the scroll-reveal and
dismissal were exercised with a programmatic `window.scrollTo` followed by a read, and with a real
`.click()` on the resolved dismiss button — both of which run the same handlers a user triggers. The
unit tests cover the same paths deterministically.

## 7. Remaining limitations

- The 1024px breakpoint and the 160px reveal threshold were verified at 390, 834 and 1440 only; widths
  between 1024 and 1200 were not sampled.
- The reveal was not re-tested with a real trackpad gesture in a focused tab (harness limitation above).
- Dark theme was used throughout; light theme was not re-checked for the widget.
- The prayer request itself was not triggered or inspected beyond what Phase 14 recorded.

## 8. Safety confirmation

No Supabase connection, query, RPC, migration, Edge Function invocation, Firebase operation, database
write, release, tag, push, or deployment occurred in this phase. Only local file edits, a local Vite
dev server, and local test runs. No `git add`, `reset`, `clean`, `stash`, `checkout`, `restore`, or
`revert` was used; HEAD is still `7061c8a`.

## 9. Verdict

**PASS.** Both requested fixes are implemented, tested, and verified in the browser at the requested
viewports, with the limitations in section 7 disclosed.
