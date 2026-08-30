-- ============================================================================
-- 0016_verification.sql  (DIAGNOSTIC — read-only, does not modify schema)
--
-- Sanity checks that raise an exception if a core invariant is violated.
-- Run manually against a scratch/local database; it is safe to run against
-- the remote later. It performs no DDL and no writes to application tables.
--
-- Run with a postgres-level connection (the checks query catalogs, which RLS
-- does not restrict).
-- ============================================================================

do $$
declare
    v_count integer;
begin
    -- 1) Every V1 table exists.
    select count(*) into v_count
    from pg_tables
    where schemaname = 'public'
      and tablename in (
        'languages','roles','profiles','user_roles',
        'authors','author_translations',
        'categories','category_translations',
        'tags','tag_translations','article_tags',
        'articles','article_translations',
        'media','article_media',
        'comments','admin_audit_log'
      );

    if v_count <> 17 then
        raise exception 'Expected 17 V1 tables, found %.', v_count;
    end if;

    -- 2) RLS is enabled on every application table.
    select count(*) into v_count
    from pg_tables t
    where t.schemaname = 'public'
      and t.tablename in (
        'languages','roles','profiles','user_roles',
        'authors','author_translations',
        'categories','category_translations',
        'tags','tag_translations','article_tags',
        'articles','article_translations',
        'media','article_media',
        'comments','admin_audit_log'
      )
      and not t.rowsecurity;

    if v_count <> 0 then
        raise exception '% application table(s) do not have RLS enabled.', v_count;
    end if;

    -- 3) Admin audit log is RLS-guarded (no update/delete policies) and has
    --    the immutable trigger.
    select count(*) into v_count
    from pg_policies
    where tablename = 'admin_audit_log'
      and cmd in ('UPDATE', 'DELETE');

    if v_count <> 0 then
        raise exception 'admin_audit_log has % update/delete policy(ies); it must be immutable.', v_count;
    end if;

    select count(*) into v_count
    from pg_trigger
    where tgrelid = 'public.admin_audit_log'::regclass
      and tgname = 'trg_admin_audit_log_immutable'
      and not tgisinternal;

    if v_count = 0 then
        raise exception 'admin_audit_log immutability trigger is missing.';
    end if;

    -- 4) Language registry seeded correctly (ar primary).
    select count(*) into v_count
    from public.languages
    where is_primary = true;

    if v_count <> 1 then
        raise exception 'Expected exactly 1 primary language, found %.', v_count;
    end if;

    raise notice 'Verification passed: tables, RLS, audit immutability, and language seed all OK.';
end;
$$;
