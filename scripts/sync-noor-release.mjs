#!/usr/bin/env node
// Validates the official NOOR Android release via GitHub Releases API
// and regenerates src/lib/noor-release.generated.json when a newer
// versionCode or updated release metadata is published.
//
// This script is intentionally isolated from scripts/sync-app-release.mjs:
// different repository, package, signing identity and generated file.
// It never touches TECH VISION DZ release metadata.
//
// SAFETY MODEL
// - Only TechVisionDZ/Noor is accepted. Every GitHub URL is HTTPS, host-allowlisted
//   and redirect-checked.
// - Drafts and prereleases are rejected.
// - The APK is downloaded from the API-identified asset, size-capped, and its
//   SHA-256 is compared with both the GitHub asset digest and computed locally.
// - APK package/version identity is checked with aapt when a local Android
//   build-tools installation is available (CI runners simply skip this step).
// - A candidate with a lower versionCode than the committed generated metadata
//   is rejected. An equal versionCode allows safe metadata-only refresh (e.g.
//   release notes or publication timestamp updates) only when the APK SHA-256
//   digest is 100% identical; any binary change at the same versionCode is
//   strictly blocked to prevent unversioned APK replacement.
// - The generated file is replaced atomically and only after every check
//   passes. The previous file therefore remains the last known good metadata on
//   any failure.
// - The working tree is guarded: only the NOOR generated file may change.
// - No commit, push, release or deployment is performed. `--dry-run` skips the
//   write entirely.

import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { noorReleaseConfig } from '../src/lib/noor-release.config.ts'

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(SCRIPT_DIR, '..')
export const NOOR_GENERATED_REL = 'src/lib/noor-release.generated.json'
const GENERATED_PATH = resolve(ROOT, NOOR_GENERATED_REL)

export const NOOR_OFFICIAL_OWNER = noorReleaseConfig.repoOwner
export const NOOR_OFFICIAL_REPO = noorReleaseConfig.repo
export const NOOR_RELEASES_API_URL =
  `https://api.github.com/repos/${NOOR_OFFICIAL_OWNER}/${NOOR_OFFICIAL_REPO}/releases/latest`
export const NOOR_PACKAGE_NAME = noorReleaseConfig.packageName
export const NOOR_MIN_SDK = noorReleaseConfig.minSdk
export const NOOR_SIGNING_CERT_SHA256 = noorReleaseConfig.signingCertificateSha256
export const NOOR_MAX_APK_BYTES = 50 * 1024 * 1024

const ASSET_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'github-releases.githubusercontent.com',
])
const API_HOSTS = new Set(['api.github.com'])
const SHA256_RE = /^[A-Fa-f0-9]{64}$/
const MAX_REDIRECTS = 8

function fail(message) {
  throw new Error(`[noor-sync] ${message}`)
}

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' })
}

function gitStatusLines() {
  return git(['status', '--porcelain'])
    .split(/\r?\n/)
    .filter(Boolean)
    .sort()
}

function ensureSafeHttps(parsed, label) {
  if (parsed.protocol !== 'https:') {
    fail(`${label} must use HTTPS, got ${parsed.protocol}//${parsed.host}`)
  }
  if (parsed.username !== '' || parsed.password !== '') {
    fail(`${label} must not contain userinfo`)
  }
  if (parsed.port !== '' && parsed.port !== '443') {
    fail(`${label} must use the default HTTPS port (443)`)
  }
  return parsed
}

async function fetchWithAllowlist(url, allowedHosts, expectedType, maxBytes) {
  let current = url
  for (let i = 0; i <= MAX_REDIRECTS; i += 1) {
    let parsed
    try {
      parsed = new URL(current)
    } catch {
      fail(`invalid URL during redirect chain: ${current}`)
    }
    ensureSafeHttps(parsed, expectedType)
    if (!allowedHosts.has(parsed.hostname)) {
      fail(`blocked: host not in allowlist -> ${parsed.hostname}`)
    }
    const res = await fetch(current, {
      redirect: 'manual',
      headers: { 'user-agent': 'tech-vision-dz-noor-release-sync' },
    })
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const location = res.headers.get('location')
      if (!location) fail(`redirect without Location header from ${current}`)
      current = new URL(location, current).toString()
      continue
    }
    if (!res.ok) {
      fail(`HTTP ${res.status} for ${current} (expected ${expectedType})`)
    }
    const contentLength = Number(res.headers.get('content-length'))
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      fail(
        `${expectedType} is too large: ${contentLength} bytes (max ${maxBytes})`,
      )
    }
    return { url: current, res }
  }
  fail(`too many redirects (max ${MAX_REDIRECTS}) from ${url}`)
}

