# Phase 16 — Final Diff Review & Commit Readiness

Read-only review of the Phase 15 changes, updated by the Phase 16.1 evidence cleanup. No file was
committed, pushed, staged, deployed or regenerated; no source or test file was modified.

| | |
|---|---|
| Date | 2026-11-11 |
| Repository | `C:\Users\nesyo\Documents\tech-vision-dz` |
| Branch | `main` |
| HEAD | `7061c8a` (unchanged) |
| Working tree | 210 entries — 86 modified, 11 deleted, 113 untracked |
| Index | empty (`git diff --cached` produced no output) |

The tree matches the state reported at the end of Phase 15, less the one invalid screenshot artifact
that Phase 16.1 removed (211 → 210 entries).

## 1. Files reviewed

| File | Tracked status | Phase 15 content |
|---|---|---|
| `src/components/AppDownloadWidget.tsx` | modified | All 56 changed lines are Phase 15 |
| `src/pages/PrivacyPolicyPage.tsx` | modified | 2 paragraphs; the rest of the 145-line diff is earlier privacy work |
| `src/test/app-download-widget.test.tsx` | modified | All 79 added lines are Phase 15 |
| `src/test/privacy-policy-aladhan-disclosure.test.tsx` | untracked (new) | Entire file |
| `docs/phase-15-final-polish-report.md` | untracked (new) | Entire file |
| `phase15-news-1440-top.png` | untracked (new) | Screenshot, valid |
| `phase15-home-1440-scrolled.png` | removed in Phase 16.1 | Blank artifact; see F-01 |

## 2. Privacy policy review

Diff shape: the tracked file carries a large pre-existing rewrite (Clarity, Adsterra, Monetag and
Google Fonts removed; self-hosted fonts, sandboxed embeds, analytics-removal wording added) plus one
new paragraph per language. `grep` confirms no removed vendor is mentioned anywhere in the file.

| Requirement | Arabic | English | Assessment |
|---|---|---|---|
| Fixed Blida coordinates described accurately | "إحداثيات ثابتة مضبوطة في الموقع نفسه (مدينة البليدة)" | "fixed coordinates configured in the website itself (the city of Blida)" | Accurate; matches `PRAYER_LOCATION` (lat 36.4704, lon 2.8277) |
| No GPS/device-location implication | "لا يقرأ موقعك الجغرافي من جهازك ولا يطلب منك إذن الوصول إلى الموقع" | "never reads your device's location and never asks you for location permission" | Accurate; no `navigator.geolocation` path exists |
| Provider exposure | "قد يطّلع على عنوان IP ... وبيانات الطلب المعتادة مثل وقت الطلب ونوع المتصفح" | "may see your IP address and the usual request information, such as the request time and browser type" | Hedged ("may", "قد"), no over-claim |
| Purpose limitation | "الغرض من الطلب واحد فقط" | "serves one purpose only" | Accurate; response parsed for the five timings only |
| Daily caching | "تُحفظ المواقيت ... لليوم نفسه، فلا يتكرر الطلب عادةً أكثر من مرة واحدة في اليوم" | "cached in your browser for that same day ... normally no more than once a day" | Accurate; `dateKey`-keyed cache, "normally" hedge is correct |
| Not optional / not consent-gated | "ولا يوفّر الموقع خيارًا لتعطيل هذا الطلب" | "does not offer a way to disable this request" | Correct and deliberately explicit |
| No unsupported guarantees | No retention period, contract, provider assurance or "no personal data" statement | Same | Verified by reading both paragraphs |

Both languages state the same set of facts in the same order; no factual asymmetry found. The Arabic
reads naturally and follows the surrounding register.

