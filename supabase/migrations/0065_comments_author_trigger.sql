-- ============================================================================
-- 0065_comments_author_trigger.sql
--
-- Root cause (P0-B1): comment submission is broken in production.
--   comments.author_id is uuid NOT NULL with no DEFAULT (0014), and the reader
--   insert policy (comments_insert_user, 0014) only enforces the value with a
--   WITH CHECK — it never supplies one. The client (CommentsSection) sends
--   only { article_id, body }, so every authenticated insert violates the
--   NOT NULL constraint and the UI swallows the error into a generic message.
--
-- Fix (DB-authoritative, additive): a BEFORE INSERT trigger derives author_id
-- from auth.uid() so the database, not the client, owns the column:
--   * an authenticated session stamps author_id with its own auth.uid(),
--     overwriting ANY client-supplied value → impersonation is impossible;
--   * a caller that reaches INSERT without a JWT identity (e.g. service_role)
--     must supply author_id explicitly, otherwise the insert is rejected;
--   * the existing RLS is untouched: comments_insert_user still forces
--     status = 'pending' for readers, so the moderation workflow is preserved,
--     and anon has no INSERT grant (0031) so unauthenticated inserts remain
--     impossible at the table-access level.
--
-- No table, policy, grant, or index is modified; only the trigger function,
-- the trigger, and a PUBLIC-execute revoke (mirroring 0001's set_updated_at).
-- ============================================================================

create or replace function public.set_comments_author_id()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if auth.uid() is not null then
        new.author_id := auth.uid();
    elsif new.author_id is null then
        raise exception 'comments.author_id is required for non-authenticated inserts';
    end if;
    return new;
end;
$$;

revoke all on function public.set_comments_author_id() from public;

create trigger trg_comments_author_id
    before insert on public.comments
    for each row execute function public.set_comments_author_id();