export function parseStrictJson(text, label) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    fail(`invalid JSON in ${label}: ${error.message}`)
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    fail(`${label} must be a JSON object`)
  }
  return parsed
}

export function requirePositiveInteger(value, label) {
  if (!Number.isInteger(value) || value <= 0) {
    fail(`${label} must be a positive integer, got ${JSON.stringify(value)}`)
  }
  return value
}

export function requireNonEmptyString(value, label) {
  if (typeof value !== 'string' || value.trim() === '') {
    fail(`${label} must be a non-empty string, got ${JSON.stringify(value)}`)
  }
  return value
}

export function requireHttpsUrl(value, label) {
  requireNonEmptyString(value, label)
  let parsed
  try {
    parsed = new URL(value)
  } catch {
    fail(`${label} is not a valid URL: ${value}`)
  }
  ensureSafeHttps(parsed, label)
  return value
}

export function requireSha256(value, label) {
  requireNonEmptyString(value, label)
  if (!SHA256_RE.test(value)) {
    fail(`${label} must be exactly 64 hexadecimal characters`)
  }
  return value
}

export function assertOfficialReleaseAssetUrl(value, label, assetName) {
  requireHttpsUrl(value, label)
  let parsed
  try {
    parsed = new URL(value)
  } catch {
    fail(`${label} is not a valid URL: ${value}`)
  }
  const prefix = `/${NOOR_OFFICIAL_OWNER}/${NOOR_OFFICIAL_REPO}/releases/`
  if (parsed.hostname !== 'github.com' || !parsed.pathname.startsWith(prefix)) {
    fail(`${label} is not the official NOOR release asset URL: ${value}`)
  }
  if (!parsed.pathname.endsWith(`/${assetName}`)) {
    fail(`${label} must point at ${assetName}`)
  }
  if (parsed.search !== '' || parsed.hash !== '') {
    fail(`${label} must not contain a query string or fragment`)
  }
  return value
}

function validateIsoDate(value, label) {
  requireNonEmptyString(value, label)
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    fail(`${label} must be a valid ISO date, got ${JSON.stringify(value)}`)
  }
  return value
}

