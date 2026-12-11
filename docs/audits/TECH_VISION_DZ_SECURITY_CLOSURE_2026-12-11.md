# TECH VISION DZ — Security Audit & Remediation Closure

**Date:** 2026-12-11
**Repository:** `TechVisionDZ/tech-vision-dz`
**Branch:** `fix/phase2-comment-owner-visibility`
**Scope:** React + Vite client, Supabase (Postgres/RLS/Auth/Storage/Edge Functions), Cloudflare Worker, GitHub Actions, dependency supply chain.

**Status: CONDITIONALLY CLOSED.** All confirmed Critical/High findings in the shipped application were remediated and verified in-repo. Closure of the remaining items requires production actions (applying the append-only `0082`–`0086` migrations and configuring platform-level abuse throttling) that were explicitly out of scope for this task (no production deploy, no production DB changes).

---

## 1. Method

- Read the actual implementation and migrations rather than trusting comments: all four Edge Functions, `src/worker.ts`, `public/_headers`, `wrangler.jsonc`, `supabase/config.toml`, auth/session code, redirect pages, storage helpers, and the security-critical migrations (`0004`–`0007`, `0011`, `0014`, `0022`, `0025`, `0029`, `0031`, `0035`, `0041`, `0043`, `0045`, `0053`, `0054`, `0061`–`0067`, `0071`, `0081`–`0085`).
- Scripted checks: every public table has RLS enabled; every `SECURITY DEFINER` function pins `search_path`; policy/grant inventory across all 44 tables.
- Static analysis of the production bundle source for `dangerouslySetInnerHTML` / `innerHTML` / `eval` / `document.write` (none outside tests), open-redirect sinks, and secret leakage (none).
- `npm audit` before/after, `tsc -b`, `vite build` + OG prerender, ESLint, the full Vitest suite, and `verify:migration-grants`.
- Authorized/unauthorized access reasoning was validated against RLS policies and grants for the admin, account, comment, chat, newsletter, download, and release surfaces.

Established controls that were verified as working (not assumed):

| Control | Result |
|---|---|
| RLS enabled on public tables | 44/44 |
| `SECURITY DEFINER` functions pin `search_path` | all |
| `is_admin()` source of truth | `public.user_roles` + `roles`, never `user_metadata` |
| Admin area gate | session + `is_admin()` + MFA AAL2 (`RequireAdmin`) |
| Media bucket uploads | admin-only (`0041`); strict MIME allowlist |
| Avatar bucket | owner-only, size/MIME limited (`0043`) |
| Redirect sinks (`/go/d`, `/go/r`, app release) | DB `CHECK` + client `http(s)`/`https` guards |
| OG/JSON-LD generation | `<`/`>`/`&` escaped; attributes escaped |
| Edge Function auth | timing-safe webhook secret or verified admin JWT + `is_admin()` |
| Service-role key | server-side only; never imported into `src/` |

---

## 2. Findings and remediation

### HIGH — Production dependency `react-router-dom@7.18.3` had known high-severity advisories

- **Evidence:** `npm audit` flagged `react-router` 7.18.3 (pulled in by the direct `react-router-dom` dependency) with high-severity XSS / prototype-pollution / DoS advisories patched in `>= 7.18.5`.
- **Fix:** upgraded `react-router-dom` to `^7.18.7` (`react-router` 7.18.7). `npm audit --omit=dev` now reports **0 vulnerabilities**.

### HIGH / CRITICAL (dev & build tooling) — remaining advisories in transitive build dependencies

- **Evidence:** before remediation the full audit reported 1 critical (`cross-spawn`) and 8 high (`vite`, `undici`, `ws`, `miniflare`, `sharp`, `brace-expansion`, `source-map-js`, `zod`), all confined to dev/build tooling, not shipped in `dist/`.
- **Fix:** `npm audit fix` (semver-compatible) refreshed the lockfile. Full `npm audit` now reports **0 vulnerabilities**. Production dependency tree (`npm audit --omit=dev`) is clean.

### LOW — Internal email normaliser exposed to `authenticated`

- **Evidence:** `0081` granted `EXECUTE ON public.normalize_account_email(text) TO authenticated`. It is only called from inside `SECURITY DEFINER` server functions; no client calls it.
- **Fix:** new append-only migration `0086_phase3_security_cleanup.sql` revokes it from `public, anon, authenticated`. `SECURITY DEFINER` callers are unaffected because they execute as their owner.

### Repaired (local, uncommitted) — corrupted `0085` line

- A local, uncommitted edit in `0085_phase2_production_hardening.sql` had replaced a comment with a `drop function` statement that would have dropped the newly created 3-argument `record_site_visit` and broken the subsequent grants.
- It was restored to the committed content. **No committed migration was modified, renamed, or deleted**; `git diff` for `0085` is empty.

### Accepted residual risks (not code fixes)

