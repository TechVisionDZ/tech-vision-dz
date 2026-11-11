import { beforeEach, describe, expect, it, vi } from 'vitest'

// ---------------------------------------------------------------------------
// Campaign query layer tests (frontend, mocked Supabase client) + admin
// authorization contract pinned against App.tsx and AdminLayout.tsx source.
//
// The CRUD queries are thin passthroughs, so we verify the mapping shapes,
// the invoke wrapper contract and error translation, and that the new admin
// routes live inside the RequireAdmin/AdminLayout guard.
// ---------------------------------------------------------------------------

// ---- chain builder (minimal supabase-js query simulation) ------------------

function buildChain(resolved: unknown) {
  const chain = {
    then: (resolve: (value: unknown) => void) =>
      resolve(typeof resolved === 'object' && resolved !== null ? resolved : { data: null, error: null }),
    select: () => chain,
    insert: (...args: unknown[]) => {
      if (args[0] && typeof args[0] === 'object') insertPayload = args[0]
      return chain
    },
    update: () => chain,
    delete: () => chain,
    eq: () => chain,
    in: () => chain,
    is: () => chain,
    ilike: () => chain,
    order: () => chain,
    limit: () => chain,
    range: () => chain,
    single: () => chain,
    maybeSingle: () => chain,
  }
  return chain
}

// A paging-aware chain: each awaited query resolves the rows for the range set
// on THAT chain instance, so a multi-page loop can be simulated precisely.
// `sizes` maps a page offset to the page the server should return (used to
// simulate full pages, a final short page, and an empty list).
function buildPagedChain(pages: Record<number, unknown[]>) {
  const chain: Record<string, unknown> = {}
  let from = 0
  chain.then = (resolve: (value: unknown) => void) =>
    resolve({ data: pages[from] ?? [], error: null })
  for (const method of ['select', 'eq', 'order', 'limit', 'single', 'maybeSingle']) {
    chain[method] = () => chain
  }
  chain.range = (nextFrom: number) => {
    from = nextFrom
    return chain
  }
  return chain as { then: (r: (v: unknown) => void) => void }
}

let insertPayload: unknown = null

const { fromMock, invokeMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  invokeMock: vi.fn(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
    functions: { invoke: (...args: unknown[]) => invokeMock(...args) },
  },
  SUPABASE_CONFIG_ERROR: 'mocked for tests',
  isSupabaseConfigured: true,
  getSupabaseClient: () => ({
    from: (...args: unknown[]) => fromMock(...args),
    functions: { invoke: (...args: unknown[]) => invokeMock(...args) },
  }),
}))

import {
  createNewsletterCampaign,
  deleteNewsletterCampaign,
  getAdminActiveNewsletterSubscriberCount,
  getAdminNewsletterCampaign,
  getAdminNewsletterCampaigns,
  getAdminNewsletterDeliveryRows,
  sendNewsletterCampaign,
  summarizeCampaignDeliveries,
  updateNewsletterCampaign,
  type AdminNewsletterDeliveryRow,
} from '../admin/lib/adminQueries'

// ---- authorization contract tests ------------------------------------------

import appSource from '../../src/App.tsx?raw'
import adminLayoutSource from '../admin/components/AdminLayout.tsx?raw'
import getAdminNewsletterDeliveryRowsSource from '../admin/lib/adminQueries.ts?raw'

// ---- helpers ---------------------------------------------------------------

function campaignRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'c-1',
    subject: 'test subject',
    status: 'draft',
    created_by: 'u-1',
    recipient_count: 0,
    sent_count: 0,
    failed_count: 0,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    sent_at: null,
    ...overrides,
  }
}

function deliveryRow(
  overrides: Partial<AdminNewsletterDeliveryRow> = {},
): AdminNewsletterDeliveryRow {
  return {
    id: 'dl-1',
    subscriber_id: 'sub-1',
    email: 'user@example.com',
    status: 'sent',
    provider_message_id: 'msg-1',
    error_text: null,
    attempted_at: '2026-01-01T00:00:00Z',
    sent_at: '2026-01-01T00:00:01Z',
    is_test: false,
    ...overrides,
  }
}

