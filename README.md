# TECH VISION DZ

[![Website](https://img.shields.io/badge/website-techvisiondz.com-blue)](https://techvisiondz.com/)
[![GitHub](https://img.shields.io/badge/github-TechVisionDZ%2Ftech--vision--dz-informational)](https://github.com/TechVisionDZ/tech-vision-dz)

**Copyright © 2026 TECH VISION DZ. All Rights Reserved.**  
**Owned by Younes Meliani.**

## Overview

**TECH VISION DZ** is a production-grade, Arabic-first news and content platform targeting **Algerian users** and the wider Arab market. The platform delivers up-to-date coverage on technology, artificial intelligence, devices, software, innovations, tech reviews, and digital trends.

Built with **React 19**, **TypeScript**, and **Vite 8**, backed by **Supabase** (PostgreSQL, Row Level Security, Auth, and Storage), and hosted on **Cloudflare Workers**.

---

## Key Features

- **Public Site**: Home, news, article reader, categories, authors, tags, live search, about, mobile app download page, contact, privacy policy, terms of service, 404 page, and newsletter unsubscribe.
- **Protected Admin Dashboard**: Full content management across 27 admin views including dashboard analytics, article editor, categories, authors, tags, media manager, comments, messages, user management, audit logs, site analytics, newsletter campaigns, affiliate programs/links/clicks, download center, and site settings.
- **Authentication & Security**: Supabase Auth (email/password, social login, MFA/AAL), row-level security policies, and secure storage buckets (`media`, `avatars`).
- **Arabic & RTL Support**: Built-in support for Algerian Darija (`arq`), Arabic (`ar`), French (`fr`), and English (`en`), with proper `dir="rtl"` and logical CSS properties.
- **SEO & Performance**: Dynamic SEO metadata, auto-generated sitemaps (`public/sitemap.xml`), and prerendered Open Graph article pages for search engine crawlers.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 8, React Router 7, Tailwind CSS 4 (`@tailwindcss/vite`), and custom CSS design system.
- **Backend & Database**: Supabase (PostgreSQL, RLS, Storage, Edge Functions).
- **Hosting & Deployment**: Cloudflare Workers (`src/worker.ts`), Wrangler, and static asset pipeline.
- **Testing & Quality Assurance**: Vitest (jsdom environment), ESLint flat config, and automated build hooks.

---

## Repository Structure

```text
tech-vision-dz/
├── public/                  # Static assets, sitemap.xml, headers
├── src/
│   ├── admin/               # Admin dashboard views, components, queries
│   ├── components/          # Shared public UI components
│   ├── data/                # Fallback mock data and site configuration
│   ├── hooks/               # Custom React hooks (theme, pagination, etc.)
│   ├── layouts/             # Public layout shell (header, widgets, footer)
│   ├── lib/                 # Supabase client, queries, embeds, utilities
│   ├── pages/               # Public pages, auth, and user account areas
│   ├── types/               # TypeScript definitions
│   ├── App.tsx              # Centralized lazy-loaded route table
│   ├── main.tsx             # Application root and stylesheet imports
│   └── worker.ts            # Cloudflare Worker entry point
├── supabase/
│   ├── functions/           # Supabase Edge Functions (newsletter, push, translation)
│   └── migrations/          # Sequential SQL schema migrations
├── scripts/                 # Build hooks (sitemap, OG generation, video thumbnails)
├── package.json
├── vite.config.ts
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** (v20 or higher)
- **npm** (v10 or higher)
- **Git**

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/TechVisionDZ/tech-vision-dz.git
   cd tech-vision-dz
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase credentials in `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
   VITE_SITE_URL=http://localhost:5173
   ```

---

## Available Scripts

- `npm run dev` — Start the Vite local development server.
- `npm run build` — Run type-checking (`tsc -b`), generate sitemap/sources/thumbnails (`prebuild`), bundle with Vite (`vite build`), and prerender Open Graph pages (`postbuild`).
- `npm run lint` — Run ESLint across the codebase.
- `npm test` — Run unit and integration tests with Vitest.
- `npm run sitemap` — Generate `public/sitemap.xml`.
- `npm run video:thumbnails` — Decode and generate video preview frames using FFmpeg.
- `npm run deploy` — Build the project and deploy to Cloudflare Workers via Wrangler.

---

## Testing

The project includes an extensive Vitest test suite (`src/test/`) covering database migration contracts, security headers, routing, RPC functions, and components:

```bash
npm test
```

---

## License & Ownership

**Copyright © 2026 TECH VISION DZ. All Rights Reserved.**  
**Owned by Younes Meliani.**

This project is proprietary software. Unauthorized copying, modification, distribution, or commercial exploitation is strictly prohibited. See the [LICENSE](LICENSE) and [COPYRIGHT.md](COPYRIGHT.md) files for details.

---

## Links

- **Website**: [https://techvisiondz.com/](https://techvisiondz.com/)
- **GitHub Repository**: [https://github.com/TechVisionDZ/tech-vision-dz](https://github.com/TechVisionDZ/tech-vision-dz)
