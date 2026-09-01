import { beforeEach, describe, expect, it, vi } from 'vitest'

// Mocked query layer so the dedup logic is exercised without Supabase.
const { incrementSpy } = vi.hoisted(() => ({
  incrementSpy: vi.fn(),
}))

vi.mock('../lib/supabase/queries/articles', () => ({
  incrementArticleViews: (...args: unknown[]) => incrementSpy(...args),
}))

import { resetViewTracking, trackArticleView } from '../lib/viewTracker'

describe('trackArticleView (client-side dedup)', () => {
  beforeEach(() => {
    resetViewTracking()
    incrementSpy.mockReset()
    incrementSpy.mockResolvedValue(undefined)
  })

  it('calls the RPC once for a single article', () => {
    trackArticleView('a1', 'slug-1')
    expect(incrementSpy).toHaveBeenCalledTimes(1)
  })

  it('dedupes rapid repeat calls for the same slug within the cooldown', () => {
    trackArticleView('a1', 'slug-1')
    trackArticleView('a1', 'slug-1')
    trackArticleView('a1', 'slug-1')
    expect(incrementSpy).toHaveBeenCalledTimes(1)
  })

  it('tracks distinct slugs independently', () => {
    trackArticleView('a1', 'slug-1')
    trackArticleView('a2', 'slug-2')
    expect(incrementSpy).toHaveBeenCalledTimes(2)
  })

  it('allows a new view after the cooldown elapses', async () => {
    vi.useFakeTimers()
    trackArticleView('a1', 'slug-1')
    expect(incrementSpy).toHaveBeenCalledTimes(1)

    // Resolve the in-flight request, then advance past the cooldown.
    await vi.runAllTimersAsync()
    vi.advanceTimersByTime(75_000)
    trackArticleView('a1', 'slug-1')
    expect(incrementSpy).toHaveBeenCalledTimes(2)
    vi.useRealTimers()
  })

  it('ignores a missing article id', () => {
    trackArticleView('', 'slug-1')
    expect(incrementSpy).not.toHaveBeenCalled()
  })
})