// ---- tests -----------------------------------------------------------------

describe('campaign queries (frontend, mocked client)', () => {
  beforeEach(() => {
    fromMock.mockReset()
    invokeMock.mockReset()
    insertPayload = null
  })

  it('getAdminNewsletterCampaigns returns the mapped list', async () => {
    const row = campaignRow()
    fromMock.mockReturnValue(buildChain({ data: [row], error: null }))
    const result = await getAdminNewsletterCampaigns()
    expect(result).toEqual([row])
  })

  it('getAdminNewsletterCampaign returns the detail shape', async () => {
    const row = campaignRow({ html_content: '<p>hi</p>', text_content: null })
    fromMock.mockReturnValue(buildChain({ data: row, error: null }))
    const result = await getAdminNewsletterCampaign('c-1')
    expect(result?.html_content).toBe('<p>hi</p>')
  })

  it('getAdminNewsletterCampaign returns null when the row is missing', async () => {
    fromMock.mockReturnValue(buildChain({ data: null, error: null }))
    const result = await getAdminNewsletterCampaign('missing')
    expect(result).toBeNull()
  })

  it('getAdminNewsletterDeliveryRows maps the delivery shape', async () => {
    const row = deliveryRow()
    fromMock.mockReturnValue(buildChain({ data: [row], error: null }))
    const result = await getAdminNewsletterDeliveryRows('c-1')
    expect(result[0].is_test).toBe(false)
    expect(result[0].provider_message_id).toBe('msg-1')
  })

  it('getAdminActiveNewsletterSubscriberCount uses the head-count shape', async () => {
    fromMock.mockReturnValue(buildChain({ count: 42, error: null }))
    const count = await getAdminActiveNewsletterSubscriberCount()
    expect(count).toBe(42)
  })

  it('createNewsletterCampaign inserts and returns the new id', async () => {
    fromMock.mockReturnValue(buildChain({ data: { id: 'c-2' }, error: null }))
    const input = { subject: 'new', html_content: '<p></p>', text_content: null }
    const id = await createNewsletterCampaign(input)
    expect(id).toBe('c-2')
    expect(insertPayload).toMatchObject(input)
  })

  it('updateNewsletterCampaign resolves and throws on PostgREST error', async () => {
    fromMock.mockReturnValueOnce(buildChain({ error: null }))
    await expect(
      updateNewsletterCampaign('c-1', { subject: 'x', html_content: '<p>x</p>', text_content: null }),
    ).resolves.toBeUndefined()

    fromMock.mockReturnValueOnce(buildChain({ error: { code: '42501' } }))
    await expect(
      updateNewsletterCampaign('c-1', { subject: 'x', html_content: '<p>x</p>', text_content: null }),
    ).rejects.toThrow()
  })

  it('deleteNewsletterCampaign resolves and throws on error', async () => {
    fromMock.mockReturnValueOnce(buildChain({ error: null }))
    await expect(deleteNewsletterCampaign('c-1')).resolves.toBeUndefined()

    fromMock.mockReturnValueOnce(buildChain({ error: { code: '42501' } }))
    await expect(deleteNewsletterCampaign('c-1')).rejects.toThrow()
  })

  it('sendNewsletterCampaign invokes with the admin session token and test_mode flag', async () => {
    invokeMock.mockResolvedValue({ data: { ok: true, sent: 1 }, error: null })
    const result = await sendNewsletterCampaign('c-1', 'access-token', true)
    expect(result.ok).toBe(true)
    expect(invokeMock).toHaveBeenCalledWith(
      'send-newsletter',
      expect.objectContaining({
        headers: { Authorization: 'Bearer access-token' },
        body: { campaign_id: 'c-1', test_mode: true },
      }),
    )
  })

  it('sendNewsletterCampaign translates Supabase FunctionsHttpError context payloads', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: {
        context: {
          json: async () => ({ error: 'cannot exceed 100' }),
        },
      },
    })
    await expect(sendNewsletterCampaign('c-1', 'token')).rejects.toThrow('cannot exceed 100')
  })

  it('sendNewsletterCampaign rethrows plain Errors unchanged', async () => {
    invokeMock.mockResolvedValue({ data: null, error: new Error('network failure') })
    await expect(sendNewsletterCampaign('c-1', 'token')).rejects.toThrow('network failure')
  })

  it('getAdminNewsletterCampaigns throws on PostgREST error', async () => {
    fromMock.mockReturnValue(buildChain({ error: { code: 'PGRST116', message: 'fail' } }))
    await expect(getAdminNewsletterCampaigns()).rejects.toThrow('fail')
  })

  it('getAdminActiveNewsletterSubscriberCount throws on PostgREST error', async () => {
    fromMock.mockReturnValue(buildChain({ count: null, error: { message: 'db' } }))
    await expect(getAdminActiveNewsletterSubscriberCount()).rejects.toThrow('db')
  })
})

