-- ============================================================================
-- 0001_extensions_and_updated_at.sql
--
-- Shared primitives used by every later migration:
--   * pgcrypto extension (gen_random_uuid)
--   * reusable set_updated_at() trigger function for mutable tables
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- set_updated_at(): reusable "updated_at" stamping function.
--
-- Applied as a BEFORE UPDATE trigger on every mutable table that owns an
-- updated_at column. It is deliberately generic (no table-specific logic).
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

-- Not executable by untrusted roles; only used internally by triggers, so
-- revoke public execute as a precaution.
revoke all on function public.set_updated_at() from public;
