-- ============================================================================
-- 0088_polls.sql
--
-- Optional homepage poll management.
--
-- Tables:
--   polls                  — lifecycle (draft/published/archived) and window.
--   poll_translations      — localized question per language.
--   poll_options           — ordered answer options (language independent).
--   poll_option_translations — localized option label per language.
--   poll_votes             — one row per (poll, voter_key).
--   poll_vote_attempts      — private fixed-window counter per voter key.
--
-- Security model:
--   * All poll tables have RLS enabled.
--   * Public roles may read only published, in-window polls and their content.
--   * Administration is gated on public.is_admin() for every write.
--   * Votes are never inserted directly by clients. Every table privilege on
--     poll_votes is revoked from anon and authenticated; authenticated keeps
--     only SELECT (for the admin vote statistics, which RLS limits to
--     public.is_admin()). Voting goes through the SECURITY DEFINER function
--     vote_poll(), which validates the poll window and the option ownership,
--     and relies on a UNIQUE (poll_id, voter_key) constraint for atomic
--     duplicate protection.
--
-- Anonymous voting identity:
--   The browser generates a random UUID (src/lib/visitorId.ts) and stores it in
--   localStorage. This is a best-effort duplicate guard: clearing storage,
--   using another browser/device, or scripting the RPC with a fresh key can
--   produce additional votes. It is NOT a strong identity and does not stop
--   coordinated abuse.
--
-- Per-key rate limiting (see poll_vote_attempts below):
--   vote_poll() increments one shared row per voter_key with an atomic upsert,
--   so concurrent requests to different polls on the same key serialise on that
--   row and cannot exceed 10 counted attempts per one-minute fixed window.
--
--   Limits of this design (documented, not strong rate limiting):
--     1. The key is self-asserted by the client. An attacker who sends new
--        random keys is never limited; only one key is limited.
--     2. When the limit is hit the function raises an exception, which rolls
--        back the increment. The window is fixed: it starts at
--        window_started_at and ends one minute after that start, not one minute
--        after the tenth attempt. Rejected attempts are not counted and do not
--        extend the window, so the key stays blocked until the fixed window
--        ends and the next attempt starts a new one.
--     3. Attempts that fail poll/option validation before the counter runs are
--        not counted. Counted attempts are those that reach the insert step,
--        including duplicate votes on the same poll.
--     4. It is not per-IP and gives no protection against distributed abuse.
--   Real throttling needs a platform-level control (Supabase rate limits or a
--   WAF rule on /rest/v1/rpc/vote_poll).
-- ============================================================================

create table if not exists public.polls (
    id          uuid primary key default gen_random_uuid(),
    status      text not null default 'draft',
    starts_at   timestamptz,
    ends_at     timestamptz,
    created_by  uuid references auth.users (id) on delete set null,
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now(),

    constraint polls_status_check check (status in ('draft', 'published', 'archived')),
    constraint polls_window_check check (
        ends_at is null or starts_at is null or ends_at > starts_at
    )
);

create trigger trg_polls_updated_at
    before update on public.polls
    for each row execute function public.set_updated_at();

create index if not exists polls_active_idx
    on public.polls (status, starts_at, ends_at);

create table if not exists public.poll_translations (
    poll_id       uuid not null references public.polls (id) on delete cascade,
    language_code text not null references public.languages (code) on delete cascade,
    question      text not null,
    created_at    timestamptz not null default now(),
    updated_at    timestamptz not null default now(),
    primary key (poll_id, language_code)
);

create trigger trg_poll_translations_updated_at
    before update on public.poll_translations
    for each row execute function public.set_updated_at();

create table if not exists public.poll_options (
    id         uuid primary key default gen_random_uuid(),
    poll_id    uuid not null references public.polls (id) on delete cascade,
    sort_order integer not null default 0,
    created_at timestamptz not null default now()
);

create index if not exists poll_options_poll_idx
    on public.poll_options (poll_id, sort_order, created_at);

create table if not exists public.poll_option_translations (
    option_id     uuid not null references public.poll_options (id) on delete cascade,
    language_code text not null references public.languages (code) on delete cascade,
    label         text not null,
    primary key (option_id, language_code)
);

create table if not exists public.poll_votes (
    id         uuid primary key default gen_random_uuid(),
    poll_id    uuid not null references public.polls (id) on delete cascade,
    option_id  uuid not null references public.poll_options (id) on delete cascade,
    voter_key  text not null,
    created_at timestamptz not null default now(),

    constraint poll_votes_voter_key_len check (char_length(voter_key) between 8 and 128),
    constraint poll_votes_one_per_voter unique (poll_id, voter_key)
);