describe('summarizeCampaignDeliveries (unique recipients vs. attempts)', () => {
  it('counts one unique recipient per subscriber across retries', () => {
    // Same subscriber fails once, then succeeds on a retry: the delivery log
    // holds two rows, but there is still exactly one recipient.
    const summary = summarizeCampaignDeliveries([
      deliveryRow({ id: 'dl-1', subscriber_id: 'sub-1', status: 'failed' }),
      deliveryRow({ id: 'dl-2', subscriber_id: 'sub-1', status: 'sent' }),
    ])
    expect(summary.uniqueRecipients).toBe(1)
    expect(summary.delivered).toBe(1)
    expect(summary.failed).toBe(0)
    expect(summary.attempts).toBe(2)
  })

  it('classifies a recipient that never succeeded as failed (not delivered)', () => {
    const summary = summarizeCampaignDeliveries([
      deliveryRow({ id: 'dl-1', subscriber_id: 'sub-1', status: 'failed' }),
      deliveryRow({ id: 'dl-2', subscriber_id: 'sub-1', status: 'failed' }),
    ])
    expect(summary.uniqueRecipients).toBe(1)
    expect(summary.delivered).toBe(0)
    expect(summary.failed).toBe(1)
    expect(summary.attempts).toBe(2)
  })

  it('splits distinct recipients into delivered / failed / queued buckets', () => {
    const summary = summarizeCampaignDeliveries([
      deliveryRow({ id: 'dl-1', subscriber_id: 'sub-1', status: 'sent' }),
      deliveryRow({ id: 'dl-2', subscriber_id: 'sub-2', status: 'failed' }),
      deliveryRow({ id: 'dl-3', subscriber_id: 'sub-3', status: 'queued' }),
    ])
    expect(summary.uniqueRecipients).toBe(3)
    expect(summary.delivered).toBe(1)
    expect(summary.failed).toBe(1)
    expect(summary.queued).toBe(1)
    expect(summary.attempts).toBe(3)
  })

  it('excludes test deliveries from every statistic', () => {
    const summary = summarizeCampaignDeliveries([
      deliveryRow({ id: 'dl-1', subscriber_id: 'sub-1', status: 'sent' }),
      deliveryRow({ id: 'dl-2', subscriber_id: 'test-sub', status: 'sent', is_test: true }),
    ])
    expect(summary.uniqueRecipients).toBe(1)
    expect(summary.delivered).toBe(1)
    expect(summary.attempts).toBe(1)
  })

  it('falls back to the normalized email when subscriber_id is null', () => {
    // A deleted subscriber leaves subscriber_id NULL (0062 ON DELETE SET NULL);
    // the notification email is then the only identity.
    const summary = summarizeCampaignDeliveries([
      deliveryRow({
        id: 'dl-1',
        subscriber_id: null,
        email: 'User@Example.com',
        status: 'failed',
      }),
      deliveryRow({
        id: 'dl-2',
        subscriber_id: null,
        email: 'user@example.com',
        status: 'sent',
      }),
    ])
    expect(summary.uniqueRecipients).toBe(1)
    expect(summary.delivered).toBe(1)
    expect(summary.attempts).toBe(2)
  })

  it('prefers subscriber_id over email for identity', () => {
    // Two different subscribers that happen to share an email string must not
    // be merged when their subscriber ids differ.
    const summary = summarizeCampaignDeliveries([
      deliveryRow({ id: 'dl-1', subscriber_id: 'sub-1', email: 'a@example.com', status: 'sent' }),
      deliveryRow({ id: 'dl-2', subscriber_id: 'sub-2', email: 'a@example.com', status: 'sent' }),
    ])
    expect(summary.uniqueRecipients).toBe(2)
  })

  it('handles null, undefined and empty inputs safely', () => {
    for (const input of [null, undefined, []]) {
      const summary = summarizeCampaignDeliveries(input)
      expect(summary).toEqual({
        uniqueRecipients: 0,
        delivered: 0,
        failed: 0,
        queued: 0,
        attempts: 0,
      })
    }
  })
})

