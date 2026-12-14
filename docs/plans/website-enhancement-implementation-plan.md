# TECH VISION DZ — Website Enhancement Implementation Plan

**Date:** 2026-12-13
**Input:** `docs/audits/website-enhancement-audit.md`
**Scope:** footer OUR APPS, four registration countries, four OAuth providers, location-aware prayer times.
**Constraints:** additive only; no applied-migration edits; no new migration expected; no secrets; no git/deploy operations.

---

## 1. Placement decision (recorded before implementation)

| Surface | Decision | Rationale |
|---|---|---|
| Footer OUR APPS | Inside `.footer__social`, directly after the social-links block, so it is immediately below “Follow Us” in both column and stacked layouts | matches the requested position without changing the footer grid |
| Prayer times | Dedicated public page `/prayer-times`; links in the site menu (`mainNav`) and footer (`footerNav`) | the homepage/article grids are fixed editorial surfaces; a live network widget there risks CLS and clutter. A page has room for 5 prayers, countdown, methods, manual location and privacy note |
| OAuth buttons | Shared component rendered on **both** `/auth/login` and `/auth/register` | one visual/behavioural implementation, equal dimensions, one pending state |
| Registration countries | Extend the existing full ISO list by removing the four-code exclusion filter | profile editing already uses the full list, so both surfaces converge on the same dataset |

No homepage, header layout, article layout or admin layout is redesigned.

---

## 2. Work breakdown

### 2.1 Footer “OUR APPS”

**New:** `src/components/FooterApps.tsx`

- Data (module constant):
  - `noor` → `noorRelease.downloadUrl`, icon `/images/noor-app-icon-512.png`, landing `/Noor`
  - `tech-vision` → `appRelease.apkDownloadUrl`, icon `/images/app-icon-tech-vision-dz.png`, landing `/app`
  - `notey` → `noteyRelease.downloadUrl`, icon `/images/notey-app-icon-512.png`, landing `/Notey`
- Markup: section label `تطبيقاتنا · OUR APPS`, then a compact list of `<a href={downloadUrl} download>` items with the official icon, the app name and a small `APK` affordance.
- Each link: `aria-label="تحميل تطبيق <name> (APK)"`, `rel="noopener noreferrer"`, no `target` needed for a download but harmless; **never** `/go/release/*`.
- No analytics write and no JS redirect: the anchors hit the same public GitHub release URLs the landing pages use.
- Also expose `FOOTER_APPS` for the test to assert URLs.

**Modified:** `src/components/Footer.tsx` — render `<FooterApps />` after the `.footer__social-links` / empty state inside `.footer__social`.

**Modified:** `src/components/components.css` — add `.footer__apps`, `.footer__apps-title`, `.footer__apps-list`, `.footer__app`, `.footer__app-icon`, `.footer__app-name`, `.footer__app-tag`. Reuse `--radius-*`, `--space-*`, `--color-surface*`, `--glass-*`; logical properties only (`margin-inline`, `inset-inline`). Two-column on narrow footer width, one-row grid on wide; 40–44 px icons.

**New test:** `src/test/footer-apps.test.tsx`
- three links rendered with the exact public URLs;
- `download` attribute present;
- no href starts with `/go/release`;
- accessible names contain the app name and “تحميل”;
- official icon `src` values.

**Modified test:** `src/test/footer-trustpilot.test.tsx` remains unchanged (must still pass).

---

### 2.2 Four additional registration countries

**Modified:** `src/lib/countries.ts`
- delete `EXCLUDED_REGISTRATION_COUNTRIES` and the filter;
- clone each option before applying the Palestine display name (removes the cache mutation described in audit R1);
- keep `getRegistrationCountryOptions` signature and alphabetical sort;
- keep `ISO_COUNTRY_CODES` untouched (it already contains AE/MA/IL/EH).

**Modified:** `src/test/account-registration-validation.test.ts`
- replace the “excludes IL, AE, MA, EH” test with “includes AE, MA, IL, EH in every language, keeps PS localized, keeps the previous country set”;
- assert each of the four names is localized (`name !== code`, length > 2) for `ar`, `en`, `fr`, `ru`;
- assert `getCountryOptions('en')` is not mutated by a prior `getRegistrationCountryOptions('ar')` call (cache-isolation regression);
- assert cardinality is `ISO_COUNTRY_CODES.length` (nothing removed).

