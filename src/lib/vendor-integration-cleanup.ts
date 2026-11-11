// One-shot cleanup for the third-party integrations removed by the Phase 9
// hardening pass.
//
// Why a runtime cleanup is needed at all
//   Removing the Monetag tag from index.html and deleting public/sw.js stops
//   *new* registrations, but a service worker already installed in a visitor's
//   browser keeps running until something unregisters it. Its registration is
//   independent of the page that created it, so returning visitors would keep
//   the vendor worker in control of the origin indefinitely. This module
//   performs that unregistration once per page load.
//
// What it is allowed to touch
//   Exactly two things, both matching integrations that no longer exist in this
//   repository:
//     1. a registration whose script is this site's former root worker
//        (/sw.js — the Monetag wrapper whose only statement was
//        importScripts('https://3nbf4.com/act/files/service-worker.min.js')),
//        matched by path so the browser's cache-busting query string
//        (?v=3.1.647&o=…&p=…&tg=…) does not matter;
//     2. a registration whose script is served from the vendor host
//        (3nbf4.com) itself.
//   Everything else — other scopes, other paths, other hosts, any worker a
//   future first-party feature registers — is left alone. No Cache Storage
//   entry is deleted: the vendor's cache names are not knowable from our code,
//   and deleting caches by guesswork would risk unrelated storage. (On a
//   browser profile that ran the vendor worker, `caches.keys()` was empty, so
//   there is nothing identifiable to delete there either.) The worker's own
//   caches become unreachable once it is unregistered and the browser evicts
//   them under normal storage pressure.
//
// It also clears the legacy tracking identifiers that the removed integrations
// wrote, so an existing visitor is not left carrying an identifier that
// nothing reads any more:
//   * the two storage keys the deleted trackers used;
//   * the vendor's IndexedDB databases, identified by direct inspection of a
//     browser profile that had run the vendor worker. The application itself
//     never opens IndexedDB, so a database whose object stores match the
//     observed vendor signature cannot hold first-party data. The store names
//     are required to match before anything is deleted, so a same-named
//     database from some other source is refused rather than guessed at;
//   * the vendor's random 32-character localStorage keys, which hold a UUID
//     and nothing else. Every first-party key is prefixed (theme, tvdz_*,
//     techvision:*, sb-*-auth-token), so the shape check cannot match ours.

const LEGACY_LOCAL_STORAGE_KEYS = ['tvdz_visitor_id']
const LEGACY_SESSION_STORAGE_KEYS = ['tvdz_site_visit_day']

/**
 * IndexedDB databases created by the removed vendor worker, with the object
 * stores observed inside them. The store names are part of the match: a
 * database that merely shares a name is left alone. The application opens no
 * IndexedDB database at all, so none of these can contain first-party data.
 */
export const LEGACY_VENDOR_INDEXED_DATABASES: ReadonlyArray<{
  name: string
  stores: readonly string[]
}> = [
  { name: 'swDatabase', stores: ['trackStore'] },
  { name: 'oaidDb', stores: ['oaidStore'] },
  { name: 'statsFEDb', stores: ['statsDbKeyStore'] },
  { name: 'blockDb', stores: ['blockStore'] },
]

/** Random 32-character key shape the vendor used for its identifier pair. */
const VENDOR_STORAGE_KEY_RE = /^[a-z0-9]{32}$/
/** The vendor stored a bare UUID, optionally followed by `; ...` metadata. */
const VENDOR_STORAGE_VALUE_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:[_;]|$)/

/** Path of the former Monetag wrapper that this repository used to serve. */
export const LEGACY_VENDOR_SERVICE_WORKER_PATH = '/sw.js'

/** Vendor host that the former wrapper imported its real implementation from. */
export const VENDOR_SERVICE_WORKER_HOSTS = ['3nbf4.com']

interface ScriptContainer {
  scriptURL?: string
}

export interface RegistrationLike {
  scope: string
  active?: ScriptContainer | null
  waiting?: ScriptContainer | null
  installing?: ScriptContainer | null
  unregister?: () => Promise<boolean>
}

export interface ServiceWorkerContainerLike {
  getRegistrations?: () => Promise<RegistrationLike[]>
}

export interface CleanupResult {
  /** Registrations that were matched and successfully unregistered. */
  unregistered: number
  /** Vendor identifier keys removed from localStorage. */
  clearedStorageKeys: number
  /** Vendor IndexedDB databases deleted. */
  deletedDatabases: number
}

/** True when a single worker script URL belongs to the removed integration. */
export function isLegacyVendorScriptUrl(
  scriptUrl: string,
  origin: string,
): boolean {
  let url: URL
  try {
    url = new URL(scriptUrl)
  } catch {
    return false
  }
  if (VENDOR_SERVICE_WORKER_HOSTS.includes(url.hostname)) {
    return true
  }
  return url.origin === origin && url.pathname === LEGACY_VENDOR_SERVICE_WORKER_PATH
}

/**
 * True when any of a registration's workers (active, waiting, or installing)
 * is the removed vendor worker. Checking all three states catches a
 * registration that is mid-update when the page loads.
 */
export function isLegacyVendorRegistration(
  registration: RegistrationLike,
  origin: string,
): boolean {
  return [registration.active, registration.waiting, registration.installing].some(
    (worker) =>
      typeof worker?.scriptURL === 'string' &&
      isLegacyVendorScriptUrl(worker.scriptURL, origin),
  )
}

