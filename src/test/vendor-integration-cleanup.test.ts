import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cleanupRemovedVendorIntegrations,
  isLegacyVendorRegistration,
  isLegacyVendorScriptUrl,
  isLegacyVendorStorageKey,
  removeLegacyVendorDatabases,
} from '../lib/vendor-integration-cleanup'

const ORIGIN = 'https://techvisiondz.com'

// The exact script URL the Monetag tag registered, query string included.
const LEGACY_WRAPPER = `${ORIGIN}/sw.js?v=3.1.647&o=16230fa6235a47b9b29918c869d7bacd&pub=0&p=12063398&tg=0`
const VENDOR_IMPORT = 'https://3nbf4.com/act/files/service-worker.min.js?r=sw'

interface Scripts {
  active?: string | null
  waiting?: string | null
  installing?: string | null
}

function registration(scripts: Scripts) {
  const unregister = vi.fn(async () => true)
  return {
    scope: `${ORIGIN}/`,
    active: scripts.active ? { scriptURL: scripts.active } : null,
    waiting: scripts.waiting ? { scriptURL: scripts.waiting } : null,
    installing: scripts.installing ? { scriptURL: scripts.installing } : null,
    unregister,
  }
}

function stubRegistrations(registrations: unknown[]) {
  const getRegistrations = vi.fn(async () => registrations)
  vi.stubGlobal('navigator', { serviceWorker: { getRegistrations } })
  vi.stubGlobal('location', { origin: ORIGIN })
  return getRegistrations
}

beforeEach(() => {
  localStorage.setItem('tvdz_visitor_id', 'legacy-uuid')
  localStorage.setItem('theme', 'dark')
  sessionStorage.setItem('tvdz_site_visit_day', '2026-01-01')
  sessionStorage.setItem('unrelated', 'keep-me')
})

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

describe('isLegacyVendorScriptUrl', () => {
  it('matches the former /sw.js wrapper regardless of its cache-busting query', () => {
    expect(isLegacyVendorScriptUrl(LEGACY_WRAPPER, ORIGIN)).toBe(true)
  })

  it('matches a worker served from the vendor host', () => {
    expect(isLegacyVendorScriptUrl(VENDOR_IMPORT, ORIGIN)).toBe(true)
    expect(
      isLegacyVendorScriptUrl('https://3nbf4.com/anything/else.sw.js', ORIGIN),
    ).toBe(true)
  })

  it('rejects a same-origin worker on any other path', () => {
    expect(isLegacyVendorScriptUrl(`${ORIGIN}/push-worker.js`, ORIGIN)).toBe(false)
    expect(isLegacyVendorScriptUrl(`${ORIGIN}/blog/sw.js`, ORIGIN)).toBe(false)
    expect(isLegacyVendorScriptUrl(`${ORIGIN}/sw.jsx`, ORIGIN)).toBe(false)
  })

  it('rejects a root-scope worker served by a foreign origin', () => {
    expect(isLegacyVendorScriptUrl('https://example.com/sw.js', ORIGIN)).toBe(false)
  })

  it('rejects malformed input instead of throwing', () => {
    expect(isLegacyVendorScriptUrl('not a url', ORIGIN)).toBe(false)
    expect(isLegacyVendorScriptUrl('', ORIGIN)).toBe(false)
  })
})

describe('isLegacyVendorRegistration', () => {
  it('detects the worker in any lifecycle state', () => {
    expect(isLegacyVendorRegistration(registration({ active: LEGACY_WRAPPER }), ORIGIN)).toBe(true)
    expect(isLegacyVendorRegistration(registration({ waiting: LEGACY_WRAPPER }), ORIGIN)).toBe(true)
    expect(
      isLegacyVendorRegistration(registration({ installing: VENDOR_IMPORT }), ORIGIN),
    ).toBe(true)
  })

  it('ignores registrations with no worker attached', () => {
    expect(isLegacyVendorRegistration(registration({}), ORIGIN)).toBe(false)
  })
})