export function validateApiRelease(release) {
  if (release.draft !== false) fail('latest GitHub release is a draft')
  if (release.prerelease !== false) fail('latest GitHub release is a prerelease')
  const tagName = requireNonEmptyString(release.tag_name, 'release.tag_name')
  const releaseName = typeof release.name === 'string' && release.name.trim() !== '' ? release.name.trim() : tagName
  const releaseNotes = typeof release.body === 'string' ? release.body : ''
  const publishedAt = validateIsoDate(release.published_at, 'release.published_at')
  const assets = Array.isArray(release.assets) ? release.assets : []

  const apkAssets = assets.filter((asset) => typeof asset?.name === 'string' && asset.name.endsWith('.apk'))
  if (apkAssets.length === 0) fail('no APK asset (.apk) in the latest release')
  if (apkAssets.length > 1) fail('multiple APK assets in the latest release')
  const apkAsset = apkAssets[0]
  const apkAssetName = requireNonEmptyString(apkAsset.name, 'apk asset name')
  const apkSizeBytes = requirePositiveInteger(apkAsset.size, 'apk asset size')
  if (apkSizeBytes > NOOR_MAX_APK_BYTES) {
    fail(`APK asset is too large: ${apkSizeBytes} bytes (max ${NOOR_MAX_APK_BYTES})`)
  }
  const assetUrl = assertOfficialReleaseAssetUrl(
    apkAsset.browser_download_url,
    'apk browser_download_url',
    apkAssetName,
  )

  let apiAssetDigest = null
  if (apkAsset.digest !== undefined && apkAsset.digest !== null) {
    const digest = requireNonEmptyString(apkAsset.digest, 'apk asset digest')
    const match = digest.match(/^sha256:([A-Fa-f0-9]{64})$/)
    if (!match) fail(`apk asset digest must be sha256:<64 hex>, got ${digest}`)
    apiAssetDigest = match[1].toUpperCase()
  }

  // Optional AAB asset discovery
  const aabAssets = assets.filter((asset) => typeof asset?.name === 'string' && (asset.name.endsWith('.aab') || asset.name.endsWith('.aar')))
  let aabAssetName = null
  let aabSizeBytes = null
  let aabDownloadUrl = null
  if (aabAssets.length > 0) {
    const aabAsset = aabAssets[0]
    aabAssetName = requireNonEmptyString(aabAsset.name, 'aab asset name')
    aabSizeBytes = requirePositiveInteger(aabAsset.size, 'aab asset size')
    aabDownloadUrl = assertOfficialReleaseAssetUrl(
      aabAsset.browser_download_url,
      'aab browser_download_url',
      aabAssetName,
    )
  }

  let versionName = tagName.startsWith('v') ? tagName.slice(1) : tagName
  requireNonEmptyString(versionName, 'versionName from tag')

  let versionCode = null
  const versionCodeMatch = releaseNotes.match(/(?:\*\*Version Code:\*\*|Version Code:)\s*([0-9]+)/i)
  if (versionCodeMatch) {
    versionCode = Number(versionCodeMatch[1])
  }

  return {
    tagName,
    versionName,
    releaseName,
    releaseNotes,
    publishedAt,
    apkAssetName,
    apkSizeBytes,
    assetUrl,
    apiAssetDigest,
    versionCode,
    aabAssetName,
    aabSizeBytes,
    aabDownloadUrl,
  }
}

export function assertDigestsAgree(apiAssetDigest, computedSha256) {
  const computed = requireSha256(computedSha256, 'computed SHA-256').toUpperCase()
  if (apiAssetDigest !== null) {
    const api = requireSha256(apiAssetDigest, 'api asset digest').toUpperCase()
    if (api !== computed) {
      fail(`GitHub asset digest mismatch: API ${api} vs computed ${computed}`)
    }
  }
  return computed
}

export function computeSyncResult(currentVersionCode, candidateVersionCode) {
  if (candidateVersionCode < currentVersionCode) return 'downgrade'
  if (candidateVersionCode === currentVersionCode) return 'noop'
  return 'sync'
}

export function decidedGeneratedAction(
  currentVersionCode,
  candidateVersionCode,
  existingString,
  candidateGenerated,
) {
  const result = computeSyncResult(currentVersionCode, candidateVersionCode)
  if (result === 'downgrade') {
    fail(
      `version downgrade blocked: candidate ${candidateVersionCode} < committed ${currentVersionCode}`,
    )
  }

  const candidateSerialized = serialize(candidateGenerated)

  if (result === 'noop') {
    if (existingString !== undefined) {
      let existingParsed
      try {
        existingParsed = parseStrictJson(existingString, 'existing metadata')
      } catch {
        fail('invalid existing generated metadata JSON')
      }
      const existingSha = requireSha256(existingParsed.sha256, 'existing sha256').toUpperCase()
      const candidateSha = requireSha256(candidateGenerated.sha256, 'candidate sha256').toUpperCase()
      if (existingSha !== candidateSha) {
        fail(
          `versionCode is unchanged but the APK SHA-256 digest differs (committed: ${existingSha}, candidate: ${candidateSha}); refusing to replace APK without a versionCode increment`,
        )
      }
    }
    return existingString === candidateSerialized ? 'noop' : 'write'
  }

  return existingString === candidateSerialized ? 'unchanged' : 'write'
}

export function verifyApkIntegrity(actualBytes, expectedSize) {
  if (actualBytes.byteLength !== expectedSize) {
    fail(
      `APK size mismatch: downloaded ${actualBytes.byteLength} bytes vs API asset.size ${expectedSize}`,
    )
  }
  const apkHash = createHash('sha256').update(actualBytes).digest('hex')
  return apkHash.toUpperCase()
}

