# Phase 14 — Browser-Based Functional QA Report

Local, read-only QA pass. Nothing was committed, pushed, deployed, or written to any backend.

| | |
|---|---|
| Date | 2026-11-11 |
| Repository | `C:\Users\nesyo\Documents\tech-vision-dz` |
| Branch / HEAD | `main` / `7061c8a` (unchanged) |
| Working tree | 201 entries — 84 modified, 11 deleted, 106 untracked (unchanged; +1 is this report) |
| Dev server | `npx vite --port 5178 --strictPort` (PID 7012), `http://localhost:5178` |
| Browser | Local browser panel (packaged Chromium), 1 tab per route |
| Verdict | **PASS WITH LIMITATIONS** |

## 1. Environment

A local Vite dev server was started from the working tree (unminified dev bundle with HMR), and the
running app was driven through the browser panel: navigation, clicking, viewport resizing, DOM/style
probing, console capture, and network capture. No browser automation framework was installed.

The application under test reads its content from the project's live Supabase project (public
anonymous REST/RPC reads for published content). That traffic is a direct consequence of rendering
the app and is **read-only and anonymous** — no sign-in, no writes, no admin calls, no Edge Function
invocations, no SQL. It is disclosed here so the traffic is not mistaken for an unauthorised backend
operation.

## 2. Routes tested (browser)

| Route | Result |
|---|---|
| `/` | Renders; 1 `<h1>`; 13 images, 0 broken, 0 without dimensions; 0 iframes |
| `/news` | Renders; 24 article cards; pagination present; no overflow |
| `/article/tsryb-a-brz-mwasfat-realme-17-pro/` (arq) | Renders; title/h1 correct; 15 outbound links; no embed block in this article |
| `/ar/article/…` | Renders; `dir=rtl`, paragraphs `rtl` |
| `/en/article/realme-17-pro-s-key-specifications-leaked/` | Renders; paragraphs `ltr`; language switcher marks English |
| `/fr/article/fuite-des-principales-caracteristiques-du-realme-17-pro/` | Renders; paragraphs `ltr` |
| `/ru/article/utechka-osnovnykh-kharakteristik-realme-17-pro/` | Renders; 0 embeds, 0 iframes |
| `/sources` | Renders; 33 list/table rows |
| `/search` | Renders; one labelled `type="search"` input (`aria-label="البحث في المقالات"`) |
| `/privacy-policy` | Renders; 4249 chars |
| `/terms` | Renders; 8242 chars |
| `/copyright-policy` | Renders; 7593 chars |
| `/does-not-exist-qa-123` | Custom 404 page, `<meta name="robots" content="noindex,follow">` |
| `/auth/login` | Renders; email + password fields with `autocomplete`; Google + passkey buttons |
| `/admin` | Redirects to `/admin/login` when signed out (guard works) |

## 3. Viewports tested

390×844 (mobile), 834×1112 (tablet), 1440×900 (desktop).

Measured `documentElement.scrollWidth − clientWidth` = **0** on every page/viewport combination
tested (home, `/news`, EN article, legal pages), i.e. no horizontal overflow. Card width adapts
(333px at 390, 753px at 834). Article body text 17px; `<h1>` 25.6px at 390px — readable. Images keep
their aspect ratio (natural 497×281 → 333×187).

## 4. Functional results

- Header navigation: clicking "الأخبار" performed client-side SPA navigation to `/news`; browser back
  history works (`canGoBack` true afterwards).
- Article cards link to correct article slugs (verified hrefs on the homepage).
- Footer and header both expose the same primary nav; both render.
- Language switching: the article-level switcher lists `الدارجة الجزائرية`, `العربية الفصحى`,
  `English`, `Français`, `Русский` with correct localized slugs, and marks the active one.
- 404: unknown paths render the custom "الصفحة غير موجودة" page with `noindex,follow`.
- Admin guard: `/admin` without a session redirects to `/admin/login`.
- Skip link present (`a[href^="#"]`) on the homepage.

## 5. RTL / LTR results

