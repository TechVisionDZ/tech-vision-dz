# Phase 13 — Integration & Release Readiness Register

Status: local analysis only. Nothing was committed, pushed, deployed, applied, or connected to
Supabase during this phase.

| | |
|---|---|
| Date | 2026-11-11 |
| Branch | `main` |
| HEAD | `7061c8a` (`7061c8a9d4b5568d72a8b7af806adf51a6c9beef`) |
| Working tree | 200 entries — 84 modified, 11 deleted, 105 untracked |
| Migrations on disk | `0001` … `0079` (only `0079` is new; `0069`–`0078` are already committed) |
| Edge Functions | 4 (`send-newsletter`, `newsletter-autosend`, `translate-article`, `send-push-notification`) |
| Validation | `tsc -b` 0, `eslint .` 0, Vitest 118 files / 1406 tests pass, isolated `vite build` OK, `verify:migration-grants` exit 0 (PASS WITH NOTICES, 29 minor) |

The baseline was re-measured from Git rather than inherited from the Phase 12 report; it happens to
match the reference counts exactly.

## Severity summary

- Critical: 0
- High: 1 (operational, database layer)
- Medium: 3
- Low: 4
- Informational: 6

---

## Risk register

| ID | Area | Finding | Severity | Evidence | Recommendation | Release blocker |
|---|---|---|---|---|---|---|
| R-01 | Database / migration history | Production is missing migration record `0075` while its objects exist. `0075` contains `CREATE INDEX push_notification_queue_pending_idx` **without** `IF NOT EXISTS`, so a blanket `supabase db push` would re-attempt `0075`, fail on the duplicate index and abort the batch before reaching `0079`. | High | `supabase/migrations/0075_firebase_push_notifications.sql:2` (`CREATE TABLE IF NOT EXISTS`), `:27` (`CREATE INDEX`, no `IF NOT EXISTS`); `0078_primary_source_push_notifications.sql` header: "Migration 0075 was intentionally skipped in production. The confirmed production objects, plus migrations 0076 and 0077, are the baseline." | Do **not** use `supabase db push` as a batch. Reconcile history first (`supabase migration repair --status applied 0075 --db-url …` after confirming the objects exist), or apply `0079` alone with `supabase db push --include …`/`psql -f`. Record the decision in the apply runbook before touching the DB. | Yes — blocks Layer 2 as written |
| R-02 | Database / authorization | `0079` cannot be verified against the live policy set. Local chain analysis shows every object it touches exists at or before `0071`, but the deployed database may carry manual repairs not represented in the local chain. | Medium (unverified assumption) | `0079_admin_aal2_policy_enforcement.sql` — 32 objects / 100 policies, max `-- source: NNNN` = `0071`; no `0075`–`0078` object referenced | Before applying, dump `pg_policies`/`pg_proc` for the affected objects and diff against the `0079` header comment; re-derive only if a real divergence is found. Do not pre-emptively edit `0079`. | Yes, until the pre-apply inventory is captured |
| R-03 | Privacy / disclosure | The public layout requests `https://api.aladhan.com/v1/timings` from the visitor's browser on first visit per day (fixed Blida coordinates, cached 30 days). It is disclosed in `NoorPrivacyPage` but **not** in the main privacy policy. | Medium | `src/lib/prayer-times.ts:27`, `src/hooks/usePrayerTimes.ts`, `src/pages/NoorPrivacyPage.tsx:106`, `src/pages/PrivacyPolicyPage.tsx` (0 matches for `aladhan`) | Add one line to the main privacy policy's third-party list naming `api.aladhan.com` and its purpose. Documentation only; no code change needed. | No (policy text can ship in the same release) |
| R-04 | Release engineering | `dist/` exists locally, is stale (pre-Phase-9) and still carries removed-vendor CSP entries. A direct `wrangler deploy` without a rebuild would publish the old assets and old `_headers`. | Medium | `grep -ciE "clarity|3nbf4|adsterra|monetag" dist/_headers` → 1 match; `public/_headers` → 0 | Only ever deploy via `npm run deploy` (or CI), which rebuilds first. Optionally delete `dist/` locally; it is git-ignored and never committed. | No — mitigated by the deploy script |
| R-05 | Privacy / legacy cleanup | The Phase 10 localStorage heuristic deletes any key matching `^[a-z0-9]{32}$` whose value is UUID-shaped. It is broader than the two legacy keys it targets. | Low | `src/lib/vendor-integration-cleanup.ts` — key regex + UUID value shape, no allow-list; all first-party keys are prefixed (`theme`, `tvdz_*`, `techvision:*`, `sb-*-auth-token`) | If tightening later, slot the known legacy keys into an explicit allow-list before the regex fallback; do not change it without evidence of a real key collision. Current risk to first-party state: none observed. | No |
| R-06 | Database / history immutability | `0045_security_hardening.sql` (modified) adds a `to_regprocedure` guard around `REVOKE … public.rls_auto_enable()`. | Low | Diff of `0045`; only affects fresh provisioning — already-applied databases never re-run it | Keep as is. It makes a cold rebuild succeed where it previously errored. | No |
| R-07 | Database / history immutability | `0057_translation_jobs_and_publish_trigger.sql` (modified) changes `old.id` → `old.article_id` in `mark_translations_outdated()`. | Low / Informational | Diff of `0057`; the function is redefined with the corrected column by `0074_russian_manual_language.sql`, which is later in the chain and therefore wins at runtime | Keep as is — it repairs a fresh-provisioning bug and is superseded either way. Do not rewrite history backwards. | No |
| R-08 | Performance | The main JS chunk is ~500 kB minified, triggering Vite's chunk-size warning. | Low | Isolated build output: `assets/index-*.js` 500K; largest route chunk 36K | Route-level `lazy()` splitting is already in place; further splitting is optional groundwork, not a readiness issue. | No |
| R-09 | Documentation accuracy | `docs/aal2-admin-policy-design.md` enumerates the Edge Function surface as three functions; the repository now has four (`newsletter-autosend` was added by the newsletter Phase 2 work). The conclusion ("no Edge Function performs an end-user-scoped query") still holds for all four. | Informational | `docs/aal2-admin-policy-design.md` §6 vs `ls supabase/functions/` | Update the count and add `newsletter-autosend` to the §6 table when the doc is next touched. No security consequence. | No |
| R-10 | Edge Functions / secrets | All four functions compare shared secrets with `timingSafeEqualString`, and every one is fail-closed on an unset secret. `verify_jwt = false` is compensated by in-code authentication. | Informational (verified) | `send-newsletter/_shared/secrets.ts`, `newsletter-autosend/index.ts:104-131`, `translate-article/index.ts:168`, `send-push-notification/index.ts:160` | None. | No |
| R-11 | Newsletter automation | `newsletter-autosend.yml` runs every 15 minutes and invokes the Edge Function even when autosend is disabled (the function returns `{ok:true, enabled:false}` early, after authorization). Costs one invocation per run; the workflow exits 0 when the GitHub secrets are absent. | Low | `.github/workflows/newsletter-autosend.yml`, `supabase/functions/newsletter-autosend/index.ts` kill-switch ordering | Acceptable. If invocation noise matters, gate the cron on the secrets being present at the job level. | No |
| R-12 | CI | `verify-migrations.yml` runs the full Vitest suite plus the static grant checker on every push to `main`. | Informational (verified locally) | `npm run verify:migration-grants` → exit 0, "PASS WITH NOTICES: 29 security concerns" (all advisory) | Expect the 29 notices; they are pre-existing advisory findings, not new failures. | No |
| R-13 | Worker / routing | `run_worker_first` deliberately excludes `/fonts/*` and `/*.html`, and `public/sw.js` was removed, so `/sw.js` now 404s; the vendor cleanup unregisters it client-side. | Informational (verified) | `wrangler.jsonc`, `src/worker.ts`, `src/lib/vendor-integration-cleanup.ts` | None. | No |
| R-14 | CSP | `img-src` still allows `https://img.youtube.com`; this is required — `ArticleCard` derives a thumbnail from a YouTube cover URL when an article has none. | Informational (verified in use) | `src/components/ArticleCard.tsx:57`, `public/_headers` | None. Do not remove; the directive is minimal and load-bearing. | No |
| R-15 | Privacy / embeds | Embeds never auto-load: no iframe, thumbnail or third-party request is issued until the visitor clicks, and there is no persisted consent flag. | Informational (verified) | `src/components/EmbedBlock.tsx` — `status === 'idle'` renders a local placeholder only | None. | No |
| R-16 | Environment | No local PostgreSQL/Docker/network, so no migration was executed and no AAL2 policy behavior was exercised at runtime. Every database statement in this register is static analysis. | Environment limitation | `psql`/`pg_ctl` absent, Docker daemon down | Run the `0079` apply + rollback rehearsal against a disposable Supabase branch before production. | Yes — for Layer 2 sign-off |
| R-17 | Verification scope | No browser, real-account, real-device or Edge Function invocation test was performed; the app was verified by type-check, lint, unit/integration tests and a production build only. | Environment limitation | This phase's tool output | Complete the Layer 5 checklist manually (sign-in, MFA enrolment, step-up, admin CMS, newsletter preview, Android download links). | Yes — for Layer 5 sign-off |

