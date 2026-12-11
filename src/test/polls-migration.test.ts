import { describe, expect, it } from 'vitest'
import migration from '../../supabase/migrations/0088_polls.sql?raw'

describe('poll management migration', () => {
  it('creates the poll, translation, option and vote tables', () => {
    for (const table of [
      'polls',
      'poll_translations',
      'poll_options',
      'poll_option_translations',
      'poll_votes',
    ]) {
      expect(migration).toMatch(
        new RegExp(`create table if not exists public\\.${table}`, 'i'),
      )
    }
  })

  it('enables RLS on every poll table and scopes public reads to active polls', () => {
    for (const table of [
      'polls',
      'poll_translations',
      'poll_options',
      'poll_option_translations',
      'poll_votes',
    ]) {
      expect(migration).toMatch(
        new RegExp(`alter table public\\.${table} enable row level security`, 'i'),
      )
    }
    expect(migration).toMatch(/status = 'published'/)
    expect(migration).toMatch(/ends_at is null or ends_at > now\(\)/)
  })

  it('prevents duplicate votes with a unique constraint', () => {
    expect(migration).toMatch(/constraint poll_votes_one_per_voter unique \(poll_id, voter_key\)/i)
    expect(migration).toMatch(/poll_votes_voter_key_len check \(char_length\(voter_key\) between 8 and 128\)/i)
  })

  it('keeps direct vote writes closed and validates votes in a definer RPC', () => {
    expect(migration).toMatch(
      /revoke all on public\.poll_votes from public, anon, authenticated;/i,
    )
    expect(migration).toMatch(/grant select on public\.poll_votes to authenticated;/i)
    expect(migration).not.toMatch(/grant (insert|update|delete)[^;]*poll_votes/i)
    expect(migration).toMatch(
      /create or replace function public\.vote_poll\(\s*p_poll_id uuid,\s*p_option_id uuid,\s*p_voter_key text/i,
    )
    expect(migration).toMatch(/on conflict \(poll_id, voter_key\) do nothing/i)
    expect(migration).toMatch(
      /grant execute on function public\.vote_poll\(uuid, uuid, text\) to anon, authenticated/i,
    )
  })

  it('limits voting to published, in-window polls with matching options', () => {
    expect(migration).toMatch(/if v_poll\.status <> 'published'/i)
    expect(migration).toMatch(/raise exception 'Poll is not open\.'/i)
    expect(migration).toMatch(/where o\.id = p_option_id and o\.poll_id = p_poll_id/i)
    expect(migration).toMatch(/interval '1 minute'/)
  })

  it('rate limits every voter key atomically through a private counter table', () => {
    expect(migration).toMatch(
      /create table if not exists public\.poll_vote_attempts/i,
    )
    expect(migration).toMatch(
      /alter table public\.poll_vote_attempts enable row level security/i,
    )
    expect(migration).toMatch(
      /revoke all on public\.poll_vote_attempts from public, anon, authenticated;/i,
    )
    expect(migration).not.toMatch(/grant [^;]*poll_vote_attempts/i)
    expect(migration).toMatch(
      /insert into public\.poll_vote_attempts as a \(voter_key, attempts, window_started_at\)/i,
    )
    expect(migration).toMatch(/on conflict \(voter_key\) do update/i)
    expect(migration).toMatch(/returning a\.attempts into v_attempts/i)
    expect(migration).toMatch(/if v_attempts > 10 then/i)
  })
})
