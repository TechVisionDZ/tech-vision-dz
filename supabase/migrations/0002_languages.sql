-- ============================================================================
-- 0002_languages.sql
--
-- Base multilingual language registry. Arabic is the primary language.
-- French and English exist from day one. New languages are added by
-- inserting rows here; no schema change is required (core-row + translations
-- multilingual design guarantee).
--
-- NOTE: only the public-read policy is created here. Admin write policies
-- for this table are added in 0007_admin_policies_core.sql once the
-- public.is_admin() security-definer helper exists.
-- ============================================================================

create table if not exists public.languages (
    code          text primary key,
    name          text not null,
    native_name   text not null,
    is_rtl        boolean not null default false,
    is_active     boolean not null default true,
    is_primary    boolean not null default false,
    sort_order    integer not null default 0,
    created_at    timestamptz not null default now(),
    updated_at    timestamptz not null default now(),

    constraint languages_code_lowercase check (code = lower(code))
);

-- Exactly one primary language may be flagged (at most one true).
create unique index if not exists languages_single_primary_idx
    on public.languages (is_primary)
    where is_primary;

comment on column public.languages.is_primary is
    'At most one language may be flagged primary (Arabic). Enforced by a partial unique index.';

-- Stamp updated_at on changes.
create trigger trg_languages_updated_at
    before update on public.languages
    for each row execute function public.set_updated_at();

-- Seed the day-one languages. Arabic is the primary.
insert into public.languages (code, name, native_name, is_rtl, is_primary, sort_order)
values
    ('ar', 'Arabic',    'العربية',   true,  true,  10),
    ('fr', 'French',    'Français',  false, false, 20),
    ('en', 'English',   'English',   false, false, 30)
on conflict (code) do nothing;

alter table public.languages enable row level security;

-- Everyone (including anonymous visitors) can read active languages so the
-- UI can build its language switcher.
create policy "languages_select_public" on public.languages
    for select
    to anon, authenticated
    using (is_active = true);
