import { beforeEach, describe, expect, it, vi } from 'vitest'

const { fromMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
  },
}))

import { getPublishedArticlesPage } from '../lib/supabase/queries/articles'

type QueryResult = { data: unknown; error: unknown; count?: number | null }

// Chainable PostgREST builder mock: every filter method returns the builder and
// awaiting it resolves the configured result.
function queryChain(result: QueryResult) {
  const chain: Record<string, unknown> = {}
  for (const method of ['select', 'eq', 'order', 'range']) {
    chain[method] = vi.fn(() => chain)
  }
  Object.assign(chain, {
    then: (resolve: (value: QueryResult) => void) => {
      resolve(result)
    },
  })
  return chain
}

describe('getPublishedArticlesPage out-of-range pages', () => {
  beforeEach(() => {
    fromMock.mockReset()
  })

  it('returns the exact total instead of failing when the offset is past the last row', async () => {
    const pageChain = queryChain({
      data: null,
      error: { code: 'PGRST103', status: 416, message: 'Requested range not satisfiable' },
      count: null,
    })
    const countChain = queryChain({ data: null, error: null, count: 30 })
    fromMock.mockReturnValueOnce(pageChain).mockReturnValueOnce(countChain)

    const result = await getPublishedArticlesPage('arq', 999, 12)

    expect(result).toEqual({ items: [], total: 30 })
    expect(pageChain.range).toHaveBeenCalledWith(11976, 11987)
    // The fallback asks for the count only (head), never another row page.
    expect(countChain.select).toHaveBeenCalledWith(expect.any(String), {
      count: 'exact',
      head: true,
    })
  })

  it('still throws unrelated query errors', async () => {
    const failure = { code: 'XX000', message: 'boom' }
    fromMock.mockReturnValueOnce(queryChain({ data: null, error: failure }))

    await expect(getPublishedArticlesPage('arq', 1, 12)).rejects.toEqual(failure)
  })
})