Arabic routes: `html dir="rtl"`, article paragraphs computed `rtl`. English/French/Russian routes:
article paragraphs computed `ltr` inside the RTL chrome, and body content carries its own `lang`
markers (observed `ar`, `en`, `fr`, `arq`). The document root keeps `lang="ar" dir="rtl"` on every
route — deliberate and documented in `src/lib/usePageMeta.ts` ("the document shell is the Arabic site
chrome… locale-specific content marks itself with its own lang/dir instead of flipping the whole
document"). See Q-01.

## 6. Privacy / network observations

- Unique hosts contacted on `/news`: `localhost:5178` and the Supabase project host. Nothing else.
- Zero requests matching `monetag | 3nbf4 | adsterra | clarity | webpushr | fonts.googleapis |
  fonts.gstatic`.
- Fonts: `plex-arabic-600-latin.woff2`, `plex-arabic-700-arabic.woff2`, `plex-arabic-600-arabic.woff2`,
  `plex-arabic-700-latin.woff2` all served from `/fonts/…` with HTTP 200. Body font resolves to
  `"IBM Plex Sans Arabic", …` with no webfont fallback fetch.
- No third-party tracking script was observed.
- The prayer-times widget contacted `api.aladhan.com` (expected; fixed Blida coordinates, no user
  location, cached per day) — see Q-03.
- Article pages POST the public read-only RPC `get_published_article_by_slug` — see Q-04.

## 7. Console and runtime errors

No React runtime errors, no failed asset requests, no unhandled rejections, no warnings on any tested
route. The only console entries were Vite's HMR client messages and React's development-mode DevTools
notice. Zero broken images across all pages.

## 8. Evidence

- `phase14-news-1440.png` — `/news` at 1440×900 (RTL, header nav, ticker, category bar, featured card).
- `phase14-en-article-390.png` — EN article at 390×844 (LTR body in RTL chrome, language switcher).

## 9. Findings

| ID | Page / component | Viewport | Repro | Expected | Actual | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| Q-01 | All `/en`, `/fr`, `/ru` article routes | any | Open a non-Arabic article | Screen readers announce the page language | Root is `lang="ar" dir="rtl"`; only inner nodes carry `lang` | Informational (deliberate, documented) | `usePageMeta.ts:163-166`; observed `[lang]` nodes include `en`/`fr`/`arq` |
| Q-02 | Article `<link rel="canonical">` | any | Open an article in dev | Canonical uses the production origin | Points at `http://localhost:5178/...` in dev | Informational | Canonical derives from the request origin in dev; production uses `VITE_SITE_URL` |
| Q-03 | Prayer widget vs. privacy policy | any | Compare `/privacy-policy` text with the widget | Third-party API disclosed in the main policy | Policy mentions Supabase but not `api.aladhan.com` | Low | Confirms Phase 13 R-03; policy text 4249 chars, no `aladhan` |
| Q-04 | Article pages | any | Load an article, inspect network | Published-article data fetched | Public read-only RPC `get_published_article_by_slug` (POST) + REST reads | Informational | Network capture |
| Q-05 | Sticky app-download promo | 1440 | Load `/news` | Promo must not obscure content | Promo card overlaps the bottom-left of the featured card; dismissible via × | Low (cosmetic) | `phase14-news-1440.png` |
| Q-06 | Search results | any | Submit the search form | Results list | **Not tested** — submission invokes a search RPC, out of scope for this phase | Untested | — |
| Q-07 | Embeds | any | Open an article containing a YouTube/social embed | Placeholder until clicked, no iframe beforehand | **Not exercised** — the sampled articles contain no embed (`.embed-block` = 0, iframes = 0) | Untested in browser; static + unit verified | `src/components/EmbedBlock.tsx`, embed tests |
| Q-08 | Worker-level 404 / `run_worker_first` | any | Request a bogus path | Real 404 with `noindex` header | **Not reproducible** — the Vite dev server serves `index.html` for unknown paths; only the deployed Worker returns the real 404 | Untested in browser | `src/worker.ts` (static) |
| Q-09 | `/go/:slug`, `/go/d/:slug` | any | Open a redirect route | Redirect page | Not tested — deliberately skipped to avoid outbound redirects | Untested | — |
| Q-10 | Authenticated flows | any | Sign in, open account/admin/MFA | Working flows | **Not tested** — requires real credentials; prohibited in this phase | Untested | — |
| Q-11 | Newsletter, contact, comments | any | Submit forms | Success state | **Not tested** — writes to production data; prohibited | Untested | — |

## 10. Tests that could not be performed

- Sign-in, MFA enrolment/step-up, password recovery, account pages, and the authenticated admin CMS
  (no credentials, no account changes permitted).
- Form submissions of any kind (newsletter subscribe/unsubscribe, contact message, comment) — they
  write to production data.
- Newsletter campaign preview and autosend.
- Push notifications and Android app download/deep-link behavior.
- The Cloudflare Worker's real 404/noindex path and `/country` geo resolution (not served by Vite).
- Embeds, because the sampled published articles contain no embed block.

## 11. Verified by static inspection or tests only

Embeds click-to-load behavior, CSP and security headers, Worker routing, service-worker removal,
migration 0079 contract, and the privacy/legal page content were verified in Phases 13 and by the
existing Vitest suite, not in this browser pass.

## 12. Verdict

**PASS WITH LIMITATIONS.** Every publicly reachable route tested rendered correctly at three
viewports, in RTL and LTR, with no console errors, no broken images, no horizontal overflow, no
third-party/vendor requests, and self-hosted fonts loading. The open items are one cosmetic overlap
(Q-05), one documentation gap (Q-03), and the untested areas listed in section 10 — chiefly anything
requiring a real account, a write, or the deployed Worker. Local browser testing alone does not
establish production readiness.
