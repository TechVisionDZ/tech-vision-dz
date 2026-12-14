# TECH VISION DZ — Website Enhancement Audit

**Date:** 2026-12-13
**Repository:** `TechVisionDZ/tech-vision-dz` (source of truth: `origin/main`)
**Scope:** four additive enhancements requested for the production site:

1. footer **OUR APPS** section,
2. four additional countries in the registration selector,
3. four additional Supabase OAuth providers (GitHub, X/Twitter, VK, Facebook),
4. a location-aware **prayer times** feature.

**Status:** audit complete. No code, migration or configuration has been changed at the time of writing. Implementation is described in `docs/plans/website-enhancement-implementation-plan.md`.

**Method:** read the actual implementation (not comments) for every surface the four features touch — components, pages, auth helpers, country data, release metadata, worker routing, security headers, CSP tests, registration RPC/constraints and existing Vitest coverage — plus the external provider/API documentation needed to describe the integration boundaries. Nothing was inferred from memory alone.

---

## 1. Baseline

### 1.1 Stack and build

| Item | Value |
|---|---|
| UI | React 19 + TypeScript + Vite 8, React Router 7 (`src/App.tsx` route table) |
| Styling | Tailwind CSS 4 + design tokens in `src/index.css`, primitives in `src/components/design-system.css`, shared components in `src/components/components.css`, pages in `src/pages/pages.css` |
| Backend | Supabase (Auth, Postgres + RLS, Storage) using only the publishable key |
| Hosting | Cloudflare Workers (`src/worker.ts`, `wrangler.jsonc`, static assets from `dist/`) |
| Languages | source `arq`, plus `ar`, `en`, `fr`, `ru` (`src/lib/locale.ts`) |
| Tests | Vitest + jsdom, 127 files in `src/test/` |

### 1.2 Working tree at audit time

`git status --short` shows pre-existing, unrelated work that must not be touched:

```
 M public/sources.json
?? docs/audits/TECH_VISION_DZ_PRODUCTION_READINESS.md
?? docs/audits/TECH_VISION_DZ_SUPABASE_BACKUP_RUNBOOK.md
?? docs/audits/TECH_VISION_DZ_SUPABASE_MIGRATION_RECONCILIATION.md
?? verification/
```

No migration, schema or credential is required for any of the four features except what is listed in §5. No applied migration will be edited; no new migration is expected (see §3.2).

---

## 2. Feature audit — footer “OUR APPS”

### 2.1 Current structure

`src/components/Footer.tsx` renders one `.footer__top` grid with three columns:

1. `.footer__brand` — logo, tagline, Trustpilot link;
2. `.footer__nav` — static `footerNav` links + published categories;
3. `.footer__social` — label “تابعنا” and `.footer__social-links` (icons from `SocialIcon`).

`.footer__bottom` carries the copyright. The requested section must sit **immediately below** the “Follow Us” icons, therefore inside the existing `.footer__social` column (or as a sibling directly after the social links block in that column). The latter keeps the column layout intact and guarantees the required position in both grid and stacked (mobile) layouts.

### 2.2 Official assets already present

`public/images/` already contains the official, in-use icons:

| App | Icon used by the existing landing page | Landing page |
|---|---|---|
| TECH VISION DZ | `app-icon-tech-vision-dz.png` | `/app` |
| NOOR | `noor-app-icon-512.png` (also `noor-icon-512.png`, `noor-icon.svg`) | `/Noor` |
| Notey | `notey-app-icon-512.png` (also `notey-logo.svg`) | `/Notey` |

No invented logo is needed; the footer must reuse these files.

### 2.3 Download destinations — public vs gated

| App | Public direct APK URL | Auth required? |
|---|---|---|
| TECH VISION DZ | `appRelease.apkDownloadUrl` → `https://github.com/TechVisionDZ/tech-vision-dz-android/releases/download/v1.3.3/app-release.apk` | No |
| NOOR | `noorRelease.downloadUrl` → `…/Noor/releases/latest/download/app-release.apk` | No |
| Notey | `noteyRelease.downloadUrl` / `releaseAssetUrl` → `…/notey/releases/download/v2.0.0/Notey-v2.0.0-release.apk` | No |

`/go/release/:appKey` (`AppReleaseRedirectPage`) is **session-gated** and must not be used from the footer. The direct GitHub release URLs above are already public and are the correct destinations for plain `<a download>` links, which also keeps APK downloads unauthenticated.

Landing pages record analytics (`recordAppDownload`) before redirecting. The footer will deliberately use plain anchors: it reuses the existing public destination without introducing a new analytics write path or a client-side redirect that could be blocked; the landing pages remain the analytics-bearing entry points.

### 2.4 Design and i18n constraints

