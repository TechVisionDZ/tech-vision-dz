# TECH VISION DZ — Website Enhancement Implementation Report

Date: 2026-12-13
Scope: footer "OUR APPS", four additional registration countries, four additional OAuth
providers, and location-aware prayer times.
Status: implemented and verified locally. Nothing was committed, pushed, merged or
deployed. No Supabase migration was added or edited. No credential was requested,
entered, printed or stored.

Companion documents:

- `docs/audits/website-enhancement-audit.md`
- `docs/plans/website-enhancement-implementation-plan.md`
- `docs/guides/oauth-provider-configuration.md`

---

## 1. Summary

| Feature | Status | Notes |
|---|---|---|
| Footer "OUR APPS" | Done | Three official apps, official in-site icons, public APK URLs, placed directly below "Follow Us". |
| Four registration countries | Done | AE, MA, IL, EH added with ar/en/fr/ru names and flags; no country removed or reordered; profile editing shares the same dataset. |
| Four OAuth providers | Done in the repository | GitHub, X/Twitter, VK (custom OAuth2) and Facebook wired through Supabase OAuth. Providers are **not** operational until an operator configures them in the Supabase dashboard; see the OAuth guide. |
| Location-aware prayer times | Done | New public `/prayer-times` page, no login, IP/city/GPS location, five calculation methods, two Asr conventions, DST-correct timezone handling, four languages, caching and graceful failure. |

---

## 2. Footer "OUR APPS"

- `src/components/FooterApps.tsx` renders the section; `src/components/Footer.tsx`
  mounts it inside `.footer__social`, immediately after the social-links block, so it
  sits directly below "Follow Us".
- `src/lib/footer-apps.ts` holds `FOOTER_APPS` and the public download URLs:
  - NOOR → `noorRelease.downloadUrl`
  - TECH VISION DZ → `appRelease.apkDownloadUrl`
  - Notey → `noteyRelease.downloadUrl`
- Links use plain `<a href download>` to GitHub release assets. They never use the
  session-gated `/go/release/:app` redirect, so APKs stay public and unauthenticated.
- Icons are the existing site assets (`/images/noor-app-icon-512.png`,
  `/images/app-icon-tech-vision-dz.png`, `/images/notey-app-icon-512.png`); no logo was
  invented.
- `.footer__apps*` styles in `src/components/components.css` reuse the design tokens,
  work in RTL and LTR and in light/dark, and collapse each app to an icon + name + "APK"
  label on narrow screens.

Tests: `src/test/footer-apps.test.tsx` (three apps in order, exact public URLs,
`download` attribute, no `/go/release/`, official icon paths, label present).

---

## 3. Four additional registration countries

- `src/lib/countries.ts`:
  - removed `EXCLUDED_REGISTRATION_COUNTRIES` and its filter;
  - cloned the option list before applying the Palestine label, which removes the
    pre-existing shared-cache mutation that could leak a rewritten name into profile
    editing.
- AE, MA, IL and EH come from the existing ISO dataset with localized names for `ar`,
  `en`, `fr` and `ru` and correct flag emoji. Registration and profile editing both read
  `getCountryOptions` / `getRegistrationCountryOptions`, so they share one dataset.
- Existing users are untouched: no write, backfill or migration is involved. The
  database constraint is `^[A-Z]{2}$`, which already accepts all four codes, so no
  migration was needed or created.

Tests: `src/test/account-registration-validation.test.ts` asserts the four codes are
present and localized, that the option count equals `ISO_COUNTRY_CODES.length`, and that
repeated calls do not mutate the cached list.

---

## 4. OAuth providers (GitHub, X/Twitter, VK, Facebook)

Repository changes:

- `src/lib/user-auth.ts`: `SocialProvider = 'google' | 'github' | 'twitter' |
  'custom:vk' | 'facebook'` and `signInWithProvider(provider)`;
  `signInWithGoogle()` remains as a wrapper, so existing call sites keep working.