**No database change.** `profiles_country_code_check` already accepts every `[A-Z]{2}` code; `complete_user_registration` validates the same shape.

**No change** to `RegisterPage` markup: it already consumes `getRegistrationCountryOptions(lang)` and renders `filteredCountries`; `AccountOverviewPage` already consumes `getCountryOptions`. Both now expose the same set.

---

### 2.3 OAuth providers (GitHub, X/Twitter, VK, Facebook)

**Modified:** `src/lib/user-auth.ts`
- `export type SocialProvider = 'google' | 'github' | 'twitter' | 'custom:vk' | 'facebook'`
- `startOAuth(provider)` stays private; same `redirectTo: originPath('/auth/login')`.
- `export async function signInWithProvider(provider: SocialProvider)`.
- Keep `signInWithGoogle()` as a thin wrapper (backward compatibility + existing tests).
- Optional named wrappers are unnecessary; the component calls `signInWithProvider`.

**New:** `src/components/SocialAuthButtons.tsx`
- Props: `{ disabled?: boolean; onError: (message: string) => void; onPendingChange?: (provider: SocialProvider | null) => void }`.
- Renders five equal-size buttons (`button.button.button--secondary.auth-social` inside `.auth-social-grid`), each with an inline official brand mark:
  - Google multicolour G (existing paths),
  - GitHub mark (`currentColor`),
  - X mark (`currentColor`),
  - VK mark (`#0077FF`),
  - Facebook mark (`#1877F2`).
- Labels: `المتابعة باستخدام Google / GitHub / X / VK / Facebook`.
- One shared `pending` provider state: while any flow is pending, all buttons are disabled and `aria-busy`; the active label switches to `جاري التوجيه إلى <name>...`.
- On `result.error`, call `onError('تعذر الاتصال بمزوّد تسجيل الدخول. حاول مرة أخرى لاحقاً.')`; never surface provider internals or tokens.

**Modified:** `src/pages/auth/LoginPage.tsx`
- replace the Google-only block with `<SocialAuthButtons ... />`; pass `disabled={submitting || passkeyPending}`;
- add a `useEffect` that reads `error`, `error_code`, `error_description` from `location.search` (Supabase OAuth cancellation / provider denial), shows the same concise message, then removes those params with `navigate({ replace: true })` while preserving `from`;
- keep `socialPending` in the page (from `onPendingChange`) so the email/passkey buttons disable consistently.

**Modified:** `src/pages/auth/RegisterPage.tsx`
- render the same `<SocialAuthButtons />` under a divider (“أو”) above the email form, or below the submit button — chosen: under the form’s submit button and above the “لديك حساب بالفعل؟” switch, so the primary flow stays first and the social block never pushes fields below the fold on mobile;
- keep the existing email/OTP registration untouched. OAuth registrations complete the profile through the existing account-completion flow (`complete_registration` gate on `/account`), which already enforces 13+ age, gender, country, date of birth and avatar.

**Modified tests**
- `src/test/social-login.test.ts`: assert each provider id, including `custom:vk`, and that every call targets `${origin}/auth/login`.
- `src/test/login-page-social.test.tsx`: mock `signInWithProvider`; assert five buttons; assert pending disables all five; assert cancellation message; assert no Microsoft; keep error text.
- **New** `src/test/register-page-social.test.tsx`: five buttons on `/auth/register`, clicking one calls the provider, pending disables submission.
- **New** `src/test/oauth-callback-errors.test.tsx`: `?error=access_denied&error_description=…` renders the friendly Arabic error and cleans the query string.

**New doc:** `docs/guides/oauth-provider-configuration.md`
- repository-side changes (this plan) vs dashboard-side steps;
- callback URL `https://cjkfpnblatwnuqfwabwm.supabase.co/auth/v1/callback`;
- site redirect allowlist `https://techvisiondz.com/auth/login` (+ local dev);
- per provider: GitHub, X/Twitter (`twitter`), Facebook, Google (existing), VK as **custom OAuth2** `custom:vk` with VK endpoints, scopes, and the caveat that VK’s userinfo is non-standard and must be verified;
- account-linking guidance: keep “automatic linking” disabled so an unverified email never merges identities;
- MFA/age/deletion/RLS unchanged;
- explicit “not configured / not verified” status, no secrets committed, secret storage via the Supabase dashboard only.

