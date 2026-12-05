#!/usr/bin/env node
// Validates the official TECH VISION DZ Android release and, when an update is
// available, regenerates src/lib/app-release.generated.json.
//
// DRY RUN BY DESIGN: this script never stages, commits, or pushes anything.
// It only ever writes src/lib/app-release.generated.json (and nothing else).
//
// Sources of truth:
//   primary   -> update-manifest.json published as a GitHub release asset
//   secondary -> GitHub Releases API (draft/prerelease/tag/APK asset + size)
//   integrity -> the APK is downloaded from the API-identified asset, its byte
//                size must equal the API asset.size and its locally computed
//                SHA-256 must equal manifest.sha256
//
// Release binding: when the manifest download URL is versioned
// (/releases/download/<tag>/app-release.apk) the tag must equal the API
// tag_name. A stable /releases/latest/download/... manifest URL carries no tag;
// in that case the API-identified asset is the authoritative APK source.

import { appendFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(SCRIPT_DIR, '..')
const GENERATED_REL = 'src/lib/app-release.generated.json'
const GENERATED_PATH = resolve(ROOT, GENERATED_REL)

export const OFFICIAL_OWNER = 'TechVisionDZ'
export const OFFICIAL_REPO = 'tech-vision-dz-android'
export const APK_ASSET = 'app-release.apk'
export const MANIFEST_URL =
  'https://github.com/TechVisionDZ/tech-vision-dz-android/releases/latest/download/update-manifest.json'
export const RELEASES_API_URL =
  'https://api.github.com/repos/TechVisionDZ/tech-vision-dz-android/releases/latest'
const ASSET_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
])
const API_HOSTS = new Set(['api.github.com'])
const SHA256_RE = /^[A-Fa-f0-9]{64}$/
const MAX_REDIRECTS = 8

function fail(message) {
  throw new Error(`[sync] ${message}`)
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
    fail(`${label} must not contain userinfo: ${label}`)
  }
  if (parsed.port !== '' && parsed.port !== '443') {
    fail(`${label} must use the default HTTPS port (443)`)
  }
  return parsed
}