- `src/components/SocialAuthButtons.tsx`: one shared button set with official marks
  (Google, GitHub, X, VK, Facebook), equal sizing via `.auth-social-grid`, accessible
  Arabic labels, per-provider pending text, all buttons disabled while any flow starts,
  and Arabic errors when the provider fails or cannot be reached.
- `src/pages/auth/LoginPage.tsx` and `src/pages/auth/RegisterPage.tsx` render the same
  component. Registration disables the form submit while an OAuth flow is pending.
- The login page seeds an Arabic message from Supabase's `error` / `error_code` /
  `error_description` / `error_uri` callback parameters (query string or URL fragment) on
  first render and then removes them from the URL without a state-setting effect.
- Unchanged by design: Supabase OAuth callback to `/auth/login` (implicit flow, the
  supabase-js default), redirect validation, session persistence, logout, profile
  completion, age validation, admin exemption, account deletion/grace period,
  deleted-email restrictions and RLS. No automatic linking of unverified emails was
  added; operators must keep Supabase automatic linking disabled.

Tests: `src/test/social-login.test.ts`, `src/test/login-page-social.test.tsx`,
`src/test/register-page-social.test.tsx` (provider ids, redirect target, five buttons,
shared pending state, cancellation cleanup, no Microsoft button).

External configuration is documented in `docs/guides/oauth-provider-configuration.md`,
which separates repository changes from dashboard steps and records the verification
status per provider. **No provider is claimed to be operational**: all provider flows
were exercised with mocks only.

---

## 5. Location-aware prayer times

### 5.1 Placement and routing

A dedicated public page at `/prayer-times`, linked from `mainNav` and `footerNav`
(`src/lib/nav.ts`), lazily routed in `src/App.tsx`, allowlisted in the Worker's
`EXACT_APP_PATHS`, and added to `STATIC_ROUTES` in `scripts/generate-sitemap.mjs`. The
sitemap regenerated during the build contains the URL.

### 5.2 Data and calculation

- `src/worker.ts` exposes `GET /geo`, built only from `request.cf`
  (`country`, `city`, `region`, `latitude`, `longitude`, `timezone`). Coordinates are
  rounded to three decimals; the endpoint reads no headers, sets no cookies and stores
  nothing. `buildVisitorGeo` is exported for tests.
- `src/lib/geo.ts` calls `/geo` with a 4 s abort timeout and never throws; any failure
  becomes an empty result so manual selection still works.
- `src/lib/prayer-times.ts`:
  - requests `https://api.aladhan.com/v1/timings/{DD-MM-YYYY}` with coordinates,
    `method`, `school` and `timezonestring`; the API is keyless, so no client secret
    exists;
  - validates every one of the five times and rejects malformed payloads with a typed
    `PrayerTimesError` (`timeout`, `aborted`, `network`, `http`, `malformed`);
  - converts wall-clock times to instants through `Intl`, so daylight-saving transitions
    come from the browser timezone database rather than fixed offsets;
  - caches successful responses in `sessionStorage` (with an in-memory fallback) keyed by
    rounded coordinates, date, timezone, method and school, with a 12-hour TTL.
- `src/lib/prayer-locations.ts` provides a curated city list (Algeria, France, Russia,
  Morocco, Tunisia, Egypt, UAE, Saudi Arabia, Turkey, UK, Belgium, Canada, Germany) with
  coordinates and timezones, plus `Intl.DisplayNames` country names.
- `src/lib/prayer-i18n.ts` holds all copy for `ar`, `en`, `fr` and `ru`, including the
  five prayer names (Fajr/Al-Fajr/As-Subh as one entry), methods and Asr conventions.
- `src/pages/PrayerTimesPage.tsx`:
  - works without login and never calls Supabase;
  - shows the local date, detected country, city or approximate location, timezone, the
    five prayer cards, the next prayer and a live `role="timer"` countdown;
  - offers auto (IP), optional browser GPS, and manual city selection; denied or
    unavailable GPS falls back to auto with a localized explanation;
  - exposes MWL, ISNA, Egyptian, Umm al-Qura, Karachi plus Standard/Hanafi Asr;
  - persists only method, school and location choice in `localStorage`;
  - reloads when the local calendar day changes (midnight) and derives the visible state
    from the request key, so a city or method change never flashes the previous
    location's times;
  - renders light/dark through the shared tokens and sets its own `lang`/`dir` from
    `?lang=`, with the language tabs provided by `PageLanguageNav`.

