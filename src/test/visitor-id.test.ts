import { beforeEach, describe, expect, it } from 'vitest'
import { getOrCreateVisitorId, VISITOR_ID_KEY } from '../lib/visitorId'

beforeEach(() => {
  window.localStorage.clear()
})

describe('getOrCreateVisitorId', () => {
  it('creates a UUID suitable for the site-visit RPC', () => {
    const id = getOrCreateVisitorId()

    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
    expect(window.localStorage.getItem(VISITOR_ID_KEY)).toBe(id)
  })

  it('replaces legacy or malformed stored identifiers', () => {
    window.localStorage.setItem(VISITOR_ID_KEY, 'legacy-uuid')

    const id = getOrCreateVisitorId()

    expect(id).not.toBe('legacy-uuid')
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
  })

  it('reuses a valid stored identifier', () => {
    const existing = '123e4567-e89b-42d3-a456-426614174000'
    window.localStorage.setItem(VISITOR_ID_KEY, existing)

    expect(getOrCreateVisitorId()).toBe(existing)
  })
})