One internal consistency point recorded earlier still stands as a future clarity edit: the preceding
paragraph says the listed services "load only when the feature that needs them is used", while the
prayer-times request is automatic on pages showing the widget. The new closing sentence ("no way to
disable this request") already rules out an opt-in reading.

## 3. Promo implementation review

The diff contains only Phase 15 lines: the `useEffect` import, two constants with a rationale comment,
two pure read helpers, the state/effect block and one render guard.

| Check | Result |
|---|---|
| Desktop breakpoint | `(min-width: 1024px)`; below it `desktop` is false and the gate is inert |
| Initial hidden state at desktop top | `revealed` initialised from `window.scrollY >= 160` → false at top; no flash before the effect runs |
| Reveal after threshold | Passive `scroll` listener recomputes; verified by DOM at 1440 (`scrollY` 420–700, widget mounted, in viewport) |
| Immediate visibility below breakpoint | Guard requires `desktop`, so phone/tablet render unconditionally (observed at 390 and 834) |
| Resize across breakpoint | `resize` re-runs `syncViewport`, re-reading both the media query and scroll position → 390 → 1440 at `scrollY` 0 hides it again |
| Dismissal priority | `dismissed` guard precedes the reveal guard; dismissal wins at any width |
| `/app` and `/Noor` exclusions | Unchanged and still first |
| Listener cleanup | All three listeners removed in cleanup; single `[]`-dep effect, no duplicates, no post-unmount setState |
| Accessibility | Markup, `aria-label`, CTA, version line and dismiss button byte-identical; hiding is unmount, no focusable ghost |
| Unrelated changes | None — no CSS, no markup, no dependency |

Edge cases: short pages (< ~160px of scroll) never show the promo on desktop (accepted, documented);
`window`-less renders show rather than hide (unreachable in this SPA); older Safari without
`MediaQueryList.addEventListener` is covered by the `resize` path; the passive scroll listener is
registered at every width but is inert below the breakpoint.

No correctness, accessibility or cleanup defect found.

## 4. Test quality

Widget tests assert user-visible behaviour (is the CTA link in the tree?); privacy tests assert
rendered policy text.

| Required coverage | Test | Verdict |
|---|---|---|
| Desktop initial hidden state | `stays hidden at the top of a desktop viewport` | Covered |
| Reveal after scrolling | `appears on a desktop viewport after the page is scrolled` (0 → 600 + `scroll` event) | Covered |
| Phone/tablet immediate visibility | `renders immediately on phone and tablet widths` | Covered |
| Resize behaviour | `re-evaluates when the viewport is resized` | Covered |
| Disclosure, both languages | three tests, including the negative "does not claim no personal data" | Covered |

Minor gaps (no defect hidden): the 159/160 threshold boundary is not asserted; dismissal precedence
under the desktop gate is untested; the media-query `change` path is untested (only `resize`).

## 5. Scope and regression assessment

| Category | Assessment |
|---|---|
| Phase 15 only | `AppDownloadWidget.tsx`, `app-download-widget.test.tsx`, `privacy-policy-aladhan-disclosure.test.tsx`, `phase15-news-1440-top.png`, the Phase 15 report |
| Mixed file | `src/pages/PrivacyPolicyPage.tsx` — the Aladhan paragraph is a contiguous hunk inside a file that also carries the Phase 9/10 privacy rewrite |
| Earlier, untouched | The other 83 modified and 11 deleted files plus the remaining untracked work |
| Unexpected changes | None found |

## 6. Findings and status

| ID | Severity | Finding | Status after 16.1 |
|---|---|---|---|
| F-01 | Low | `phase15-home-1440-scrolled.png` was a 5.9 KB blank black image cited as evidence | **Pending — artifact removed, claim evidenced by DOM.** Re-capture attempts (programmatic scroll, wheel gesture, full-page) either timed out or composited a frame without the fixed overlay and with unpainted regions. No screenshot was fabricated, no unrelated image substituted. The behaviour itself is verified: at 1440×900 the widget is in the DOM with `display: flex`, `visibility: visible`, `opacity: 1`, `z-index: 38`, rect 16,822 → 432,884 inside the viewport, at `scrollY` ≈ 420–700 and ≈ 1800 |
| F-02 | Low | Phase 15 report misattributed the modified-file change | **Resolved.** The report now states that `PrivacyPolicyPage.tsx` was already modified while `AppDownloadWidget.tsx` and its test were clean and became newly modified, producing the 84 → 86 change |
| F-03 | Low | Desktop promo never appears on pages with < ~160px of scroll | Accepted trade-off, documented |
| F-04 | Low | "Services load only when the feature is used" wording near an automatic request | Future clarity edit; the new paragraph excludes an opt-in reading |
| F-05 | Informational | Two files lack a trailing newline | None (consistent with their pre-existing style) |
| F-06 | Informational | Test gaps listed in section 4 | Optional follow-up |

No Critical or High issue. No correctness defect in either change.

## 7. Staging guidance

Suitable to stage whole:

- `src/components/AppDownloadWidget.tsx`
- `src/test/app-download-widget.test.tsx`
- `src/test/privacy-policy-aladhan-disclosure.test.tsx`
- `phase15-news-1440-top.png`
- `docs/phase-15-final-polish-report.md`

Requires selective staging (mixed content):

- `src/pages/PrivacyPolicyPage.tsx` — the Aladhan hunk is contiguous, but the file belongs with the
  privacy-content commit, not the promo commit.

Must remain untouched by these commits:

- `supabase/migrations/**` (including `0045`, `0057`, the unapplied `0079`), `supabase/rollback/**`
- `public/sitemap.xml`, `dist/`, previously generated artifacts
- The earlier `phase*-*.png` screenshots
- Every other modified/deleted/untracked file from Phases 0–14

## 8. Phase 16.1 artifacts changed

| Artifact | Change |
|---|---|
| `phase15-home-1440-scrolled.png` | Deleted (invalid blank artifact; nothing put in its place) |
| `phase16-fullpage-probe.png` | Created during an attempt, then deleted (also invalid) |
| `docs/phase-15-final-polish-report.md` | Two edits: screenshot citation replaced with the DOM evidence and a note; the scrolled-state result row now records the measured geometry |
| `docs/phase-16-final-diff-review.md` | This update |

No source file, test file, migration, generated asset or earlier screenshot was touched.

## 9. Verification

- HEAD still `7061c8a`, branch `main`.
- Index empty; nothing staged; no commit, push, release or deployment.
- Working tree 210 entries (86 modified, 11 deleted, 113 untracked) — the only change from 211 is the
  removed invalid screenshot.
- `git diff` for the three Phase 15 tracked files is unchanged from the Phase 16 review (no source edits
  were made in this cleanup).
- The Phase 15 report now describes the file attribution correctly and no longer cites a screenshot that
  does not demonstrate the claim.

## 10. Remaining limitation

There is no visual artifact for the desktop scrolled state. The promo's appearance after scrolling is
evidenced by DOM geometry and computed styles plus the unit tests, not by an image; anyone preparing the
commit should either accept that evidence or capture the screenshot manually in a normal browser session
and add it as a new file.

## 11. Verdict

**APPROVED FOR COMMIT PREPARATION.** Both code changes are correct, minimal and regression-free; F-02 is
fixed, F-01 is resolved by removing the misleading artifact and grounding the claim in DOM evidence, and
the promo and privacy-policy changes remain separable for staging. No unresolved correctness issue
remains.