### 5.3 Headers and privacy

`public/_headers` changed in exactly two ways:

- `connect-src` gains `https://api.aladhan.com` and nothing else;
- `Permissions-Policy` becomes `geolocation=(self)` so the optional GPS button can
  prompt for this origin only.

Every other security header is unchanged. `src/test/csp-security.test.ts` was updated in
the same change and still asserts the full policy, including that no wildcard geolocation
is allowed.

Tests: `src/test/prayer-times.test.ts` (payload validation, timezone/DST conversion, next
prayer, countdown, cache TTL and fallbacks, API URL, typed errors),
`src/test/prayer-times-page.test.tsx` (no login gate, five prayers, countdown, manual
city, method/school, timeout + retry, failed geolocation lookup, denied GPS, English LTR,
ar/fr/ru labels), `src/test/geo-worker.test.ts` and `src/test/country-worker.test.ts`
(Worker contract, coordinate rounding, no headers/cookies/storage).

---

## 6. Files

Added:

```text
src/components/FooterApps.tsx
src/components/SocialAuthButtons.tsx
src/lib/footer-apps.ts
src/lib/geo.ts
src/lib/prayer-i18n.ts
src/lib/prayer-locations.ts
src/lib/prayer-times.ts
src/pages/PrayerTimesPage.tsx
src/test/footer-apps.test.tsx
src/test/geo-worker.test.ts
src/test/prayer-times-page.test.tsx
src/test/prayer-times.test.ts
src/test/register-page-social.test.tsx
docs/guides/oauth-provider-configuration.md
docs/audits/website-enhancement-audit.md
docs/plans/website-enhancement-implementation-plan.md
docs/reports/website-enhancement-implementation-report.md
```

Modified:

```text
public/_headers
public/sitemap.xml            (regenerated by the build)
scripts/generate-sitemap.mjs
src/App.tsx
src/components/Footer.tsx
src/components/components.css
src/lib/countries.ts
src/lib/nav.ts
src/lib/user-auth.ts
src/pages/auth/LoginPage.tsx
src/pages/auth/RegisterPage.tsx
src/pages/pages.css
src/test/account-registration-validation.test.ts
src/test/csp-security.test.ts
src/test/login-page-social.test.tsx
src/test/social-login.test.ts
src/worker.ts
```

Pre-existing working-tree changes (`public/sources.json`, the three
`docs/audits/TECH_VISION_DZ_*` files, `verification/`) were left untouched.

---

## 7. Verification

### 7.1 Commands

| Command | Result |
|---|---|
| `npx tsc -b` | Pass |
| `npm run lint` | Pass (0 errors, 0 warnings) |
| `npm test -- --pool=threads` | See 7.2 |
| `npm run build` | Pass; `PrayerTimesPage` chunk emitted, sitemap and OG pages regenerated |

`--pool=threads` is used because the default forks pool intermittently times out on this
machine.

### 7.2 Test evidence

- Targeted runs (countries, OAuth, footer, prayer, Worker, CSP) pass.
- Final full suite: **140 files / 1487 tests pass** (`npm test -- --pool=threads`, 143.06 s).
- The final audit added one test for OAuth callback errors arriving in the URL fragment; both
  query-string and fragment cleanup tests pass.
- An intermediate full run timed out in `removed-integrations.test.ts` (5 s limit) while the
  suite reported 219 s setup / 1187 s environment under heavy load. The file passes in
  isolation (6/6, scanner 1.2 s) and in the final full run; see §10.3. No test timeout was
  changed or suppressed.
- Earlier, two lazy-route tests (`noor-routes`, `notey-routes`) timed out once under load,
  passed in isolation, and pass in the final run. Unrelated to these changes.

