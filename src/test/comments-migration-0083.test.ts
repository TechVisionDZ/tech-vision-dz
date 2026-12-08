import { describe, expect, it } from 'vitest'
import migration0083 from '../../supabase/migrations/0083_comments_likes_reports_owner_edits.sql?raw'

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('0083 comments likes/reports/owner edits contract', () => {
  it('creates comment_likes with RLS and own insert/delete policies', () => {
    expect(re("create table if not exists public\\.comment_likes").test(migration0083)).toBe(true)
    expect(re("alter table public\\.comment_likes enable row level security").test(migration0083)).toBe(true)
    expect(re("create policy comment_likes_insert_own").test(migration0083)).toBe(true)
    expect(re("create policy comment_likes_delete_own").test(migration0083)).toBe(true)
  })

  it('creates comment_reports with unique reporter/comment and admin review policies', () => {
    expect(re("create table if not exists public\\.comment_reports").test(migration0083)).toBe(true)
    expect(re("comment_reports_unique unique \\(comment_id, reporter_user_id\\)").test(migration0083)).toBe(true)
    expect(re("create policy comment_reports_select_admin[\\s\\S]*?public\\.is_admin\\(\\)").test(migration0083)).toBe(true)
    expect(re("create policy comment_reports_update_admin").test(migration0083)).toBe(true)
  })

  it('guards owner comment updates from changing status/ownership', () => {
    const fn = migration0083.match(/create or replace function public\.guard_comment_owner_update\([\s\S]*?\$\$;/)?.[0] ?? ''
    expect(re("security definer").test(fn)).toBe(true)
    expect(re("set search_path = ''").test(fn)).toBe(true)
    expect(re("if public\\.is_admin\\(\\) then").test(fn)).toBe(true)
    expect(re("new\\.status is distinct from old\\.status").test(fn)).toBe(true)
    expect(re("new\\.author_id is distinct from old\\.author_id").test(fn)).toBe(true)
    expect(re("raise exception 'not allowed'").test(fn)).toBe(true)
  })

  it('allows owner delete policy and exposes like counts RPC', () => {
    expect(re("create policy comments_delete_own[\\s\\S]*?author_id = auth\\.uid\\(\\)").test(migration0083)).toBe(true)
    expect(re("create or replace function public\\.get_comment_like_counts").test(migration0083)).toBe(true)
  })
})
