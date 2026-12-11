import { describe, expect, it } from 'vitest'
import migration from '../../supabase/migrations/0087_article_pinning.sql?raw'

describe('article pinning migration', () => {
  it('adds the pin columns and a priority index without dropping data', () => {
    expect(migration).toMatch(/add column if not exists pinned boolean not null default false/i)
    expect(migration).toMatch(/add column if not exists pin_priority integer not null default 0/i)
    expect(migration).toMatch(/where status = 'published' and pinned = true/i)
    expect(migration).not.toMatch(/drop column/i)
  })

  it('guards the pin columns with a server-side admin check', () => {
    expect(migration).toMatch(/create or replace function public\.guard_article_pin_columns\(\)/i)
    expect(migration).toMatch(/and not public\.is_admin\(\) then/i)
    expect(migration).toMatch(/raise exception 'Only administrators can change article pinning\.'/i)
  })

  it('exposes an admin RPC and extends the public column allow-list', () => {
    expect(migration).toMatch(
      /create or replace function public\.set_article_pinned\(\s*p_article_id uuid,\s*p_pinned boolean,\s*p_priority integer default 0/i,
    )
    expect(migration).toMatch(/if not public\.is_admin\(\) then/i)
    expect(migration).toMatch(
      /revoke all on function public\.set_article_pinned\(uuid, boolean, integer\) from public/i,
    )
    expect(migration).toMatch(
      /grant execute on function public\.set_article_pinned\(uuid, boolean, integer\) to authenticated/i,
    )
    expect(migration).toMatch(
      /grant select \(pinned, pin_priority\) on public\.articles to anon/i,
    )
  })
})