describe('cleanupRemovedVendorIntegrations', () => {
  it('unregisters only the former Monetag worker', async () => {
    const vendor = registration({ active: LEGACY_WRAPPER })
    const unrelated = registration({ active: `${ORIGIN}/push-worker.js` })
    stubRegistrations([unrelated, vendor])

    const result = await cleanupRemovedVendorIntegrations()

    expect(result.unregistered).toBe(1)
    expect(vendor.unregister).toHaveBeenCalledTimes(1)
    expect(unrelated.unregister).not.toHaveBeenCalled()
  })

  it('unregisters a registration whose script is hosted by the vendor', async () => {
    const vendor = registration({ active: VENDOR_IMPORT })
    stubRegistrations([vendor])

    await cleanupRemovedVendorIntegrations()

    expect(vendor.unregister).toHaveBeenCalledTimes(1)
  })

  it('leaves every unrelated registration alone', async () => {
    const registrations = [
      registration({ active: `${ORIGIN}/push-worker.js` }),
      registration({ active: `${ORIGIN}/blog/sw.js` }),
      registration({ active: 'https://example.com/sw.js' }),
    ]
    stubRegistrations(registrations)

    const result = await cleanupRemovedVendorIntegrations()

    expect(result.unregistered).toBe(0)
    for (const entry of registrations) {
      expect(entry.unregister).not.toHaveBeenCalled()
    }
  })

  it('clears the legacy tracking keys and keeps unrelated storage', async () => {
    stubRegistrations([])

    await cleanupRemovedVendorIntegrations()

    expect(localStorage.getItem('tvdz_visitor_id')).toBeNull()
    expect(sessionStorage.getItem('tvdz_site_visit_day')).toBeNull()
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(sessionStorage.getItem('unrelated')).toBe('keep-me')
  })

  it('never throws when the registration list is unavailable', async () => {
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistrations: vi.fn(async () => {
          throw new Error('denied')
        }),
      },
    })
    vi.stubGlobal('location', { origin: ORIGIN })

    await expect(cleanupRemovedVendorIntegrations()).resolves.toEqual({
      unregistered: 0,
      clearedStorageKeys: 0,
      deletedDatabases: 0,
    })
  })

  it('never throws when a single unregistration is refused', async () => {
    const vendor = registration({ active: LEGACY_WRAPPER })
    vendor.unregister = vi.fn(async () => {
      throw new Error('refused')
    })
    stubRegistrations([vendor])

    await expect(cleanupRemovedVendorIntegrations()).resolves.toEqual({
      unregistered: 0,
      clearedStorageKeys: 0,
      deletedDatabases: 0,
    })
  })

  it('does nothing but clear keys when service workers are unsupported', async () => {
    vi.stubGlobal('navigator', {})

    await expect(cleanupRemovedVendorIntegrations()).resolves.toEqual({
      unregistered: 0,
      clearedStorageKeys: 0,
      deletedDatabases: 0,
    })
    expect(localStorage.getItem('tvdz_visitor_id')).toBeNull()
  })

  it('is safe to run repeatedly', async () => {
    stubRegistrations([registration({ active: LEGACY_WRAPPER })])

    await cleanupRemovedVendorIntegrations()
    const second = await cleanupRemovedVendorIntegrations()

    expect(second.unregistered).toBe(1)
  })
})

// Shape observed in a browser profile that had run the vendor worker.
const VENDOR_ID_KEY = 'vrk4n8fqhwc3jzy7pbsmgt6dx5lha2u9'
const VENDOR_ID_VALUE = '01a1b6b8-3044-73aa-a198-260dcc294f0d_2; '
const VENDOR_ID_KEY_2 = 'dom3ic8zudi28v8lr6fgphwffqoz0j6c'
const VENDOR_ID_VALUE_2 = '01a1b6b8-3044-73aa-a198-260dcc294f0d; ex'

describe('isLegacyVendorStorageKey', () => {
  it('matches the vendor identifier pair observed in the browser', () => {
    expect(isLegacyVendorStorageKey(VENDOR_ID_KEY, VENDOR_ID_VALUE)).toBe(true)
    expect(isLegacyVendorStorageKey(VENDOR_ID_KEY_2, VENDOR_ID_VALUE_2)).toBe(true)
  })

  it('never matches first-party keys', () => {
    expect(isLegacyVendorStorageKey('theme', 'dark')).toBe(false)
    expect(isLegacyVendorStorageKey('tvdz_app_dl_dismissed', '1')).toBe(false)
    expect(
      isLegacyVendorStorageKey('techvision:prayer-times:v2', JSON.stringify({})),
    ).toBe(false)
    expect(
      isLegacyVendorStorageKey('sb-cjkfpnblatwnuqfwabwm-auth-token', '{}'),
    ).toBe(false)
    expect(
      isLegacyVendorStorageKey(`tvdz_contact_${'a'.repeat(32)}`, VENDOR_ID_VALUE),
    ).toBe(false)
  })

  it('refuses a vendor-shaped key whose value is not a vendor identifier', () => {
    expect(isLegacyVendorStorageKey(VENDOR_ID_KEY, null)).toBe(false)
    expect(isLegacyVendorStorageKey(VENDOR_ID_KEY, '')).toBe(false)
    expect(isLegacyVendorStorageKey(VENDOR_ID_KEY, '1750000000000')).toBe(false)
    expect(isLegacyVendorStorageKey(VENDOR_ID_KEY, 'x'.repeat(201))).toBe(false)
    expect(isLegacyVendorStorageKey('short-key', VENDOR_ID_VALUE)).toBe(false)
  })
})