describe('getAdminNewsletterDeliveryRows (paged, no silent truncation)', () => {
  // Mirrors DELIVERY_LOG_PAGE_SIZE in adminQueries.ts.
  const PAGE = 500

  function rows(n: number, offset = 0): AdminNewsletterDeliveryRow[] {
    return Array.from({ length: n }, (_, i) =>
      deliveryRow({ id: `dl-${offset + i}`, subscriber_id: `sub-${offset + i}` }),
    )
  }

  beforeEach(() => {
    fromMock.mockReset()
    invokeMock.mockReset()
  })

  it('loads a single short page and stops', async () => {
    fromMock.mockReturnValue(buildPagedChain({ 0: rows(3) }))
    const result = await getAdminNewsletterDeliveryRows('c-1')
    expect(result).toHaveLength(3)
    expect(fromMock).toHaveBeenCalledTimes(1)
  })

  it('handles empty results correctly', async () => {
    fromMock.mockReturnValue(buildPagedChain({ 0: [] }))
    const result = await getAdminNewsletterDeliveryRows('c-1')
    expect(result).toEqual([])
    expect(fromMock).toHaveBeenCalledTimes(1)
  })

  it('follows full pages and includes the final partial page', async () => {
    // 2 full pages (500 each) + a 7-row final page = 1007 rows.
    fromMock.mockReturnValue(
      buildPagedChain({
        0: rows(PAGE, 0),
        [PAGE]: rows(PAGE, PAGE),
        [PAGE * 2]: rows(7, PAGE * 2),
      }),
    )
    const result = await getAdminNewsletterDeliveryRows('c-1')
    expect(result).toHaveLength(PAGE * 2 + 7)
    expect(fromMock).toHaveBeenCalledTimes(3)
    // No duplicated or skipped rows across boundaries.
    expect(new Set(result.map((r) => r.id)).size).toBe(result.length)
  })

  it('stops at an exact page-size multiple (no extra empty fetch)', async () => {
    // Exactly one full page, then the loop must terminate on the next short page.
    fromMock.mockReturnValue(buildPagedChain({ 0: rows(PAGE, 0), [PAGE]: [] }))
    const result = await getAdminNewsletterDeliveryRows('c-1')
    expect(result).toHaveLength(PAGE)
    // It must check one page past the full one and then stop.
    expect(fromMock).toHaveBeenCalledTimes(2)
  })

  it('propagates query errors instead of returning partial statistics', async () => {
    fromMock.mockReturnValue(buildChain({ data: null, error: { message: 'db down' } }))
    await expect(getAdminNewsletterDeliveryRows('c-1')).rejects.toThrow('db down')
  })

  it('propagates an error on a later page, not just the first', async () => {
    // First page resolves fine (via buildPagedChain), so use a chain whose range
    // resolves errors after the first call.
    let calls = 0
    const chain: Record<string, unknown> = {}
    chain.then = (resolve: (value: unknown) => void) => {
      calls += 1
      resolve(
        calls === 1
          ? { data: rows(PAGE, 0), error: null }
          : { data: null, error: { message: 'page 2 failed' } },
      )
    }
    for (const method of ['select', 'eq', 'order', 'limit', 'single', 'maybeSingle']) {
      chain[method] = () => chain
    }
    chain.range = () => chain
    fromMock.mockReturnValue(chain)

    await expect(getAdminNewsletterDeliveryRows('c-1')).rejects.toThrow('page 2 failed')
  })

  it('preserves the ordering and campaign filter contract', async () => {
    const source = getAdminNewsletterDeliveryRowsSource
    expect(source).toContain(".order('attempted_at', { ascending: true })")
    expect(source).toContain(".order('id', { ascending: true })")
    expect(source).toContain(".eq('campaign_id', campaignId)")
    expect(source).toContain('.range(from, to)')
  })

  it('keeps the unique-recipient summary invariant over a paged result', async () => {
    // 2 full pages: 500 distinct delivered + 500 distinct failed recipients.
    fromMock.mockReturnValue(
      buildPagedChain({
        0: Array.from({ length: PAGE }, (_, i) =>
          deliveryRow({ id: `dl-s${i}`, subscriber_id: `sub-s${i}`, status: 'sent' }),
        ),
        [PAGE]: Array.from({ length: PAGE }, (_, i) =>
          deliveryRow({ id: `dl-f${i}`, subscriber_id: `sub-f${i}`, status: 'failed' }),
        ),
        [PAGE * 2]: [],
      }),
    )
    const deliveries = await getAdminNewsletterDeliveryRows('c-1')
    const summary = summarizeCampaignDeliveries(deliveries)
    expect(summary.uniqueRecipients).toBe(PAGE * 2)
    expect(summary.delivered).toBe(PAGE)
    expect(summary.failed).toBe(PAGE)
    expect(summary.attempts).toBe(PAGE * 2)
    expect(summary.uniqueRecipients).toBe(
      summary.delivered + summary.failed + summary.queued,
    )
  })
})

