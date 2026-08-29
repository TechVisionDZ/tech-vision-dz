# AGENTS.md — TECH VISION DZ

Development rules and conventions for this project. Read this before writing or modifying any code.

## Project Overview

**TECH VISION DZ** is a scalable news/content platform targeting **Algerian users**, built with **React + TypeScript + Vite**.

Planned features (not yet built): news/content platform, admin dashboard, authentication, articles, media, categories, authors, comments, and more.

**Backend:** Supabase (planned — NOT set up yet).
**Source of truth:** GitHub.

## Core Rules

1. **React + TypeScript + Vite only.** Do not introduce other frameworks (e.g. Next.js, Remix) without explicit justification.
2. **Supabase** will be the backend. Add the client and schema only when explicitly requested — do not create/connect Supabase prematurely.
3. **No secrets in code or Git.** Never commit API keys, passwords, database credentials, or any sensitive values to source code or version control. All environment variables must go through `.env` files (which are git-ignored) and be referenced via `import.meta.env`.
4. **GitHub is the source of truth.** Commits are pushed to `origin/main`. Keep the working tree clean and never commit generated/built artifacts.
5. **Do not delete or overwrite existing files unless absolutely necessary.** Prefer additive, minimal changes.
6. **No unjustified architectural decisions.** Keep the architecture simple and idiomatic for React + Vite. Introduce abstractions only when a real need exists.

## Arabic & RTL Support (IMPORTANT)

The website primarily targets Algerian users and must support Arabic and RTL.

- Use `dir="rtl"` / `lang="ar"` appropriately for Arabic content and `dir="ltr"` for Latin content.
- Design layouts to work correctly in both RTL and LTR (avoid hard-coded left/right positioning where possible; prefer logical CSS properties such as `margin-inline-start`, `padding-inline-end`, `inset-inline`).
- Ensure accessible internationalized labels and text.
- Plan for a language/locale mechanism (e.g. Arabic + French/English) when localization is introduced.

## Development Environment

- **Node/npm** package manager.
- Run the dev server: `npm run dev`
- **Build:** `npm run build` (type-check + vite build). Must pass before pushing.
- **Lint:** `npm run lint` (ESLint flat config). Must pass before pushing.

## Code Conventions

- Follow existing file conventions (see `src/`).
- TypeScript: the project uses strict, type-aware compiler options (see `tsconfig.app.json`). Avoid unused locals/parameters; use `verbatimModuleSyntax` (type-only imports with `import type` where appropriate).
- ESLint rules in `eslint.config.js` must remain satisfied; do not disable rules to work around errors.
- Do **not** add code comments unless necessary for clarity (per project style).
- Never add new dependencies without justification; check if an existing package already covers the need.

## Future Architecture Guidance (planned, not yet implemented)

When the feature set below is built, keep these in mind:

- **Scalability & maintainability:** organize `src/` into clear, feature-based modules (e.g. `features/articles`, `features/admin`, `features/auth`) rather than dumping everything in a few files.
- **Data layer:** centralize Supabase access and types in a dedicated module (`src/lib/supabase` + typed schema). Keep API queries separated from UI components.
- **Routing:** will need a router (e.g. React Router) for public site + admin dashboard. Introduce when routing is required.
- **Auth:** authentication via Supabase Auth; never store tokens in local source; protect admin/admin routes.
- **Environment variables:** use `.env` files with the `VITE_` prefix for anything needed client-side. Never commit `.env`.