- Footer chrome is Arabic/RTL by design: `usePageMeta` forces `document.documentElement.lang = 'ar'` and `dir = 'rtl'` for every page. The section therefore uses Arabic copy consistent with “تابعنا”, plus the literal English kicker **OUR APPS** requested.
- Brand names (NOOR, TECH VISION DZ, Notey) stay in their official Latin form.
- Tokens (`--radius-*`, `--space-*`, `--color-surface*`, `--glass-*`, `--shadow-*`) are already used by `.footer__social-link`; new classes must reuse them so light/dark and both directions work without new colour literals.

### 2.5 Test coverage present

`src/test/footer-trustpilot.test.tsx` renders `Footer` inside `MemoryRouter` and asserts the Trustpilot link. A new footer test can use the same harness to assert the three app links, their exact `href`, the `download` attribute and that no auth-gated `/go/release/` URL is used.

---

## 3. Feature audit — four additional registration countries

### 3.1 Current data and filtering

`src/lib/countries.ts`:

- `ISO_COUNTRY_CODES` already contains **AE, MA, IL, EH** (complete ISO 3166-1 alpha-2 set).
- `getCountryOptions(locale)` builds a cached array with names from `Intl.DisplayNames` and flag emoji.
- `EXCLUDED_REGISTRATION_COUNTRIES = ['IL', 'AE', 'MA', 'EH']` (line 68) removes exactly the four requested countries from the **registration** selector only.
- `getRegistrationCountryOptions(locale)` filters that list, then special-cases Palestine's display name.

Therefore the task is **additive**: remove the four codes from the exclusion filter. Nothing else in the dataset must be removed, renamed or reordered beyond the normal alphabetical sort.

### 3.2 Shared cache mutation bug

`getRegistrationCountryOptions` currently mutates the cached objects:

```ts
const psOpt = filtered.find((c) => c.code === 'PS') // object from getCountryOptions cache
if (psOpt) psOpt.name = psName                    // mutates the shared cache
```

Because `getCountryOptions` returns its cached array, this permanently overwrites `PS`'s name for the cached locale and leaks into `getCountryOptions` callers (profile editing). The fix is to clone the filtered entries before setting the Palestine label. This is required to satisfy “registration and profile editing use the same dataset” without cross-contamination.

### 3.3 Database

`supabase/migrations/0081_account_deletion_and_profile_fields.sql` adds `profiles.country_code` with:

```sql
check (country_code is null or country_code ~ '^[A-Z]{2}$')
```

`complete_user_registration` upper-cases and validates the value. AE/MA/IL/EH all match. **No migration is required**; no applied migration may be edited.

### 3.4 Existing tests that encode the old behaviour

`src/test/account-registration-validation.test.ts` asserts that the four codes are **absent** from `getRegistrationCountryOptions`. This test must be updated in the same change to assert the new requirement (present, localized, additive) — it is the only test that encodes the exclusion.

### 3.5 Localization

`Intl.DisplayNames` (Node 20+ full ICU, all modern browsers) supplies localized names for the four codes in `ar`, `en`, `fr`, `ru`; `arq` maps to `ar`. The plan verifies non-code names programmatically rather than hardcoding translations, so no locale-specific name table has to be invented or maintained.

---

## 4. Feature audit — four additional OAuth providers

### 4.1 Current auth flow

- `src/lib/user-auth.ts` exposes `SocialProvider = 'google'` and a single `signInWithGoogle()` built on `supabase.auth.signInWithOAuth({ provider, options: { redirectTo: originPath('/auth/login') } })`.
- The flow is supabase-js's default **implicit** flow (the client sets no `flowType`), so success tokens and provider errors can arrive in the URL fragment. There is **no** `/auth/callback` route: Supabase redirects back to `/auth/login`, and `AuthProvider` (`detectSessionInUrl` default in supabase-js) establishes the session; `LoginPage` then redirects via `resolveRedirectDestination` / `resolveLoginDestination`.
- `LoginPage` renders one Google button plus a passkey button, with `socialPending` / `error` state and a concise Arabic error. `RegisterPage` renders **no** social buttons.
- Admin exemption, MFA/AAL (`RequireAdmin` + `auth-aal.ts`), profile completion (`account_status` + `completeRegistrationProfile` from `AccountOverviewPage`), account deletion/grace period, deleted-email trigger and RLS are all provider-independent. OAuth users land on `/account` and complete the profile through the existing server-validated form.

### 4.2 Provider identifiers supported by the installed SDK

`node_modules/@supabase/auth-js` (2.112.4) `Provider` type includes:

```
apple, azure, bitbucket, discord, facebook, figma, github, gitlab, google,
kakao, keycloak, linkedin, linkedin_oidc, notion, slack, slack_oidc, spotify,
twitch, twitter, x, workos, zoom, fly, custom:<string>
```