export function parseAaptBadging(output) {
  const match = output.match(
    /^package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'/m,
  )
  if (!match) fail('could not parse package identity from aapt output')
  return {
    packageName: match[1],
    versionCode: Number(match[2]),
    versionName: match[3],
  }
}

export function resolveAaptPath() {
  const explicit = process.env.NOOR_AAPT_PATH
  if (explicit && existsSync(explicit)) return explicit
  const sdkRoots = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA
      ? join(process.env.LOCALAPPDATA, 'Android', 'Sdk')
      : undefined,
  ].filter(Boolean)
  for (const root of sdkRoots) {
    const buildTools = join(root, 'build-tools')
    if (!existsSync(buildTools)) continue
    const versions = readdirSync(buildTools).sort().reverse()
    for (const version of versions) {
      for (const name of ['aapt', 'aapt.exe']) {
        const candidate = join(buildTools, version, name)
        if (existsSync(candidate)) return candidate
      }
    }
  }
  return null
}

export function verifyApkIdentity(apkBytes, expected) {
  const aaptPath = resolveAaptPath()
  if (!aaptPath) {
    console.warn('[noor-sync] aapt not found; APK package identity check skipped')
    return null
  }
  const tempDir = mkdtempSync(join(tmpdir(), 'noor-release-'))
  const apkPath = join(tempDir, 'noor.apk')
  try {
    writeFileSync(apkPath, apkBytes)
    const output = execFileSync(aaptPath, ['dump', 'badging', apkPath], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    })
    const identity = parseAaptBadging(output)
    if (identity.packageName !== expected.packageName) {
      fail(
        `APK package mismatch: expected ${expected.packageName}, got ${identity.packageName}`,
      )
    }
    if (expected.versionCode !== null && identity.versionCode !== expected.versionCode) {
      fail(
        `APK versionCode mismatch: expected ${expected.versionCode}, got ${identity.versionCode}`,
      )
    }
    return identity
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
}

function committedVersionCode() {
  let raw
  try {
    raw = git(['show', `HEAD:${NOOR_GENERATED_REL}`])
  } catch (error) {
    const stderr = String(error.stderr ?? '')
    const pathMissing =
      stderr.includes(`does not exist in 'HEAD'`) ||
      stderr.includes(`exists on disk, but not in 'HEAD'`)
    if (error.status === 128 && pathMissing) return 0
    throw error
  }
  return requirePositiveInteger(
    parseStrictJson(raw, `HEAD:${NOOR_GENERATED_REL}`).versionCode,
    'committed versionCode',
  )
}

export function sizeLabel(bytes) {
  return `~${(bytes / 1048576).toFixed(2)} م.ب`
}

export function buildGenerated(api, computedSha256) {
  const sha256 = requireSha256(computedSha256, 'computed SHA-256').toUpperCase()
  return {
    version: api.versionName,
    versionCode: api.versionCode,
    releaseTag: api.tagName,
    releaseName: api.releaseName,
    releaseNotes: api.releaseNotes,
    apkAssetName: api.apkAssetName,
    apkSizeBytes: api.apkSizeBytes,
    apkSizeLabel: sizeLabel(api.apkSizeBytes),
    sha256,
    downloadUrl: api.assetUrl,
    releaseUrl: `https://github.com/${NOOR_OFFICIAL_OWNER}/${NOOR_OFFICIAL_REPO}/releases/tag/${api.tagName}`,
    publishedAt: api.publishedAt,
    aabAssetName: api.aabAssetName,
    aabSizeBytes: api.aabSizeBytes,
    aabSizeLabel: api.aabSizeBytes ? sizeLabel(api.aabSizeBytes) : null,
    aabDownloadUrl: api.aabDownloadUrl,
  }
}

export function serialize(generated) {
  return `${JSON.stringify(generated, null, 2)}\n`
}

function guardWorkingTree(before, after) {
  for (const line of new Set([...before, ...after])) {
    const inBefore = before.includes(line)
    const inAfter = after.includes(line)
    if (inBefore === inAfter) continue
    const path = line.slice(3)
    if (path !== NOOR_GENERATED_REL) {
      fail(`unexpected working tree change: ${line}`)
    }
  }
}