### 7.3 Scenario matrix

| Scenario | Status |
|---|---|
| Footer lists three apps and downloads without login | Locally tested (component tests) |
| AE/MA/IL/EH present, localized, profile shares dataset | Locally tested |
| Five provider buttons, provider ids and redirect, pending/disabled, error, cancellation (query and fragment) | Locally tested with mocks |
| Real OAuth round-trip for GitHub/X/VK/Facebook (including cancellation and invalid callback) | **Not integration tested** — needs dashboard credentials; not claimed working |
| Google flow unchanged | Code path preserved (wrapper); not re-tested against a live provider |
| Prayer page without login, five prayers, next prayer + countdown | Locally tested |
| IP geolocation, manual city, optional GPS, denied GPS | Locally tested; `/geo` returns empty locally and falls back to manual selection |
| Algeria, France, Russia city/timezone selection | Locally tested |
| DST transition (Europe/Paris spring-forward) | Unit tested |
| API timeout / network / HTTP / malformed payload | Unit tested; page shows a localized message and retry |
| Midnight rollover | Logic covered by the date-keyed effect; not clock-simulated end-to-end |
| Four languages and RTL/LTR | Locally tested |
| VPN / wrong IP country | Not integration tested; `/geo` only reflects Cloudflare's `request.cf` in production |
| Live AlAdhan availability and accuracy | **Externally unverified**; no live call was asserted as success |

### 7.4 Build side effects

`public/sitemap.xml` changed because the new route was added; the build also regenerated
OG pages. Existing pre-build warnings about articles without cover media are unchanged
and unrelated.

---

## 8. Constraints respected

- No commit, push, merge, deploy or worktree action.
- No Supabase migration created, edited, deleted or renamed.
- No secret, key or credential added; `/geo` needs none and AlAdhan is keyless.
- No RLS, auth-session, deletion/grace-period or deleted-email rule weakened.
- No Fluent 2 package, token or compatibility layer introduced.
- No country removed, renamed or reordered.
- No unrelated legal/ownership document touched.
- APK downloads remain public and unauthenticated.
- Prayer times are calculated from coordinates, date and settings; none are hardcoded.

---

## 9. Follow-ups (outside this change)

1. Configure the four OAuth apps in the Supabase dashboard and verify each provider once
   with real credentials, following `docs/guides/oauth-provider-configuration.md`.
2. Keep Supabase automatic identity linking disabled for unverified emails.
3. Deploy only with explicit authorization; the new CSP origin and `_headers` policy take
   effect on the next deployment.
4. Optionally reconcile the two lazy-route tests with their own longer/wait-safe timeout if
   full-suite flakiness recurs on slow machines.

---

## 10. Final pre-commit security and regression audit (2026-12-14)

Independent review of every modified and newly added file, the complete working-tree diff,
authentication, the Worker geolocation endpoint, the AlAdhan integration, APK links, the
country dataset, CSP changes, and the regression-sensitive areas listed in the audit brief.

### 10.1 Security findings

- **No secrets or credentials.** No service-role key, provider secret, token or private key
  was added. OAuth credentials are dashboard-only; AlAdhan is keyless; `/geo` needs none.
  A targeted scan of every feature file found none of the removed-integration domains or
  `service_role`/secret patterns.
- **OAuth redirect safety.** Every provider starts with the fixed redirect
  `<site origin>/auth/login`. No user-controlled redirect target is accepted. Callback
  errors are rendered as one static Arabic message; provider-supplied text, tokens and
  internal details are never reflected. The error parameters are removed from the URL.
- **OAuth callback correction made during this audit.** The installed
  `@supabase/auth-js` (2.112.4) defaults to `flowType: 'implicit'`, not PKCE as earlier
  documents stated. The login page now detects and clears OAuth errors from **both** the
  query string and the URL fragment, and the guide, audit, plan and code comment were
  corrected. The client auth options were deliberately **not** changed, so existing email
  confirmation, password recovery, password login and passkey flows are unaffected. Moving
  to PKCE would also require coordinating the Supabase email templates and remains out of
  scope.