Consequences:

- GitHub → `github`, Facebook → `facebook`, X/Twitter → `twitter` (the long-standing Supabase provider id; `x` also exists as an OAuth 2.0 id and can be switched by configuration only).
- **VK is not a built-in provider.** It must be created as a Supabase **custom OAuth2 provider** and called as `custom:vk` (free plan allows up to 3 custom providers). Provider credentials and endpoints live only in the Supabase dashboard; the client sends the identifier, never a secret.

### 4.3 Gaps found

1. No shared social-button component; adding four buttons ad hoc would duplicate markup and error handling across login/registration.
2. `LoginPage` does not read OAuth failure parameters (`error`, `error_description`) that Supabase appends when a provider denies/cancels, so a cancellation currently looks like a silent return to the login page.
3. Registration has no OAuth entry point.
4. There is no documentation separating repository changes from dashboard configuration.
5. Account auto-linking on an unverified email is a **Supabase project setting**, not client code; it must be documented and left disabled (never auto-merge). No code path merges identities.

Existing tests to keep/extend: `src/test/social-login.test.ts` (provider id + redirect + error propagation) and `src/test/login-page-social.test.tsx` (button rendering, pending state, error message, no Microsoft).

### 4.4 Credentials

No provider client id/secret will be requested, generated or committed. The four new providers cannot be called end-to-end until the Supabase dashboard and each provider’s developer console are configured; this audit does not claim they are operational.

---

## 5. Feature audit — location-aware prayer times

### 5.1 Existing capability

- No prayer-time code, route, API client or component exists anywhere in `src/`.
- `src/worker.ts` exposes **`/country` only** (`{ country }` from `request.cf.country`). It deliberately reads no headers, sets no cookies, stores nothing. Cloudflare also provides `cf.city`, `cf.latitude`, `cf.longitude`, `cf.timezone` in the same `request.cf` object — currently unused.
- `src/lib/country.ts` is the client wrapper for `/country` (used by app download analytics).
- `public/_headers` CSP: `connect-src 'self' https://cjkfpnblatwnuqfwabwm.supabase.co` and `Permissions-Policy: … geolocation=()`.
- Security tests assert the exact `connect-src` list and that `notifications=()` remains denied (`src/test/csp-security.test.ts`).
- The worker 404 gate uses `EXACT_APP_PATHS` / `APP_PATH_PREFIXES` (`src/test/country-worker.test.ts`); a new page must be added there or production returns a real 404.

### 5.2 Constraints derived from the requirement

| Requirement | Implication |
|---|---|
| No login | public route inside `PublicLayout` |
| IP-based detection | extend the existing Cloudflare worker with a co-located `/geo` JSON endpoint (country, city, coordinates, timezone) — not server location, no third-party IP lookup |
| Optional browser GPS | requires `Permissions-Policy: geolocation=(self)` (currently disabled) |
| Real calculation engine | use the AlAdhan prayer-times API (no secrets, documented methods/schools); no hardcoded times |
| Methods | MWL (3), ISNA (2), Egyptian (5), Umm al-Qura (4), Karachi (1) |
| Asr convention | `school=0` standard (Shafi) / `school=1` Hanafi |
| Timezone / DST | request `timezonestring`; render with `Intl.DateTimeFormat({ timeZone })`; convert wall-clock times to instants with a DST-correct zoned→UTC helper for the next-prayer countdown |
| Caching | `sessionStorage` keyed by coords/date/timezone/method/school, TTL-bounded; in-memory fallback when storage is unavailable |
| Non-blocking / graceful failure | data fetched in effects; loading, timeout/abort and error states with retry; page shell renders immediately |
| Privacy | coordinates rounded before sending; no cookies/identifiers; no client secret; worker reads only `request.cf` |
| 4 languages | `ar`, `en`, `fr`, `ru` via `?lang=` (same model as legal pages), page-local `lang`/`dir` because the chrome stays RTL |
| Next prayer + midnight | compute next instant; after Isha fetch the next day’s Fajr so the countdown never goes negative at midnight |

### 5.3 External API contract (AlAdhan v1)

`GET https://api.aladhan.com/v1/timings/{DD-MM-YYYY}?latitude=&longitude=&method=&school=&timezonestring=`

- `200` response shape: `data.timings` (`Fajr`, `Sunrise`, `Dhuhr`, `Asr`, `Maghrib`, `Isha`, … as `"HH:MM"` with an optional ` (TZ)` suffix) and `data.meta.timezone`.
- No API key. The origin must be added to CSP `connect-src`; otherwise the browser blocks the request.
- Failure modes to handle: network error, HTTP non-200, malformed payload, timeout (AbortController).

### 5.4 Placement decision (documented before implementation)