async function fetchWithAllowlist(url, allowedHosts, expectedType) {
  let current = url
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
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
      headers: { 'user-agent': 'tech-vision-dz-website-sync' },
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

export function assertOfficialReleaseAssetUrl(value, label) {
  requireHttpsUrl(value, label)
  let parsed
  try {
    parsed = new URL(value)
  } catch {
    fail(`${label} is not a valid URL: ${value}`)
  }
  const prefix = `/${OFFICIAL_OWNER}/${OFFICIAL_REPO}/releases/`
  if (parsed.hostname !== 'github.com' || !parsed.pathname.startsWith(prefix)) {
    fail(`${label} is not the official release asset URL: ${value}`)
  }
  if (!parsed.pathname.endsWith(`/${APK_ASSET}`)) {
    fail(`${label} must point at ${APK_ASSET}`)
  }
  return value
}

export function extractManifestReleaseTag(downloadUrl) {
  let parsed
  try {
    parsed = new URL(downloadUrl)
  } catch {
    fail(`manifest.downloadUrl is not a valid URL: ${downloadUrl}`)
  }
  const match = parsed.pathname.match(
    /^\/[^/]+\/[^/]+\/releases\/download\/([^/]+)\/app-release\.apk$/,
  )
  if (!match) return null
  try {
    return decodeURIComponent(match[1])
  } catch {
    fail(`manifest.downloadUrl contains an invalid release tag: ${match[1]}`)
  }
}

export function bindRelease(manifest, api) {
  const manifestTag = extractManifestReleaseTag(manifest.downloadUrl)
  if (manifestTag !== null && manifestTag !== api.tagName) {
    fail(
      `release binding mismatch: manifest tag '${manifestTag}' != API tag '${api.tagName}'`,
    )
  }
  return manifestTag
}

export function validateManifest(manifest) {
  requirePositiveInteger(manifest.versionCode, 'manifest.versionCode')
  requireNonEmptyString(manifest.versionName, 'manifest.versionName')
  const downloadUrl = assertOfficialReleaseAssetUrl(
    manifest.downloadUrl,
    'manifest.downloadUrl',
  )
  if (manifest.releaseNotes !== undefined && typeof manifest.releaseNotes !== 'string') {
    fail('manifest.releaseNotes must be a string when present')
  }
  if (manifest.minimumVersionCode !== undefined) {
    requirePositiveInteger(manifest.minimumVersionCode, 'manifest.minimumVersionCode')
  }
  const sha256 = requireSha256(manifest.sha256, 'manifest.sha256')

  return { ...manifest, downloadUrl, sha256, versionCode: manifest.versionCode }
}

export function validateApiRelease(release, manifestDownloadUrl) {
  if (release.draft !== false) fail('latest GitHub release is a draft')
  if (release.prerelease !== false) fail('latest GitHub release is a prerelease')
  const tagName = requireNonEmptyString(release.tag_name, 'release.tag_name')
  const assets = Array.isArray(release.assets) ? release.assets : []
  const apkAsset = assets.find((asset) => asset.name === APK_ASSET)
  if (!apkAsset) fail(`no asset named ${APK_ASSET} in the latest release`)
  const apkSizeBytes = requirePositiveInteger(apkAsset.size, 'apk asset size')
  const assetUrl = assertOfficialReleaseAssetUrl(
    apkAsset.browser_download_url,
    'apk browser_download_url',
  )
  const manifestAsset = extractManifestReleaseTag(manifestDownloadUrl)
  if (manifestAsset === null) {
    const manifestPath = new URL(manifestDownloadUrl).pathname
    if (manifestPath !== `/${OFFICIAL_OWNER}/${OFFICIAL_REPO}/releases/latest/download/${APK_ASSET}`) {
      fail(`manifest asset path is not the stable latest asset: ${manifestPath}`)
    }
  }
  return { tagName, apkSizeBytes, assetUrl }
}

export function computeSyncResult(currentVersionCode, candidateVersionCode) {
  if (candidateVersionCode < currentVersionCode) return 'downgrade'
  if (candidateVersionCode === currentVersionCode) return 'noop'
  return 'sync'
}

export function verifyApkIntegrity(actualBytes, expectedSize, manifestSha256) {
  if (actualBytes.byteLength !== expectedSize) {
    fail(
      `APK size mismatch: downloaded ${actualBytes.byteLength} bytes vs API asset.size ${expectedSize}`,
    )
  }
  const apkHash = createHash('sha256').update(actualBytes).digest('hex')
  if (apkHash.toUpperCase() !== manifestSha256.toUpperCase()) {
    fail(
      `APK SHA-256 mismatch: computed ${apkHash.toUpperCase()} vs manifest ${manifestSha256.toUpperCase()}`,
    )
  }
  return apkHash.toUpperCase()
}

function committedVersionCode() {
  let raw
  try {
    raw = git(['show', `HEAD:${GENERATED_REL}`])
  } catch (error) {
    const stderr = String(error.stderr ?? '')
    const pathMissing =
      stderr.includes(`does not exist in 'HEAD'`) ||
      stderr.includes(`exists on disk, but not in 'HEAD'`)
    if (error.status === 128 && pathMissing) return 0
    throw error
  }
  return requirePositiveInteger(
    parseStrictJson(raw, `HEAD:${GENERATED_REL}`).versionCode,
    'committed versionCode',
  )
}

export function sizeLabel(bytes) {
  return `~${(bytes / 1048576).toFixed(2)} م.ب`
}

export function buildGenerated(manifest, api) {
  return {
    version: manifest.versionName,
    versionCode: manifest.versionCode,
    releaseTag: api.tagName,
    apkSizeBytes: api.apkSizeBytes,
    apkSizeLabel: sizeLabel(api.apkSizeBytes),
    sha256: manifest.sha256.toUpperCase(),
    downloadUrl: `https://github.com/${OFFICIAL_OWNER}/${OFFICIAL_REPO}/releases/latest/download/${APK_ASSET}`,
    releaseUrl: `https://github.com/${OFFICIAL_OWNER}/${OFFICIAL_REPO}/releases/tag/${api.tagName}`,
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
    if (path !== GENERATED_REL) {
      fail(`unexpected working tree change: ${line}`)
    }
  }
}

function emitSyncResult(value, candidateVersionCode, currentVersionCode) {
  console.log(`SYNC_RESULT=${value}`)
  console.log(`CANDIDATE_VERSION_CODE=${candidateVersionCode}`)
  console.log(`CURRENT_VERSION_CODE=${currentVersionCode}`)
  if (process.env.GITHUB_OUTPUT) {
    const lines = [
      `sync_result=${value}`,
      `candidate_version_code=${candidateVersionCode}`,
      `current_version_code=${currentVersionCode}`,
    ]
    appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`, 'utf8')
  }
}

async function main() {
  const statusBefore = gitStatusLines()

  console.log('Fetching official release manifest...')
  const manifestResult = await fetchWithAllowlist(MANIFEST_URL, ASSET_HOSTS, 'manifest')
  const manifest = validateManifest(parseStrictJson(await manifestResult.res.text(), 'manifest'))

  console.log('Querying GitHub Releases API...')
  const apiResult = await fetchWithAllowlist(RELEASES_API_URL, API_HOSTS, 'release metadata')
  const apiRelease = parseStrictJson(await apiResult.res.text(), 'GitHub release')
  const api = validateApiRelease(apiRelease, manifest.downloadUrl)
  const manifestTag = bindRelease(manifest, api)
  console.log(
    `Release bound: API tag '${api.tagName}'${manifestTag === null ? ' (stable manifest URL, no tag)' : ` == manifest tag '${manifestTag}'`}`,
  )

  console.log(`Downloading APK from API-identified asset: ${api.assetUrl}`)
  const apkResult = await fetchWithAllowlist(api.assetUrl, ASSET_HOSTS, 'APK asset')
  const apkBytes = Buffer.from(await apkResult.res.arrayBuffer())
  const apkSha = verifyApkIntegrity(apkBytes, api.apkSizeBytes, manifest.sha256)
  console.log(`APK integrity OK: ${apkBytes.byteLength} bytes, SHA-256 ${apkSha}`)

  const currentVersionCode = committedVersionCode()
  const result = computeSyncResult(currentVersionCode, manifest.versionCode)
  if (result === 'downgrade') {
    fail(
      `version downgrade blocked: candidate ${manifest.versionCode} < committed ${currentVersionCode}`,
    )
  }

  const generated = buildGenerated(manifest, api)
  const serialized = serialize(generated)
  let existing
  try {
    existing = readFileSync(GENERATED_PATH, 'utf8')
  } catch {
    existing = undefined
  }
  const needsWrite = existing !== serialized
  if (needsWrite) {
    writeFileSync(GENERATED_PATH, serialized, 'utf8')
    console.log(`Generated metadata written to ${GENERATED_REL}`)
  } else {
    console.log('Generated metadata unchanged (already in sync).')
  }

  const statusAfter = gitStatusLines()
  guardWorkingTree(statusBefore, statusAfter)

  console.log('---')
  console.log(JSON.stringify(generated, null, 2))
  console.log('---')
  if (result === 'noop') {
    console.log('Status: already in sync (no-op).')
  } else {
    console.log(
      `Status: release sync available ${currentVersionCode} -> ${manifest.versionCode}.`,
    )
  }
  emitSyncResult(result === 'sync' ? 'sync' : 'noop', manifest.versionCode, currentVersionCode)
  console.log('DRY RUN — no commit or push performed')
}

const isDirectRun =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href
if (isDirectRun) {
  main().catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}