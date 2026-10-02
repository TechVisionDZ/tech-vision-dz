# TECH VISION DZ

Technology-focused platform covering the latest in technology, artificial intelligence, devices, software, innovations, leaks, and upcoming technologies — published for Algeria and the wider Arab market. Built with React + TypeScript + Vite and backed by Supabase.

## Overview

This project is a news and content platform with:

- public-facing pages for articles, categories, authors, tags, search, and static content
- Arabic-first RTL layout and language-aware content rendering
- a protected admin dashboard for content and settings management
- Supabase authentication, PostgreSQL data, RLS policies, and storage
- SEO metadata and public site configuration powered by database settings

## Stack

### Frontend
- React 19
- TypeScript
- Vite
- React Router
- CSS and shared design-system styles

### Backend and data
- Supabase
- PostgreSQL
- Supabase Auth
- Supabase Storage
- Row Level Security (RLS)

### Tooling
- ESLint
- Vitest
- GitHub
- VS Code

## Project structure

```text
tech-vision-dz/
├── public/
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── admin/
│   │   ├── components/
│   │   ├── lib/
│   │   └── pages/
│   ├── components/
│   ├── data/
│   ├── hooks/
│   ├── layouts/
│   ├── lib/
│   │   └── supabase/
│   ├── pages/
│   ├── types/
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   └── ...
├── supabase/
│   └── migrations/
├── .env.example
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
├── README.md
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
└── .env.local (local-only, not committed)
```

## Local setup

### Prerequisites

- Node.js 20+
- npm
- Git
- A Supabase project configured for this app

### Install dependencies

```bash
npm install
```

### Required environment variables

Create a local `.env.local` file with the following variables:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
```

These values are client-safe, but they must match your Supabase project configuration.

### Run the app

```bash
npm run dev
```

## Build and validation

```bash
npm run build
npm run lint
npm test
```

## Security and deployment notes

- Never commit `.env` files or secrets.
- Do not use service-role credentials in the frontend.
- Admin access is controlled by Supabase Auth + RLS + PostgreSQL security definer helpers.
- The frontend should never be treated as the only authorization boundary.

## Supabase notes

- The project expects a configured Supabase project with the schema migrations in `supabase/migrations`.
- Storage bucket names and RLS policies must match the application expectations.
- Do not change production data or schema without review.

## Workflow

This project follows the repository flow:

```text
VS Code
   ↓
GitHub
   ↓
Supabase
```

Local development is done in VS Code, source control is managed in GitHub, and Supabase provides auth, database, and storage services.

## Production readiness checklist

Before deployment, verify:

- required env vars are present in the target environment
- Supabase Auth is configured for admin users
- database RLS policies allow only intended access
- storage bucket and policies are valid
- admin routes are protected by backend rules
- site metadata and SEO configuration are valid