**Decision:** implement a dedicated public page at **`/prayer-times`** inside `PublicLayout`, and link it from `mainNav` (site menu drawer) and `footerNav`. Do **not** embed a live prayer widget in the homepage masthead or article pages: those layouts are conversion/editorial surfaces with fixed grids, and a second live-updating network widget there increases layout and CLS risk on the most-trafficked pages. A dedicated page gives room for the five prayers, countdown, method/school controls, manual location and privacy note, and keeps the homepage untouched.

Consequences: add the route to `src/App.tsx`, to `EXACT_APP_PATHS` in `src/worker.ts`, and to `STATIC_ROUTES` in `scripts/generate-sitemap.mjs`. No homepage or article layout change.

### 5.5 No database change

Prayer times are computed per request; the only persistence is optional client-side caching and the manual location/lang/method preferences in `localStorage`. No table, RPC, RLS policy or migration is needed.

### 5.6 Tests and risk areas

- Pure helpers: date-in-timezone, zoned→UTC (including a DST boundary in `Europe/Paris`), next-prayer selection across midnight, countdown formatting, payload validation, cache key composition/expiry.
- Page: geolocation/IP success, manual selection, method/school change, timeout + retry, GPS denial, RTL/LTR labels, no-login access.
- Worker: `/geo` shape, no header reads, no cookies, unknown/invalid values nulled; `/prayer-times` recognised as an app path.
- CSP: `connect-src` gains exactly `https://api.aladhan.com`; geolocation policy changes to `(self)`; existing hardened directives remain.
- The API cannot be exercised against the real network in unit tests; it will be mocked. Real API behaviour is “integration pending”, not “verified”.

---

## 6. Cross-cutting findings and risks

| # | Finding | Severity | Handling |
|---|---|---|---|
| R1 | `getRegistrationCountryOptions` mutates the shared country cache | Medium (data leak between surfaces) | clone before applying the Palestine label |
| R2 | Existing test asserts the four countries are excluded | Medium (test contradicts the new requirement) | update test in the same change |
| R3 | CSP `connect-src` blocks the prayer API | Medium (feature cannot work) | add one HTTPS origin; update the CSP test |
| R4 | `Permissions-Policy` disables geolocation | Medium (optional GPS impossible) | allow `self` only |
| R5 | Worker 404 gate would reject `/prayer-times` in production | High if missed | add exact path + test |
| R6 | `/geo` could leak more than `/country` | Medium (privacy) | same contract: `request.cf` only, no headers, no cookies, no store, rounded coordinates |
| R7 | VK is not a built-in Supabase provider | High for that button | `custom:vk`; document the exact dashboard configuration; button reports a clean error until configured |
| R8 | OAuth cancellation returns query parameters | Low | parse `error`/`error_description`, show a friendly message, clean the URL |
| R9 | `Intl.DisplayNames` output depends on ICU data | Low | verify with non-code localized names for all four codes; no hardcoded translations |
| R10 | Prayer API is a third-party runtime dependency | Medium | timeout, retry, cache, explicit error UI, no blocking render |
| R11 | Countdown across midnight / DST | Medium | next-day fetch + zoned→UTC helper, tested |
| R12 | Adding a dependency for calculations | — | not needed: use AlAdhan API; no new npm package |

---

## 7. What must not change

- Existing countries remain selectable; only four are added. No rename/reorder/duplicate.
- Google sign-in keeps working exactly as before; the OAuth redirect target stays `/auth/login`; OAuth callback/session/logout/MFA/age/admin/deletion logic is untouched.
- APK downloads remain public; the footer never points at the session-gated `/go/release/*`.
- No applied migration is edited; no migration is added for these features.
- RLS, grants and `SECURITY DEFINER` functions are untouched.
- No secret, client id or API key is committed or printed.
- Design tokens and visual identity are reused; no Fluent 2, no new vendor script.
- Unrelated legal/ownership documents and the pre-existing working-tree changes are left alone.
- No git commit/push/merge and no deployment in this task.

---

## 8. Verification boundaries (declared up front)

| Layer | What it proves |
|---|---|
| Unit/integration tests (Vitest) | provider identifiers, redirect target, cancellation/error UI, country presence/localization, footer URLs and download attributes, prayer payload parsing, timezone/DST conversion, next-prayer/midnight, cache, worker `/geo` contract, CSP text |
| Static checks | `tsc -b`, ESLint, production build (sitemap + OG + video thumbnails), full existing suite |
| Not verified here | real Google/GitHub/X/VK/Facebook round-trips (require dashboard credentials), real AlAdhan responses (mocked), real Cloudflare `request.cf` geo values, real browser geolocation prompt |

External configuration that remains the operator’s responsibility is listed in `docs/guides/oauth-provider-configuration.md`; no claim of “operational” will be made for providers that have not been exercised with real credentials.