interface IndexedDbSpec {
  databases: string[]
  stores: Record<string, string[]>
}

function stubIndexedDb(spec: IndexedDbSpec) {
  const deleted: string[] = []
  const factory = {
    databases: vi.fn(async () => spec.databases.map((name) => ({ name }))),
    open: vi.fn((name: string) => {
      const request = {} as {
        result?: unknown
        onsuccess?: () => void
        onerror?: () => void
        onblocked?: () => void
      }
      queueMicrotask(() => {
        request.result = {
          objectStoreNames: spec.stores[name] ?? [],
          close: vi.fn(),
        }
        request.onsuccess?.()
      })
      return request
    }),
    deleteDatabase: vi.fn((name: string) => {
      const request = {} as { onsuccess?: () => void }
      queueMicrotask(() => {
        deleted.push(name)
        request.onsuccess?.()
      })
      return request
    }),
  }
  vi.stubGlobal('indexedDB', factory)
  return { factory, deleted }
}

describe('removeLegacyVendorDatabases', () => {
  it('deletes only the vendor databases whose stores match', async () => {
    const { deleted } = stubIndexedDb({
      databases: ['swDatabase', 'oaidDb', 'statsFEDb', 'blockDb', 'my-app-cache'],
      stores: {
        swDatabase: ['trackStore'],
        oaidDb: ['oaidStore'],
        statsFEDb: ['statsDbKeyStore'],
        blockDb: ['blockStore'],
        'my-app-cache': ['entries'],
      },
    })

    await expect(removeLegacyVendorDatabases()).resolves.toBe(4)
    expect(deleted.sort()).toEqual(['blockDb', 'oaidDb', 'statsFEDb', 'swDatabase'])
  })

  it('refuses a same-named database with unexpected object stores', async () => {
    const { deleted } = stubIndexedDb({
      databases: ['blockDb'],
      stores: { blockDb: ['something-else'] },
    })

    await expect(removeLegacyVendorDatabases()).resolves.toBe(0)
    expect(deleted).toEqual([])
  })

  it('touches nothing when database enumeration is unavailable', async () => {
    const factory = {
      open: vi.fn(),
      deleteDatabase: vi.fn(),
    }
    vi.stubGlobal('indexedDB', factory)

    await expect(removeLegacyVendorDatabases()).resolves.toBe(0)
    expect(factory.open).not.toHaveBeenCalled()
    expect(factory.deleteDatabase).not.toHaveBeenCalled()
  })
})

describe('cleanup scope', () => {
  it('never deletes Cache Storage entries', async () => {
    const cacheDelete = vi.fn(async () => true)
    const cacheKeys = vi.fn(async () => ['workbox-precache-v2', 'some-vendor-cache'])
    vi.stubGlobal('caches', { delete: cacheDelete, keys: cacheKeys })
    stubRegistrations([registration({ active: LEGACY_WRAPPER })])

    await cleanupRemovedVendorIntegrations()

    expect(cacheDelete).not.toHaveBeenCalled()
  })

  it('removes the vendor identifier keys and keeps first-party storage', async () => {
    localStorage.setItem(VENDOR_ID_KEY, VENDOR_ID_VALUE)
    localStorage.setItem(VENDOR_ID_KEY_2, VENDOR_ID_VALUE_2)
    localStorage.setItem('tvdz_app_dl_dismissed', '1')
    localStorage.setItem('techvision:prayer-times:v2', '{"dateKey":"2026-11-10"}')
    stubRegistrations([])

    const result = await cleanupRemovedVendorIntegrations()

    expect(result.clearedStorageKeys).toBe(2)
    expect(localStorage.getItem(VENDOR_ID_KEY)).toBeNull()
    expect(localStorage.getItem(VENDOR_ID_KEY_2)).toBeNull()
    expect(localStorage.getItem('tvdz_app_dl_dismissed')).toBe('1')
    expect(localStorage.getItem('techvision:prayer-times:v2')).not.toBeNull()
    expect(localStorage.getItem('theme')).toBe('dark')
  })

  it('reports the deleted database count as part of the result', async () => {
    stubIndexedDb({
      databases: ['swDatabase'],
      stores: { swDatabase: ['trackStore'] },
    })
    stubRegistrations([])

    const result = await cleanupRemovedVendorIntegrations()

    expect(result.deletedDatabases).toBe(1)
  })
})

describe('startup wiring', () => {
  it('runs the cleanup from the application entry point', () => {
    const main = readFileSync(resolve(process.cwd(), 'src/main.tsx'), 'utf8')
    expect(main).toContain('cleanupRemovedVendorIntegrations')
    // Module scope (not inside a component or an effect) is what makes it run
    // on every navigation, including a deep link straight into an article.
    expect(main).toMatch(/^void cleanupRemovedVendorIntegrations\(\)/m)
  })
})