---

### 2.4 Location-aware prayer times

#### 2.4.1 Worker geo endpoint

**Modified:** `src/worker.ts`
- `GeoRequest extends Request { cf?: { country?; city?; region?; latitude?; longitude?; timezone? } }`.
- `GET /geo` → `{ country, city, region, latitude, longitude, timezone }`; every field validated/normalized:
  - country via existing `normalizeCountryCode`,
  - city/region trimmed, length-capped, non-strings → `null`,
  - latitude ∈ [-90, 90], longitude ∈ [-180, 180], rounded to 3 decimals (~110 m),
  - timezone must be a trimmed IANA-looking string (`Area/City`, `UTC`), else `null`.
- Same privacy contract as `/country`: only `request.cf`, no headers, no cookies, no storage, `Cache-Control: no-store`, JSON only.
- Add `/prayer-times` to `EXACT_APP_PATHS`.

**New tests:** extend `src/test/country-worker.test.ts` or add `src/test/geo-worker.test.ts`
- `/geo` shape with full `cf`; missing `cf` → all nulls; invalid lat/lon/timezone → null;
- coordinate rounding;
- no `set-cookie`, no header reads (spy), no `import.meta.env`/`VITE_`/`supabase` in the worker source (existing assertion keeps holding);
- `/prayer-times` is a known app path and is not marked private noindex.

#### 2.4.2 Client data layer

**New:** `src/lib/geo.ts`
- `getVisitorGeo()` → typed `VisitorGeo` from `/geo`, `credentials: 'same-origin'`, 4 s `AbortController` timeout, fail → `null`. Never throws.

**New:** `src/lib/prayer-times.ts`
- Types: `PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'`, `CalculationMethod = 'MWL' | 'ISNA' | 'Egyptian' | 'UmmAlQura' | 'Karachi'`, `AsrSchool = 'standard' | 'hanafi'`, `PrayerTimesResult`.
- Method ids `{ MWL: 3, ISNA: 2, Egyptian: 5, UmmAlQura: 4, Karachi: 1 }`, school ids `{ standard: 0, hanafi: 1 }`.
- `getDatePartsInTimeZone(now, timeZone)` → `{ year, month, day }` using `formatToParts`.
- `zonedTimeToUtc({ year, month, day, hour, minute }, timeZone)` — offset lookup + one refinement pass; correct across DST transitions.
- `parseAladhanTimings(json)` → validated `{ fajr…isha }` strings (`HH:MM`), stripping ` (CET)`-style suffixes; rejects other keys/malformed values.
- `fetchPrayerTimes({ latitude, longitude, timeZone, date, method, school, signal })`:
  - URL `https://api.aladhan.com/v1/timings/{DD-MM-YYYY}` with `latitude`, `longitude`, `method`, `school`, `timezonestring`;
  - 10 s timeout via `AbortController`;
  - throws typed `PrayerTimesError` with `kind: 'timeout' | 'network' | 'http' | 'malformed'`.
- Cache:
  - key `prayer-times:v1:{lat3},{lon3}:{YYYY-MM-DD}:{method}:{school}:{tz}`;
  - `sessionStorage` JSON `{ timings, timeZone, fetchedAt }`, TTL 12 h, corrupted/denied storage falls back to an in-memory `Map`;
  - `readCachedPrayerTimes` / `writeCachedPrayerTimes` exported for tests.
- `buildPrayerEntries(timings, dateParts, timeZone)` → five entries with wall-clock label + UTC instant.
- `findNextPrayer(entries, tomorrowFajr, now)` → `{ key, at } | null`, plus `formatCountdown(ms)` → `HH:MM:SS`.

**New:** `src/lib/prayer-locations.ts`
- `PRAYER_CITIES`: ~25 entries covering the requested test regions:
  - Algeria (Africa/Algiers): Algiers, Oran, Constantine, Annaba, Sétif, Ouargla, Tamanrasset, Ghardaïa;
  - France (Europe/Paris): Paris, Marseille, Lyon, Toulouse, Lille;
  - Russia (Europe/Moscow): Moscow, Saint Petersburg, Kazan, Makhachkala;
  - plus Casablanca, Rabat, Tunis, Cairo, Dubai, Riyadh, Istanbul, London, Brussels, Montreal, Berlin.