create index if not exists poll_votes_poll_idx on public.poll_votes (poll_id);
create index if not exists poll_votes_voter_recent_idx
    on public.poll_votes (voter_key, created_at desc);

-- Internal fixed-window attempt counter, one row per voter key. It exists so
-- that the per-key limit is atomic across concurrent requests and across
-- different polls. Only vote_poll() (SECURITY DEFINER) reads or writes it.
create table if not exists public.poll_vote_attempts (
    voter_key         text primary key,
    attempts          integer not null default 0,
    window_started_at timestamptz not null default now(),

    constraint poll_vote_attempts_key_len check (char_length(voter_key) between 8 and 128),
    constraint poll_vote_attempts_non_negative check (attempts >= 0)
);

-- An option must belong to the poll recorded on the vote.
create or replace function public.validate_poll_vote_option()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if not exists (
        select 1 from public.poll_options o
        where o.id = new.option_id and o.poll_id = new.poll_id
    ) then
        raise exception 'Poll option does not belong to this poll.'
            using errcode = '23514';
    end if;
    return new;
end;
$$;

create trigger trg_poll_votes_validate_option
    before insert on public.poll_votes
    for each row execute function public.validate_poll_vote_option();

-- Trigger functions are never called directly from a client.
revoke execute on function public.validate_poll_vote_option() from public;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.polls enable row level security;
alter table public.poll_translations enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_option_translations enable row level security;
alter table public.poll_votes enable row level security;
alter table public.poll_vote_attempts enable row level security;

create policy "polls_select_public" on public.polls
    for select
    to anon, authenticated
    using (
        status = 'published'
        and (starts_at is null or starts_at <= now())
        and (ends_at is null or ends_at > now())
    );

create policy "polls_select_admin" on public.polls
    for select to authenticated using (public.is_admin());
create policy "polls_insert_admin" on public.polls
    for insert to authenticated with check (public.is_admin());
create policy "polls_update_admin" on public.polls
    for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "polls_delete_admin" on public.polls
    for delete to authenticated using (public.is_admin());

create policy "poll_translations_select_public" on public.poll_translations
    for select to anon, authenticated
    using (
        exists (
            select 1 from public.polls p
            where p.id = poll_id
              and p.status = 'published'
              and (p.starts_at is null or p.starts_at <= now())
              and (p.ends_at is null or p.ends_at > now())
        )
    );
create policy "poll_translations_admin" on public.poll_translations
    for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "poll_options_select_public" on public.poll_options
    for select to anon, authenticated
    using (
        exists (
            select 1 from public.polls p
            where p.id = poll_id
              and p.status = 'published'
              and (p.starts_at is null or p.starts_at <= now())
              and (p.ends_at is null or p.ends_at > now())
        )
    );
create policy "poll_options_admin" on public.poll_options
    for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "poll_option_translations_select_public" on public.poll_option_translations
    for select to anon, authenticated
    using (
        exists (
            select 1
            from public.poll_options o
            join public.polls p on p.id = o.poll_id
            where o.id = option_id
              and p.status = 'published'
              and (p.starts_at is null or p.starts_at <= now())
              and (p.ends_at is null or p.ends_at > now())
        )
    );
create policy "poll_option_translations_admin" on public.poll_option_translations
    for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Votes: admin-only read. No client write policy: writes happen in vote_poll().
create policy "poll_votes_select_admin" on public.poll_votes
    for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
-- Public-facing poll columns only. `created_by` is an internal admin user id
-- and is deliberately not readable by anon or by non-admin authenticated
-- sessions (RLS already hides rows, but least privilege applies to columns
-- too). The admin UI only reads the columns listed here.
grant select (id, status, starts_at, ends_at, created_at, updated_at)
    on public.polls to anon, authenticated;

grant select on public.poll_translations,
                public.poll_options,
                public.poll_option_translations
    to anon, authenticated;

grant insert, update, delete on public.polls,
                                public.poll_translations,
                                public.poll_options,
                                public.poll_option_translations
    to authenticated;

-- Votes are read by admins only, through RLS. No role gets INSERT, UPDATE or
-- DELETE: vote_poll() (SECURITY DEFINER) owns every write.
revoke all on public.poll_votes from public, anon, authenticated;
grant select on public.poll_votes to authenticated;