| ID | Severity | Item | Disposition |
|---|---|---|---|
| D1 | MEDIUM | Anonymous, unthrottled `record_app_download` / `record_product_download_event` / `record_site_visit` RPCs allow analytics inflation and unbounded `download_events` / `site_visits` growth. No user/IP is stored, so an in-DB limit cannot reliably identify a caller. | Accepted; mitigate at the platform layer (see §5). No confidentiality/integrity impact on user data. |
| D2 | MEDIUM | Visitor-path validation added in `0084`/`0085`; applying `0084` without `0085` leaves a window. | Apply `0084` and `0085` together (see §5). |
| D3 | LOW | Comment owners can hard-delete their own comments, losing the moderation trail. | Intentional product feature (UI confirm + RLS owner policy). Not changed. |
| D5 | LOW | Some admin analytics RPCs return empty/zero rather than raising for non-admins. | Informational; no data is disclosed. |
| D6 | INFORMATIONAL | Comment owner updates are protected by both an RLS policy and a trigger. | Defense in depth; kept. |

### Production schema drift (operational, not a code defect)

Production is missing `0082`, `0083`, `0084`, `0085` (latest applied: `0081`), while the frontend already depends on them. `0086` is new. These must be applied as an ordered set; `0084` and `0085` must not be split.

---

## 3. Files changed

| File | Change |
|---|---|
| `package.json` | `react-router-dom` `^7.18.3` → `^7.18.7` |
| `package-lock.json` | Lockfile refresh for the router fix and semver-compatible audit fixes |
| `supabase/migrations/0086_phase3_security_cleanup.sql` | New append-only migration: revoke `normalize_account_email` from client roles |
| `src/test/security-hardening-0086.test.ts` | Regression test for the `0086` contract and `SECURITY DEFINER` call path |
| `docs/audits/TECH_VISION_DZ_SECURITY_CLOSURE_2026-12-11.md` | This report |

No existing migration, feature, branding, content, legal document, or ownership notice was modified or removed. The pre-existing generated `public/sources.json` timestamp change from the build was left uncommitted as pre-existing working-tree state.

---

## 4. Verification results (exact)

| Check | Command | Result |
|---|---|---|
| Type check | `npx tsc -b` | PASS (no diagnostics) |
| Production build | `npm run build` | PASS — `tsc -b` + Vite build; OG prerender wrote 1598 article pages + homepage `<h1>`; 9 redirects |
| Lint | `npm run lint` | PASS (no output) |
| Tests | `npm test` | PASS — **132 test files, 1419 tests passed**, 0 failed, 0 errors |
| Migration grants | `npm run verify:migration-grants` | `STATUS: [PASS WITH NOTICES]` — 44 tables audited, no critical RLS gaps |
| Production dependency audit | `npm audit --omit=dev` | **0 vulnerabilities** |
| Full dependency audit | `npm audit` | **0 vulnerabilities** |
| Targeted regression | `npx vitest run src/test/security-hardening-0086.test.ts` | 3/3 passed |

Baseline for comparison: before remediation the suite reported 128 files / 1372 tests with 3 environment-level worker-start timeouts (not test failures), and `npm audit` reported 1 critical / 9 high / 13 moderate. The final run completed all files with no timeout errors.

---

## 5. Required production actions

1. **Apply migrations `0082` → `0086` in order**, in a single maintenance window, after a verified backup. In particular, apply `0084` and `0085` together (the `record_site_visit` overloads are created across both). Do not apply `0075` (intentionally skipped).
2. **Reconcile the remote migration history** before/after applying (see `TECH_VISION_DZ_SUPABASE_MIGRATION_RECONCILIATION.md`). The production project is missing local versions and must not be force-pushed over.
3. **Deploy the rebuilt frontend** (`npm run deploy`) so the patched `react-router` 7.18.7 bundle is live. No deploy was performed in this task.
4. **Add platform-level abuse throttling** for the anonymous tracking RPCs (`record_app_download`, `record_product_download_event`, `record_site_visit`) — for example Supabase rate limits / a WAF rule on `/rest/v1/rpc/*` — to close residual D1.
5. Rotate any secret that may have been exposed outside the repository; re-verify all Edge Function secrets are set with `supabase secrets set` (never committed).
6. Re-run `npm ci && npm run build && npm test` in CI on the exact commit that is deployed.

---

## 6. Commit and push

- **Branch:** `fix/phase2-comment-owner-visibility`, pushed to `origin` after the remediation commit.
- **Commit:** the remediation commit is the tip of that branch at hand-off; the exact SHA and push status are reported in the accompanying hand-off message (a commit cannot contain its own hash).
- This commit was **not** deployed to production, and **no production migration was applied**.

**Status: CONDITIONALLY CLOSED** — code remediation verified; production apply/deploy and abuse throttling remain operational actions.