- Each entry: `id`, `countryCode`, `timeZone`, `latitude`, `longitude`, `names: { ar; en; fr?; ru? }`, `countryNames` resolved from `Intl.DisplayNames` at render time.
- `cityName(city, language)` fallback chain `language → en`.
- `findCityByCountry(countryCode)` for the case where Cloudflare supplies a country but no coordinates.

**New:** `src/lib/prayer-i18n.ts`
- `PrayerStrings` for `ar`, `en`, `fr`, `ru`: title, eyebrow, date/timezone/country labels, city, detected/manual/GPS modes, “next prayer”, countdown units, five prayer labels (Fajr merged as “Fajr / Al-Fajr / As-Subh”), calculation method + five method names, Asr convention + standard/Hanafi, retry, loading, timeout/network/malformed errors, GPS denied/unavailable, choose city, auto location, privacy note, data source, “tomorrow”.

#### 2.4.3 Page and route

**New:** `src/pages/PrayerTimesPage.tsx`
- Language from `?lang=` via `resolveLegalLanguage` (ar default) + inline language links (`العربية · English · Français · Русский`) that preserve other params.
- Page wrapper sets `lang={htmlLang}` / `dir={htmlDir}` locally; chrome stays RTL.
- Data flow:
  1. read persisted preferences (`method`, `school`, manual city, mode) from `localStorage` (safe access);
  2. `getVisitorGeo()` (non-blocking, skeleton while pending);
  3. resolve target location: manual city → GPS coords+local tz → geo coords → geo country’s representative city → no location state (manual chooser prompt);
  4. fetch today’s times (cache first); when all prayers have passed, fetch tomorrow’s Fajr;
  5. render.
- UI:
  - header with city, country, localized full date, timezone chip;
  - next-prayer hero: name, time, `role="timer"` countdown updated every second (no `aria-live` spam);
  - five prayer cards in a responsive grid; next one highlighted; each shows the time in the target timezone;
  - controls card: location select (auto / each city / “use my location”), GPS button (`navigator.geolocation`, 10 s timeout, high accuracy off), method select, Asr select;
  - states: loading skeleton, error card with `retry`, “no location” card with city chooser, GPS-denied inline message;
  - footer note: astronomical calculation via AlAdhan + privacy line (“your coordinates are rounded; nothing is stored on our servers”).
- Accessibility: real `<select>`/`<button>` elements, labels tied with `htmlFor`, error `role="alert"`, loading `aria-busy`, focusable retry.
- No login gate, no Supabase call, no analytics write.

**Modified:** `src/App.tsx` — lazy route `<Route path="/prayer-times" element={<PrayerTimesPage />} />` inside `PublicLayout`.

**Modified:** `src/lib/nav.ts` — `mainNav` + `footerNav` entry `{ label: 'مواقيت الصلاة', to: '/prayer-times' }`.

**Modified:** `scripts/generate-sitemap.mjs` — `STATIC_ROUTES` entry `/prayer-times` (weekly, priority 0.5).

#### 2.4.4 Headers / CSP

**Modified:** `public/_headers`
- `connect-src` gains exactly `https://api.aladhan.com`;
- `Permissions-Policy` geolocation becomes `geolocation=(self)`; all other permissions stay denied.

**Modified:** `src/test/csp-security.test.ts`
- update the exact `connect-src` expectation;
- add an assertion that geolocation is `(self)` and never `*`;
- keep every other hardened assertion untouched.

#### 2.4.5 Prayer tests

**New:** `src/test/prayer-times.test.ts` (pure helpers)
- parse valid payload; strip ` (CET)`; reject malformed/HTTP error;
- `getDatePartsInTimeZone` at Paris midnight / UTC boundary;
- `zonedTimeToUtc` summer vs winter (DST) for `Europe/Paris`;
- `findNextPrayer` before Fajr, between prayers, after Isha → tomorrow Fajr;
- `formatCountdown` clamps negatives and pads;
- cache round-trip, TTL expiry, storage-throw fallback.

