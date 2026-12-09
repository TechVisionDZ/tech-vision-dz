# AGENTS.md — TECH VISION DZ

Development rules and conventions for this project. Read this before writing or modifying any code.

## Project Overview

**TECH VISION DZ** is a production Arabic-first news/content platform targeting **Algerian users**, built with **React + TypeScript + Vite** and backed by **Supabase**.

The platform is fully implemented and deployed. It includes:

- a public site: home, news, article, category, author, tag, search, about, app, contact, privacy, terms, 404, and newsletter-unsubscribe pages
- a protected admin dashboard: dashboard, articles + editor, categories, authors, tags, media, comments, messages, users, audit log, site analytics, newsletter + campaigns, affiliate programs/links/clicks, downloads, settings
- Supabase Auth (email/password, social login, MFA/AAL), PostgreSQL, Row Level Security, and Storage
- a user account area (overview, saved articles, security) and auth pages (login, register, forgot, MFA challenge, recover)
- SEO metadata, a generated sitemap, and prerendered per-article Open Graph pages
- Cloudflare Workers hosting via Wrangler

**Source of truth:** GitHub (`origin/main`).

## Core Rules

1. **React + TypeScript + Vite only.** Do not introduce other frameworks (e.g. Next.js, Remix) without explicit justification.
2. **Supabase is the backend and is already wired.** Never expose the service-role key to the client; the frontend uses only the publishable/anon key plus RLS and PostgreSQL security-definer helpers.
3. **No secrets in code or Git.** Never commit API keys, passwords, database credentials, or Edge Function secrets. Client-side variables go in `.env` / `.env.local` (git-ignored) and are read via `import.meta.env`; server-side values are set with `supabase secrets set`.
4. **GitHub is the source of truth.** Commits are pushed to `origin/main`. Keep the working tree clean and never commit generated/built artifacts or local caches.
5. **Do not delete or overwrite existing files unless absolutely necessary.** Prefer additive, minimal changes.
6. **Do not delete, rename, or rewrite existing Supabase migrations.** Migrations are an append-only history. A "superseded" migration still determines what an already-provisioned database contains. See the migration contract below.
7. **No unjustified architectural decisions.** Keep the architecture simple and idiomatic for React + Vite. Introduce abstractions only when a real need exists.
8. **Microsoft Fluent 2 is permanently abandoned.** The Fluent redesign was evaluated in 2026 and rejected. Do not reintroduce Fluent UI packages, Fluent design tokens, or Fluent compatibility layers. The current design system (Tailwind CSS 4 + `src/index.css` tokens) is the production design.

## Architecture

### Frontend

- **React 19** + **TypeScript** + **Vite 8**
- **React Router 7** — all routing is centralised in `src/App.tsx`. Every page is loaded with `lazy()` + `Suspense`; there is no router config file to keep in sync.
- **Tailwind CSS 4 & CSS Design Tokens** — Tailwind CSS 4 is integrated via `@tailwindcss/vite`, alongside custom design tokens and stylesheets imported in `src/main.tsx`:
  - `src/index.css` — Tailwind directives, design tokens (`--color-*`, `--space-*`, `--radius-*`, `--font-*`), and global resets
  - `src/components/design-system.css` — primitives (`.container`, `.button`, …)
  - `src/components/components.css` — shared components
  - `src/pages/pages.css` — page-level styles
  - `src/admin/admin.css` — the separate admin visual shell (sidebar + topbar), reusing the shared tokens
- **RTL-first** — see the Arabic & RTL section below.

### Source layout

```text
src/
├── App.tsx                  # route table (all routes) + providers
├── main.tsx                 # React root, imports the 4 stylesheets
├── worker.ts                # Cloudflare Worker entry (see Deployment)
├── index.css
├── admin/
│   ├── components/          # AdminLayout, RequireAdmin, ArticleEditor/, Taxonomy/
│   ├── lib/                 # adminQueries.ts, useAsyncData, format, errors, auth shim
│   ├── pages/               # 27 admin pages
│   └── admin.css
├── components/              # shared public components + components.css
├── data/mock.ts             # fallback site settings used by src/lib/site.ts
├── hooks/                   # useTheme, usePagedList
├── layouts/PublicLayout.tsx # public shell: header, widgets, footer
├── lib/
│   ├── supabase/            # client.ts, types.ts, storage.ts, mappers.ts, queries/
│   ├── embeds/              # embed parsing + rendering for article bodies
│   └── *.ts(x)              # locale, origin, seo, site, auth, pagination, …
├── pages/                   # public pages, auth/, account/
├── types/
└── test/                    # 127 Vitest files (jsdom)
```

Conventions worth preserving:

- **Queries live in `src/lib/supabase/queries/`** and are re-exported from `queries/index.ts`. Keep API access out of components.
- **`src/lib/site.ts` exposes the site settings context.** `src/data/mock.ts` is only a fallback when the database row is unavailable.
- **`src/admin/lib/auth.ts` is a compatibility re-export shim** for `src/lib/auth-context.ts`, `AuthProvider.tsx`. The real implementation lives in `src/lib` so public components never import admin internals.
- **Storage buckets:** `media` (`src/lib/supabase/storage.ts`) and `avatars` (`src/lib/avatar.ts`).

### Backend — Supabase

- **`supabase/migrations/`** — 84 sequential migrations (`0001` … `0085`; the number `0079` is unused), covering schema, RLS, grants, security hardening, published-article RPCs, affiliate/download tracking, newsletter delivery, translations, and site-visit analytics.
- **`supabase/functions/`** — four Edge Functions:
  - `send-newsletter/` — campaign delivery through Resend with per-recipient delivery logging
  - `newsletter-autosend/` — scheduled sender for queued campaigns (see `.github/workflows/newsletter-autosend.yml`)
  - `send-push-notification/` — web-push delivery with a queue claim (see `.github/workflows/push-notification-recovery.yml`)
  - `translate-article/` — invoked by a database webhook; translates articles into the target languages
- **`supabase/config.toml`** — CLI project config; every function declares `verify_jwt = false` because each verifies its own secrets/JWTs in code.
- **`supabase/rollback/`** — manual rollback SQL for specific migrations. Keep and extend as needed; never remove.

#### Migration contract (important)

The Vitest suite reads migrations as raw text, not as live SQL:

- `src/test/published-article-rpc-contract.test.ts` globs **every** migration (`import.meta.glob('../../supabase/migrations/*.sql')`), sorts them by numeric prefix, takes the **last** `CREATE OR REPLACE` of `public.get_published_article_by_slug`, and asserts it exposes the exact canonical key set.
- `src/test/article-privacy.test.tsx` and `src/test/article-listing-cards-migration.test.ts` do the same for other functions.

Consequences:

- A migration that is functionally superseded may still be the last definition in the chain. **Never delete a migration**, even an obviously buggy or superseded one — fix forward with a new migration instead.
- When a later migration restores a column or field, update the contract test's expectation at the same time. Several migrations exist purely to repair accidental drops.

### Deployment — Cloudflare Workers

- **`wrangler.jsonc`** — `main: ./src/worker.ts`, assets served from `./dist/`, SPA fallback, and `run_worker_first: ["/*", …]` with negations for `/assets`, `/images`, fonts and other static files.
- **`src/worker.ts`** — the Worker sees every navigation before the assets pipeline. It resolves the visitor country (`/country`, geo headers), gates unknown app paths with a real 404 instead of the SPA shell, and leaves private routes to the client router. Hashed assets, images and fonts bypass it.
- **`public/_headers`** — the **active** security-header source for Cloudflare, including the Content-Security-Policy. `src/test/csp-security.test.ts` asserts against this file, so CSP changes must update it in the same commit.
- **`deploy/security-headers.conf`** — the older nginx/Hostinger alternative. It is documentation only; the deployed headers come from `public/_headers`.
- **`npm run deploy`** — `npm run build` followed by `wrangler deploy`.

### Build pipeline

```text
npm run build  →  prebuild: scripts/generate-sitemap.mjs  →  tsc -b && vite build
               →  postbuild: scripts/generate-og.mjs
```

- **`scripts/generate-sitemap.mjs`** writes `public/sitemap.xml` from the database plus the static route list. The origin comes from `VITE_SITE_URL` (never from `.env.local`).
- **`scripts/generate-og.mjs`** prerenders per-article Open Graph pages into `dist/` because crawlers do not execute JavaScript. It injects a static `<h1>` into `#root`; `src/test/generate-og-static-h1-runtime.test.mjs` proves React replaces it so exactly one `<h1>` ships.
- **`scripts/sync-app-release.mjs`** syncs Android release metadata from GitHub Releases into the tracked `src/lib/app-release.generated.json` (configuration in `src/lib/app-release.config.ts`).
- `public/sitemap.xml` is **tracked** and is regenerated by the build. Expect it to change during `npm run build`.

### Video preview frames

`scripts/generate-video-thumbnails.mjs` (`npm run video:thumbnails`, also part
of `prebuild`) decodes a real frame out of every published uploaded MP4 with
FFmpeg — 1.5–3s in first, then an even grid across the clip, skipping near-black
and flat frames — writes an optimised 640×360 JPEG to
`public/media/video-thumbnails/`, and records the video-object → poster mapping
in `src/lib/video-thumbnails.generated.json`. `src/lib/videoThumbnail.ts` reads
that mapping after the editorial cover and before provider stills.

