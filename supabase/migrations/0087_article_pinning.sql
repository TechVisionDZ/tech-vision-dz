-- ============================================================================
-- 0087_article_pinning.sql
--
-- Optional editorial pinning for articles.
--
--   * `pinned`       — article is shown in the homepage pinned section.
--   * `pin_priority` — lower values render first (0 is the default).
--
-- Security:
--   * RLS already limits article UPDATE to admins or the author's own draft.
--     That is row-level, so an author could otherwise flip the new flag on a
--     draft. A BEFORE UPDATE trigger rejects any change to the pin columns
--     unless the caller is an admin (server-side check via public.is_admin()).
--   * set_article_pinned() is the supported admin path; it re-checks is_admin()
--     and never trusts a client-supplied role.
--   * The public column grant is extended so the publishable key can read the
--     two flags for the homepage section (the anon allow-list from 0068 fails
--     closed on purpose).
-- ============================================================================

alter table public.articles
  add column if not exists pinned boolean not null default false;
alter table public.articles
  add column if not exists pin_priority integer not null default 0;

comment on column public.articles.pinned is
  'Editorial pin flag. Pinned articles are promoted to the homepage pinned section.';
comment on column public.articles.pin_priority is
  'Pinned display order; lower values render first.';

create index if not exists articles_pinned_priority_idx
  on public.articles (pin_priority asc, published_at desc)
  where status = 'published' and pinned = true;

-- ---------------------------------------------------------------------------
-- Column guard: only admins may change pin state, even through a direct UPDATE.
-- ---------------------------------------------------------------------------
create or replace function public.guard_article_pin_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if (new.pinned is distinct from old.pinned
        or new.pin_priority is distinct from old.pin_priority)
       and not public.is_admin() then
        raise exception 'Only administrators can change article pinning.';
    end if;
    return new;
end;
$$;

create trigger trg_articles_guard_pin_columns
    before update on public.articles
    for each row execute function public.guard_article_pin_columns();

-- Trigger functions are never called directly from a client.
revoke execute on function public.guard_article_pin_columns() from public;

-- ---------------------------------------------------------------------------
-- Admin RPC used by the article list.
-- ---------------------------------------------------------------------------
create or replace function public.set_article_pinned(
    p_article_id uuid,
    p_pinned boolean,
    p_priority integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_priority integer;
begin
    if not public.is_admin() then
        raise exception 'Only administrators can change article pinning.'
            using errcode = '42501';
    end if;

    if p_article_id is null then
        raise exception 'Article id is required.' using errcode = '22004';
    end if;

    v_priority := case when p_pinned then greatest(0, coalesce(p_priority, 0)) else 0 end;

    update public.articles
       set pinned = p_pinned,
           pin_priority = v_priority,
           updated_at = now()
     where id = p_article_id;

    if not found then
        raise exception 'Article not found.' using errcode = 'P0002';
    end if;

    return jsonb_build_object(
        'id', p_article_id,
        'pinned', p_pinned,
        'pin_priority', v_priority
    );
end;
$$;

revoke all on function public.set_article_pinned(uuid, boolean, integer) from public;
grant execute on function public.set_article_pinned(uuid, boolean, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Public read access for the new flags (0068's allow-list fails closed).
-- ---------------------------------------------------------------------------
grant select (pinned, pin_priority) on public.articles to anon;