- **No identity merging.** No code path links two identities. Supabase automatic linking
  for unverified emails must remain disabled in the dashboard.
- **Supabase session/auth architecture unchanged.** `src/lib/supabase/client.ts`,
  `AuthProvider`, `auth-aal.ts`, RLS policies and migrations were not modified.
- **`/geo` privacy.** Reads only `request.cf`; never reads headers, IP fields, user agent or
  referrer; sets no cookies; stores nothing. Coordinates are rounded to three decimals
  (~110 m), the response is `Cache-Control: no-store` with `nosniff`, and a failed or slow
  lookup returns an empty result so manual selection still works.
- **AlAdhan data path.** Keyless HTTPS call with `credentials: 'omit'`; every returned time
  is validated; a 10 s abort and typed errors drive a localized retry. Cached for 12 h
  locally, keyed by rounded coordinates, date, timezone, method and Asr convention. No
  prayer time is hardcoded. The page discloses the third-party calculation source and that
  coordinates are sent for calculation.
- **CSP and permissions.** The only new external origin is `https://api.aladhan.com` in
  `connect-src`. `Permissions-Policy` allows `geolocation=(self)` only; every other policy
  remains denied, with no wildcard. `csp-security.test.ts` asserts the exact lists.
- **Public APK links.** All three footer links are official GitHub release assets, public
  and unauthenticated: NOOR `v1.5.0/app-release.apk`, TECH VISION DZ
  `v1.3.3/app-release.apk`, Notey `v2.0.0/Notey-v2.0.0-release.apk`. Each returned HTTP 200
  when checked on 2026-12-14. None uses `/go/release/`.
- **Countries.** The diff only removes the registration exclusion list and clones the
  cached options before the Palestine label is applied. The ISO list itself is unchanged, so
  no country was removed, renamed or reordered. No migration was added; the existing
  `^[A-Z]{2}$` constraint already accepts AE, MA, IL and EH.
- **Diff hygiene.** `git diff --check` is clean. No changes were staged when this audit
  snapshot was taken; staging happens after the report is finalised.

Residual, non-blocking: the cross-origin `download` attribute is advisory (GitHub's
`Content-Disposition` still downloads the APK), and a legal/privacy review of the new
third-party prayer calculation disclosure is advisable. Neither is a security defect.

### 10.2 Regression findings

- **Existing Google authentication:** `signInWithGoogle()` remains as a wrapper around the
  same `google` provider and the same `/auth/login` redirect; login now uses the shared
  button component. Provider-id tests pass.
- **Email/password, passkey, MFA/AAL, session persistence and logout:** untouched; the
  Supabase client and auth provider are not in the diff.
- **Profile completion and age validation:** unchanged. OAuth users are routed through the
  same `registration_completed_at` gate and the same server-validated 13+ completion RPC.
- **Administrator permissions:** no admin guard, policy or page changed.
- **Account deletion and grace period, deleted-email rules:** unchanged.
- **Country selection and profile editing:** existing codes are intact; registration now
  returns the same count as the ISO dataset with no duplicates, and the pre-existing
  shared-cache mutation is fixed. Existing profile rows are not written or backfilled.
- **Footer layout and social links:** existing Trustpilot, navigation, social block and
  copyright are unchanged; OUR APPS is appended inside `.footer__social` directly after the
  social links.
- **Routes, sitemap and Worker 404 gate:** `/prayer-times` is consistently present in
  `App.tsx`, `nav.ts`, the Worker allowlist and `STATIC_ROUTES`. The regenerated sitemap has
  1920 URLs with no duplicate `<loc>` entries; existing dynamic routes are unaffected.
- **RTL/LTR and localization:** the prayer page sets `lang`/`dir` from `?lang=` and uses
  logical CSS properties; footer and auth additions use logical margins/sizing. Arabic,
  English, French and Russian labels are covered by tests.
- **Responsiveness:** prayer controls move from one to three columns at 48 rem, prayer and
  auth button grids use `auto-fit` with 9 rem minimums, the countdown wraps below 30 rem,
  and footer app rows use flex with a non-shrinking icon.