- FFmpeg is the pinned `ffmpeg-static` **devDependency** (`5.3.0`, exact), so
  `npm ci` provides the same binary on Windows, macOS, Linux and CI; it is
  build tooling only and never ships in `dist/`. Its install script is approved
  explicitly via `allowScripts` in `package.json` because npm 12 blocks
  dependency install scripts by default. Resolution order is `FFMPEG_PATH` →
  the packaged binary → a system `ffmpeg` on `PATH`. When none is available the
  step warns and keeps the committed posters, so a build never fails because of
  it; CI additionally runs `npm run video:thumbnails -- --check-ffmpeg` to fail
  fast if the binary is missing.
- Posters live in `public/` (and are committed, like `public/sitemap.xml`)
  because the `media` bucket's INSERT policy is admin-only: a build holds only
  the publishable key and cannot upload there.
- A newly published uploaded video therefore gets a real preview frame on the
  next `npm run build`, or immediately after `npm run video:thumbnails`.

### GitHub Actions

Six workflows in `.github/workflows/`:

- **`og-deploy.yml`** — regenerates the SEO artifacts and deploys to Cloudflare. Triggers: `workflow_dispatch`, a `*/45 * * * *` cron safety net, and `repository_dispatch` (`article-updated`, reserved for a future Supabase → GitHub sender that does not exist yet). Uses `permissions: contents: read`; it deploys but never commits the regenerated sitemap back.
- **`sync-app-release.yml`** — validates and commits the Android release metadata. Runs only on `workflow_dispatch` or a daily cron, stages **only** `src/lib/app-release.generated.json`, and enforces a strict `versionCode` increase before committing.

- **`sync-noor-release.yml`** — validates and commits the NOOR release metadata.
- **`newsletter-autosend.yml`** — cron sender for queued newsletter campaigns.
- **`push-notification-recovery.yml`** — cron recovery for the push-notification queue.
- **`verify-migrations.yml`** — applies pending migrations against a throwaway database to prove the chain still runs.

Required secrets (never committed): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`.

## Arabic & RTL Support (IMPORTANT)

The website primarily targets Algerian users and must support Arabic and RTL.

- Source language is **`arq`** (Algerian Darija); supported languages are `arq`, `ar`, `en`, `fr`. `src/lib/locale.ts` owns the mapping between DB codes, BCP-47 (`ar-DZ`), OG locales (`ar_DZ`), and `dir` values.
- Use `dir="rtl"` / `lang="ar"` appropriately for Arabic content and `dir="ltr"` for Latin content.
- Design layouts to work correctly in both RTL and LTR (avoid hard-coded left/right positioning where possible; prefer logical CSS properties such as `margin-inline-start`, `padding-inline-end`, `inset-inline`). `src/index.css` provides `--dir-sign` for directional nudges.
- Ensure accessible internationalized labels and text.

## Development Environment

- **Node 20+** / **npm**. Do not add dependencies without justification; check whether an existing package already covers the need.
- **Dev server:** `npm run dev`
- **Build:** `npm run build` (type-check + Vite build, with sitemap/OG hooks).
- **Lint:** `npm run lint` (ESLint flat config, `eslint.config.js`).
- **Type-check:** `npx tsc -b`.
- **Tests:** `npm test` (Vitest + jsdom, setup file `src/test/setup.ts`). Tests live in `src/test/` and may read source files or migrations as raw text.

`npm run build` and `npm run lint` must pass before pushing. Never run `git clean` or `git reset` — the working tree may contain uncommitted work in progress (for example pending migrations or in-progress ad integrations).

## Code Conventions

- Follow existing file conventions (see `src/`).
- TypeScript: the project uses strict, type-aware compiler options (see `tsconfig.app.json`). Avoid unused locals/parameters; use `verbatimModuleSyntax` (type-only imports with `import type` where appropriate).
- ESLint rules in `eslint.config.js` must remain satisfied; do not disable rules to work around errors.
- Do **not** add code comments unless necessary for clarity (per project style).
- Prefer named exports (`export function X`, `export interface X`) to match the existing style.
- Do not add new dependencies without justification.

## Testing Conventions

- Keep tests in `src/test/`, named `<area>-<subject>.test.ts(x)` or `.test.mjs` for script tests.
- Migration behaviour is tested by reading the `.sql` files with `?raw` imports or an `import.meta.glob` chain — assert against the **text**, not a live database.
- When adding a migration that changes a published RPC document, update `src/test/published-article-rpc-contract.test.ts` in the same change.
- When changing the CSP, update `public/_headers` and keep `src/test/csp-security.test.ts` passing.