describe('admin newsletter authorization contract (source)', () => {
  const adminBlock = appSource.match(
    /<Route\s+path="\/admin"\s+element={<RequireAdmin\s*\/>}>([\s\S]*?)<\/Route>\s*<\/Route>/,
  )?.[1]

  it('App.tsx nests the full campaign route set inside RequireAdmin', () => {
    expect(adminBlock).toBeDefined()
    expect(adminBlock).toContain('newsletter/campaigns')
    expect(adminBlock).toContain('newsletter/campaigns/new')
    expect(adminBlock).toContain('newsletter/campaigns/:id')
    expect(adminBlock).toContain('newsletter/campaigns/:id/edit')
  })

  it('App.tsx maps the detail and edit routes to their page components', () => {
    expect(adminBlock).toContain(
      'newsletter/campaigns/:id" element={<AdminNewsletterCampaignDetailsPage />}',
    )
    expect(adminBlock).toContain(
      'newsletter/campaigns/:id/edit" element={<AdminNewsletterCampaignEditorPage />}',
    )
  })

  it('AdminLayout renders the new newsletter nav section linking to the campaigns list', () => {
    expect(adminLayoutSource).toContain('النشرة البريدية')
    expect(adminLayoutSource).toContain('/admin/newsletter/campaigns')
    expect(adminLayoutSource).toContain('/admin/newsletter')
  })

  it('AdminLayout no longer has a standalone subscriber-only entry in the top nav', () => {
    // 'المشتركون' must be inside the newsletter section only, not in adminNav
    const adminNav = adminLayoutSource.match(/const adminNav = \[([\s\S]*?)\]/)?.[1]
    expect(adminNav).toBeDefined()
    expect(adminNav).not.toContain('المشتركون')
  })
})