- **Supabase RLS:** no policy, grant or migration was changed.

### 10.3 `removed-integrations` timeout investigation

An intermediate full-suite run failed only on
`removed-integrations.test.ts > are not referenced by any shipped source file` with the
default 5 s per-test limit. At that moment Vitest reported 219.6 s setup and 1187.3 s
environment time, indicating severe machine contention.

Investigation:

- The file passes in isolation: 6/6 tests, the directory scan itself taking 1238 ms.
- None of the removed integrations appear in any feature file; the test's own scan logic
  and thresholds were not changed.
- The next full-suite run passed completely: 140 files / 1487 tests.
- A final full-suite run immediately before this report also passed completely in 143.06 s.

Conclusion: environmental timeout under load, not a regression. The timeout was neither
increased nor suppressed.

### 10.4 Git diff summary

- Branch `main`, HEAD `c6582f8`. No changes were staged when this snapshot was taken;
  staging is a separate step performed after this report was finalised.
- 18 tracked files modified: **+1160 / −110** lines, plus the new feature source, test and
  documentation files listed in §6.
- The only non-feature tracked changes are build outputs: `public/sitemap.xml` was
  regenerated from live content (1920 URLs including `/prayer-times`) and
  `public/sources.json` had its `lastUpdated` timestamp rewritten by `npm run build`. The
  latter was already modified in the working tree before this work.
- Pre-existing unrelated untracked work (`docs/audits/TECH_VISION_DZ_*`, `verification/`)
  was left untouched.
- No `supabase/` file is in the diff: no migration was created, edited, renamed or deleted.

### 10.5 Final verification results

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc -b` | Pass (exit 0) |
| ESLint | `npm run lint` | Pass, 0 errors / 0 warnings |
| Full test suite | `npm test -- --pool=threads` | **140 files / 1487 tests pass** (143.06 s) |
| OAuth query + fragment errors | targeted Vitest | 2/2 pass |
| Removed-integrations isolation | targeted Vitest | 6/6 pass |
| Diff whitespace | `git diff --check` | Clean |
| Production build | `npm run build` | Pass (exit 0); `PrayerTimesPage` chunk emitted; sitemap and 1638 OG pages regenerated |

The build's only warnings are the pre-existing "article has no cover media" OG notices.
No warning originates from the feature tests.

### 10.6 Remaining external configuration

1. Enable and configure GitHub, X/Twitter, Facebook and the VK custom OAuth2 provider in the
   Supabase dashboard, with the callback and redirect URLs in
   `docs/guides/oauth-provider-configuration.md`. They are repo-wired but **not operational
   or externally verified** until this is done. Google is pre-existing but was not re-tested
   live.
2. Keep automatic identity linking for unverified emails disabled.
3. Verify AlAdhan and Cloudflare `/geo` in a production-like environment. Unit/component
   tests use mocks; `/geo` is empty in local Vite development and falls back to manual
   selection, as designed.
4. Deploy with explicit authorization: the Worker `/geo` route, the updated `_headers`
   (CSP/geolocation) and the new page take effect only after deployment.
5. Optionally have legal review the AlAdhan/geolocation disclosure in the privacy policy;
   no legal document was modified in this change.

### 10.7 Critical issues

**None found.** The only defect found during this audit was documentation and coverage
claiming PKCE while the SDK uses implicit flow. It was corrected in code comments, tests and
all three companion documents, without changing the deployed auth behavior.

Residual risks are limited to the deliberately unverified external integrations above and
normal third-party API availability; the page degrades to a localized error with retry and
manual selection.

### 10.8 Final readiness assessment

The working tree is **ready for commit** once the operator accepts the external
configuration items in §10.6. All locally executable checks pass, the existing auth and RLS
architecture is unchanged, and no unrelated file was modified. Production readiness of the
four OAuth providers and live prayer data still requires dashboard configuration and
production-network verification, which this audit did not and could not perform.

No commit, push, merge, deployment or database migration was performed.