**New:** `src/test/prayer-times-page.test.tsx`
- mock `getVisitorGeo` + `fetch`:
  - Algeria (Africa/Algiers) IP result renders city/country, five entries, next prayer and countdown;
  - France and Russia manual selections render their timezone times;
  - method/school change triggers a new request with method/school ids;
  - API timeout → timeout message + retry re-requests;
  - `/geo` failure → manual chooser (no invented times);
  - GPS denial → inline message, page still usable;
  - locale switch renders en/fr/ru labels and `dir`;
  - no login CTA and no auth dependency.

**Modified:** `src/test/country-worker.test.ts` (or new geo test) as described in 2.4.1.

---

## 3. Implementation order

1. `countries.ts` + test update (smallest, unblocks registration data).
2. OAuth: `user-auth.ts` → `SocialAuthButtons` → login/register → tests → guide doc.
3. Footer apps: component → footer → CSS → test.
4. Prayer data layer: worker `/geo` → `geo.ts` → `prayer-times.ts` → `prayer-locations.ts` → `prayer-i18n.ts` → tests.
5. Prayer page + route + nav + sitemap + CSS.
6. Headers/CSP + CSP test.
7. Targeted tests after each step; then `tsc -b`, `npm run lint`, `npm run build`, full `npm test`.
8. Final report.

---

## 4. Verification commands

```powershell
npx tsc -b
npm run lint
npm test
npm run build
```

Targeted runs during development:

```powershell
npx vitest run src/test/account-registration-validation.test.ts
npx vitest run src/test/social-login.test.ts src/test/login-page-social.test.tsx src/test/register-page-social.test.tsx src/test/oauth-callback-errors.test.tsx
npx vitest run src/test/footer-apps.test.tsx src/test/footer-trustpilot.test.tsx
npx vitest run src/test/prayer-times.test.ts src/test/prayer-times-page.test.tsx src/test/country-worker.test.ts src/test/csp-security.test.ts
```

Build side effects expected: regenerated `public/sitemap.xml`, `public/sources.json`, video posters (unchanged content unless the DB/YouTube state moved). Pre-existing working-tree changes are preserved.

---

## 5. External configuration (not performed here)

| Item | Owner | Step |
|---|---|---|
| Google | operator | already configured (unchanged) |
| GitHub | operator | OAuth app → callback `…/auth/v1/callback` → enable `github` in Supabase |
| X/Twitter | operator | OAuth app → callback → enable `twitter` in Supabase |
| Facebook | operator | Meta app → callback → enable `facebook` in Supabase |
| VK | operator | VK app → create **custom OAuth2 provider** `vk` in Supabase (`custom:vk`) → endpoints/scopes as documented; verify userinfo mapping |
| Redirect allowlist | operator | `https://techvisiondz.com/auth/login`, local dev origin |
| Account linking | operator | disable automatic identity linking for unverified email |
| AlAdhan | none | public API, no key; requires the CSP origin shipped in this change |

No credential is requested, generated, printed or committed. Local tests use mocks; none of the four providers or the prayer API is claimed externally verified.

---

## 6. Acceptance criteria

- [ ] Footer shows OUR APPS directly below Follow Us with the three official icons, names, and working public APK links; no auth-gated link.
- [ ] Registration selector contains AE, MA, IL, EH with localized names in ar/en/fr/ru; no country removed; profile editing uses the same dataset; existing profiles untouched.
- [ ] Login and registration offer Google, GitHub, X, VK, Facebook with official marks, equal dimensions, accessible labels, pending/disabled states, Arabic errors, RTL/LTR; existing OAuth callback, redirect validation, session persistence, logout, MFA, age gate, admin exemption, deletion/grace, deleted-email rules and RLS unchanged.
- [ ] Prayer page works without login: local date, country, city, timezone, 5 entries, next prayer, live countdown; IP detection, manual city, optional GPS; 5 methods + 2 Asr conventions; correct tz/DST; 4 languages; light/dark; cached, non-blocking, graceful failure; no hardcoded times, no secrets.
- [ ] CSP gains only `https://api.aladhan.com`; geolocation limited to self; all other hardened headers unchanged.
- [ ] `npx tsc -b`, `npm run lint`, `npm test`, `npm run build` pass.
- [ ] No migration added or edited, no secret committed, no unrelated file touched, no git/deploy action.