-- Rate-limit state is internal to vote_poll(); deny all client access.
revoke all on public.poll_vote_attempts from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- get_active_poll(): public read of the newest active poll with counts.
-- ---------------------------------------------------------------------------
create or replace function public.get_active_poll(
    p_lang text default 'arq',
    p_voter_key text default null
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
    with active as (
        select p.*
        from public.polls p
        where p.status = 'published'
          and (p.starts_at is null or p.starts_at <= now())
          and (p.ends_at is null or p.ends_at > now())
        order by p.created_at desc
        limit 1
    )
    select case when a.id is null then null else jsonb_build_object(
        'id', a.id,
        'question', best_tr.question,
        'endsAt', a.ends_at,
        'totalVotes', (select count(*) from public.poll_votes v where v.poll_id = a.id),
        'hasVoted', case
            when p_voter_key is null or char_length(p_voter_key) < 8 then false
            else exists (
                select 1 from public.poll_votes v
                where v.poll_id = a.id and v.voter_key = p_voter_key
            )
        end,
        'options', coalesce((
            select jsonb_agg(jsonb_build_object(
                'id', o.id,
                'label', best_ot.label,
                'votes', (select count(*) from public.poll_votes v where v.option_id = o.id),
                'sortOrder', o.sort_order
            ) order by o.sort_order, o.created_at)
            from public.poll_options o
            join lateral (
                select t.label
                from public.poll_option_translations t
                where t.option_id = o.id
                order by (t.language_code = p_lang) desc, t.language_code
                limit 1
            ) best_ot on true
            where o.poll_id = a.id
        ), '[]'::jsonb)
    ) end
    from active a
    left join lateral (
        select t.question
        from public.poll_translations t
        where t.poll_id = a.id
        order by (t.language_code = p_lang) desc, t.language_code
        limit 1
    ) best_tr on true;
$$;

revoke all on function public.get_active_poll(text, text) from public;
grant execute on function public.get_active_poll(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- vote_poll(): validated, atomic, server-side vote.
-- ---------------------------------------------------------------------------
create or replace function public.vote_poll(
    p_poll_id uuid,
    p_option_id uuid,
    p_voter_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_poll public.polls%rowtype;
    v_inserted boolean := false;
    v_attempts integer;
begin
    if p_voter_key is null or char_length(p_voter_key) < 8 or char_length(p_voter_key) > 128 then
        raise exception 'Invalid voter key.' using errcode = '22023';
    end if;

    select * into v_poll
    from public.polls
    where id = p_poll_id
    for update;

    if v_poll.id is null then
        raise exception 'Poll not found.' using errcode = 'P0002';
    end if;
    if v_poll.status <> 'published'
       or (v_poll.starts_at is not null and v_poll.starts_at > now())
       or (v_poll.ends_at is not null and v_poll.ends_at <= now()) then
        raise exception 'Poll is not open.' using errcode = '22023';
    end if;

    if not exists (
        select 1 from public.poll_options o
        where o.id = p_option_id and o.poll_id = p_poll_id
    ) then
        raise exception 'Option does not belong to this poll.' using errcode = '22023';
    end if;

    -- Atomic fixed-window abuse guard: one shared counter row per voter key,
    -- whatever poll is targeted. The upsert locks the row, so concurrent
    -- requests with the same key increment serially and cannot race past the
    -- limit. See the header for the documented limits of this control.
    insert into public.poll_vote_attempts as a (voter_key, attempts, window_started_at)
    values (p_voter_key, 1, now())
    on conflict (voter_key) do update
        set attempts = case
                when a.window_started_at <= now() - interval '1 minute' then 1
                else a.attempts + 1
            end,
            window_started_at = case
                when a.window_started_at <= now() - interval '1 minute' then now()
                else a.window_started_at
            end
    returning a.attempts into v_attempts;

    if v_attempts > 10 then
        raise exception 'Too many vote attempts. Try again later.' using errcode = '53300';
    end if;

    insert into public.poll_votes (poll_id, option_id, voter_key)
    values (p_poll_id, p_option_id, p_voter_key)
    on conflict (poll_id, voter_key) do nothing;

    v_inserted := found;

    return jsonb_build_object(
        'pollId', p_poll_id,
        'voted', v_inserted,
        'alreadyVoted', not v_inserted,
        'totalVotes', (select count(*) from public.poll_votes v where v.poll_id = p_poll_id),
        'options', coalesce((
            select jsonb_agg(jsonb_build_object(
                'id', o.id,
                'votes', (select count(*) from public.poll_votes v where v.option_id = o.id)
            ) order by o.sort_order, o.created_at)
            from public.poll_options o
            where o.poll_id = p_poll_id
        ), '[]'::jsonb)
    );
end;
$$;

revoke all on function public.vote_poll(uuid, uuid, text) from public;
grant execute on function public.vote_poll(uuid, uuid, text) to anon, authenticated;