function emitSyncResult(value, candidateVersionCode, currentVersionCode) {
  console.log(`NOOR_SYNC_RESULT=${value}`)
  console.log(`NOOR_CANDIDATE_VERSION_CODE=${candidateVersionCode}`)
  console.log(`NOOR_CURRENT_VERSION_CODE=${currentVersionCode}`)
  if (process.env.GITHUB_OUTPUT) {
    const lines = [
      `noor_sync_result=${value}`,
      `noor_candidate_version_code=${candidateVersionCode}`,
      `noor_current_version_code=${currentVersionCode}`,
    ]
    appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`, 'utf8')
  }
}

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  const statusBefore = gitStatusLines()

  console.log('[noor-sync] Querying GitHub Releases API...')
  const apiResult = await fetchWithAllowlist(
    NOOR_RELEASES_API_URL,
    API_HOSTS,
    'release metadata',
    64 * 1024,
  )
  const apiRelease = parseStrictJson(await apiResult.res.text(), 'GitHub release')
  const api = validateApiRelease(apiRelease)
  console.log(`[noor-sync] Release bound: ${api.tagName} (non-draft, non-prerelease)`)

  console.log(`[noor-sync] Downloading APK from API-identified asset: ${api.assetUrl}`)
  const apkResult = await fetchWithAllowlist(
    api.assetUrl,
    ASSET_HOSTS,
    'APK asset',
    NOOR_MAX_APK_BYTES,
  )
  const apkBytes = Buffer.from(await apkResult.res.arrayBuffer())
  if (apkBytes.byteLength > NOOR_MAX_APK_BYTES) {
    fail('APK exceeds the maximum allowed size')
  }
  const computedSha256 = verifyApkIntegrity(apkBytes, api.apkSizeBytes)
  assertDigestsAgree(api.apiAssetDigest, computedSha256)

  const identity = verifyApkIdentity(apkBytes, {
    packageName: NOOR_PACKAGE_NAME,
    versionCode: api.versionCode,
  })
  if (identity) {
    if (api.versionCode === null) {
      api.versionCode = identity.versionCode
    }
    console.log(
      `[noor-sync] APK identity OK: ${identity.packageName} versionCode=${identity.versionCode} versionName=${identity.versionName}`,
    )
  }

  if (api.versionCode === null) {
    fail('could not determine versionCode from release notes or aapt')
  }
  requirePositiveInteger(api.versionCode, 'versionCode')

  console.log(
    `[noor-sync] Integrity OK: ${apkBytes.byteLength} bytes, SHA-256 ${computedSha256}, versionCode ${api.versionCode}`,
  )
  console.log(
    `[noor-sync] Pinned signing certificate: ${NOOR_SIGNING_CERT_SHA256}`,
  )

  const currentVersionCode = committedVersionCode()
  const generated = buildGenerated(api, computedSha256)
  let existing
  try {
    existing = readFileSync(GENERATED_PATH, 'utf8')
  } catch {
    existing = undefined
  }
  const action = decidedGeneratedAction(
    currentVersionCode,
    api.versionCode,
    existing,
    generated,
  )
  const serialized = serialize(generated)

  if (dryRun) {
    console.log('[noor-sync] Dry run: generated metadata not written')
  } else if (action === 'write') {
    const tempPath = `${GENERATED_PATH}.tmp`
    writeFileSync(tempPath, serialized, 'utf8')
    renameSync(tempPath, GENERATED_PATH)
    console.log(`[noor-sync] Generated metadata written to ${NOOR_GENERATED_REL}`)
  } else {
    console.log('[noor-sync] Generated metadata unchanged (already in sync)')
  }

  const statusAfter = gitStatusLines()
  guardWorkingTree(statusBefore, statusAfter)

  console.log('---')
  console.log(JSON.stringify(generated, null, 2))
  console.log('---')
  if (action === 'noop') {
    console.log('[noor-sync] Status: already in sync (no-op).')
  } else {
    console.log(
      `[noor-sync] Status: ${action} for versionCode ${currentVersionCode} -> ${api.versionCode}.`,
    )
  }
  emitSyncResult(
    action === 'noop' ? 'noop' : 'sync',
    api.versionCode,
    currentVersionCode,
  )
  console.log('[noor-sync] DRY RUN — no commit, push, release or deploy performed')
}

const isDirectRun =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href
if (isDirectRun) {
  main().catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}
