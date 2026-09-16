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
    single: () => chain,
    maybeSingle: () => chain,
  }
  return chain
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
  updateNewsletterCampaign,
} from '../admin/lib/adminQueries'

// ---- authorization contract tests ------------------------------------------

import appSource from '../../src/App.tsx?raw'
import adminLayoutSource from '../admin/components/AdminLayout.tsx?raw'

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

function deliveryRow(overrides: Record<string, unknown> = {}) {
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