---

## Confirmed defects

None. Every failure mode identified is either an operational hazard (R-01, R-04), a documentation gap
(R-03, R-09) or an accepted residual risk (R-05).

## Potential defects (not reproducible locally)

- R-02: `0079` against an unknown production policy set.
- R-01: batch `db push` aborting on `0075`'s non-idempotent index.

## Unverified production assumptions

- Which migrations the production database has actually recorded (`0075` is known to be absent).
- Whether any manual SQL repair exists outside the migration chain (the `rls_auto_enable` guard in
  `0045` and the skipped `0075` both suggest such repairs have happened before).
- Whether the four Edge Functions deployed in production match the four local sources.

## Layer verdicts

| Layer | Verdict | Basis |
|---|---|---|
| Local codebase | READY | Type-check, lint, 1406 tests and an isolated production build all pass; no unresolved regression found across the twelve phases. |
| Frontend / Worker release | READY WITH CONDITIONS | Ship via a rebuild (`npm run deploy` or CI), never a bare `wrangler deploy` (R-04). |
| Database changes | NOT READY | `0075` history must be reconciled before any push (R-01); `0079` needs a pre-apply inventory (R-02) and a runtime rehearsal (R-16). |
| Edge Functions | READY WITH CONDITIONS | No local function change requires redeployment for this release except `newsletter-autosend` if it is not yet deployed; redeploy only after the DB queues it depends on are confirmed. |
| Full production release | READY WITH CONDITIONS | Frontend can ship independently; the database layer must not ship until R-01/R-02/R-16 are closed. |

## Rollback posture

- Frontend/Worker: Cloudflare keeps the previous deployment; roll back by redeploying the prior
  version. Assets are content-hashed, and `_headers` ships with the build.
- Database: `supabase/rollback/0079_admin_aal2_policy_enforcement.sql` restores the pre-0079 policy
  set; it was reviewed as the inverse of `0079` and was **not** applied here.
- Edge Functions: previous version remains addressable by deployment id; no local rollback artifact
  is required.
- No action from this document has been executed.

## Validation performed

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc -b` | exit 0 |
| Lint | `npm run lint` | exit 0 |
| Tests | `npm test` | exit 0 — 118 files / 1406 tests |
| Isolated build | `npx vite build --outDir dist-verify --emptyOutDir` | exit 0 (one chunk-size warning); `dist-verify` removed afterwards |
| Migration grants | `npm run verify:migration-grants` | exit 0 — PASS WITH NOTICES, 38 tables, 29 advisory concerns |

Not run: `npm run build` (its `prebuild` connects to Supabase), `wrangler deploy`, `supabase db push`,
any Edge Function invocation, any browser session.