function clearKeys(storage: Storage | undefined, keys: string[]): void {
  if (!storage) {
    return
  }
  for (const key of keys) {
    try {
      storage.removeItem(key)
    } catch {
      // Storage can be disabled (private mode, policy); nothing to clear.
    }
  }
}

function removeLegacyTrackingKeys(): void {
  try {
    clearKeys(globalThis.localStorage, LEGACY_LOCAL_STORAGE_KEYS)
  } catch {
    // Accessing localStorage itself can throw in blocked third-party contexts.
  }
  try {
    clearKeys(globalThis.sessionStorage, LEGACY_SESSION_STORAGE_KEYS)
  } catch {
    // As above.
  }
}

interface IndexedDbLike {
  databases?: () => Promise<Array<{ name?: string }>>
  open: (name: string) => IDBOpenDBRequest
  deleteDatabase: (name: string) => IDBOpenDBRequest
}

function getIndexedDb(): IndexedDbLike | undefined {
  return (globalThis as { indexedDB?: IndexedDbLike }).indexedDB
}

/**
 * True when a localStorage entry has the vendor's identifier shape: a random
 * 32-character lowercase key holding a bare UUID (optionally followed by `;`
 * metadata). First-party keys are always prefixed, so this cannot match one.
 */
export function isLegacyVendorStorageKey(
  key: string,
  value: string | null,
): boolean {
  if (!VENDOR_STORAGE_KEY_RE.test(key)) {
    return false
  }
  if (typeof value !== 'string' || value.length === 0 || value.length > 200) {
    return false
  }
  return VENDOR_STORAGE_VALUE_RE.test(value)
}

function removeVendorIdentifierKeys(storage: Storage | undefined): number {
  if (!storage) {
    return 0
  }
  let removed = 0
  try {
    // Snapshot first: removing while iterating shifts the index.
    const keys: string[] = []
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (key !== null && isLegacyVendorStorageKey(key, storage.getItem(key))) {
        keys.push(key)
      }
    }
    for (const key of keys) {
      storage.removeItem(key)
      removed += 1
    }
  } catch {
    return removed
  }
  return removed
}

function openDatabase(
  factory: IndexedDbLike,
  name: string,
): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    let request: IDBOpenDBRequest
    try {
      request = factory.open(name)
    } catch {
      resolve(null)
      return
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => resolve(null)
    request.onblocked = () => resolve(null)
  })
}

/**
 * Resolves true only when the database was actually deleted. `onblocked` means
 * another tab still holds a connection: the deletion is abandoned for this
 * load and retried on the next one, because every page load runs this cleanup.
 */
function deleteDatabase(factory: IndexedDbLike, name: string): Promise<boolean> {
  return new Promise((resolve) => {
    let request: IDBOpenDBRequest
    try {
      request = factory.deleteDatabase(name)
    } catch {
      resolve(false)
      return
    }
    request.onsuccess = () => resolve(true)
    request.onerror = () => resolve(false)
    request.onblocked = () => resolve(false)
  })
}

/**
 * Deletes the vendor's IndexedDB databases, but only the ones that exist and
 * whose object stores match the observed signature. `databases()` is required:
 * without it there is no way to enumerate existing databases without creating
 * them, so nothing is touched.
 */
export async function removeLegacyVendorDatabases(): Promise<number> {
  const factory = getIndexedDb()
  if (typeof factory?.databases !== 'function') {
    return 0
  }

  let existing: string[]
  try {
    const databases = await factory.databases()
    existing = databases
      .map((entry) => entry.name)
      .filter((name): name is string => typeof name === 'string')
  } catch {
    return 0
  }

  let deleted = 0
  for (const signature of LEGACY_VENDOR_INDEXED_DATABASES) {
    if (!existing.includes(signature.name)) {
      continue
    }
    const handle = await openDatabase(factory, signature.name)
    if (!handle) {
      continue
    }
    const stores = Array.from(handle.objectStoreNames)
    handle.close()
    if (!signature.stores.every((store) => stores.includes(store))) {
      continue
    }
    if (await deleteDatabase(factory, signature.name)) {
      deleted += 1
    }
  }
  return deleted
}

/**
 * Unregisters the removed vendor service workers and clears the legacy
 * tracking identifiers. Never throws and never rejects: this runs before the
 * app renders and must not be able to break startup.
 */
export async function cleanupRemovedVendorIntegrations(): Promise<CleanupResult> {
  removeLegacyTrackingKeys()
  const clearedStorageKeys = removeVendorIdentifierKeys(
    globalThis.localStorage as Storage | undefined,
  )
  const deletedDatabases = await removeLegacyVendorDatabases()

  const container = (globalThis.navigator as Navigator | undefined)
    ?.serviceWorker as unknown as ServiceWorkerContainerLike | undefined
  if (typeof container?.getRegistrations !== 'function') {
    return { unregistered: 0, clearedStorageKeys, deletedDatabases }
  }

  const origin = globalThis.location?.origin ?? ''
  let unregistered = 0

  try {
    const registrations = await container.getRegistrations()
    await Promise.all(
      registrations.map(async (registration) => {
        if (!isLegacyVendorRegistration(registration, origin)) {
          return
        }
        try {
          const removed = await registration.unregister?.()
          if (removed) {
            unregistered += 1
          }
        } catch {
          // A refused unregistration leaves the worker in place; there is no
          // safe retry from here and no other registration to fall back to.
        }
      }),
    )
  } catch {
    // No registration list available: nothing to clean up.
  }

  return { unregistered, clearedStorageKeys, deletedDatabases }
}
