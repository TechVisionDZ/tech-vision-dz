import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  NOOR_OFFICIAL_OWNER,
  NOOR_OFFICIAL_REPO,
  NOOR_PACKAGE_NAME,
  NOOR_SIGNING_CERT_SHA256,
  assertDigestsAgree,
  assertOfficialReleaseAssetUrl,
  buildGenerated,
  computeSyncResult,
  decidedGeneratedAction,
  parseAaptBadging,
  requireHttpsUrl,
  serialize,
  validateApiRelease,
  verifyApkIntegrity,
} from '../../scripts/sync-noor-release.mjs'

const SHA = '0451BCE4199A6702821C0033FC7D6631A807A5F4794ECCC6550EA3CB849642A7'
const OTHER_SHA =
  '0000000000000000000000000000000000000000000000000000000000000000'
const RELEASE_BASE = `https://github.com/${NOOR_OFFICIAL_OWNER}/${NOOR_OFFICIAL_REPO}/releases/download/v1.1.7`
const APK_URL = `${RELEASE_BASE}/app-release.apk`
const AAB_URL = `${RELEASE_BASE}/app-release.aab`

const goodApiRelease = {
  draft: false,
  prerelease: false,
  tag_name: 'v1.1.7',
  name: 'NOOR 1.1.7',
  body: 'Version Code: 9\n\nRelease notes here.',
  published_at: '2026-10-30T11:32:08Z',
  assets: [
    {
      name: 'app-release.apk',
      size: 5490311,
      browser_download_url: APK_URL,
      digest: `sha256:${SHA.toLowerCase()}`,
    },
    {
      name: 'app-release.aab',
      size: 4500000,
      browser_download_url: AAB_URL,
    },
  ],
}

describe('sync-noor-release isolation and security rules', () => {
  it('is pinned to the official NOOR repository, package and signing identity', () => {
    expect(NOOR_OFFICIAL_OWNER).toBe('TechVisionDZ')
    expect(NOOR_OFFICIAL_REPO).toBe('Noor')
    expect(NOOR_PACKAGE_NAME).toBe('dz.techvision.noor')
    expect(NOOR_SIGNING_CERT_SHA256).toBe(
      '6c4e68e4f8a1bc982a09611886f0eda25893642e24f14fa77642ea1a6b3ef83d',
    )
  })

  describe('URL allowlist', () => {
    it('rejects non-HTTPS and userinfo URLs', () => {
      expect(() =>
        requireHttpsUrl('http://github.com/TechVisionDZ/Noor', 'url'),
      ).toThrow(/must use HTTPS/)
      expect(() =>
        requireHttpsUrl('https://user:pass@github.com/TechVisionDZ/Noor', 'url'),
      ).toThrow(/must not contain userinfo/)
    })

    it('accepts only official release asset paths for the requested asset', () => {
      expect(() =>
        assertOfficialReleaseAssetUrl(APK_URL, 'apk', 'app-release.apk'),
      ).not.toThrow()
      expect(() =>
        assertOfficialReleaseAssetUrl(
          `https://github.com/other/Noor/releases/download/v1.1.7/app-release.apk`,
          'apk',
          'app-release.apk',
        ),
      ).toThrow(/not the official NOOR release asset URL/)
      expect(() =>
        assertOfficialReleaseAssetUrl(
          `${APK_URL}?download=1`,
          'apk',
          'app-release.apk',
        ),
      ).toThrow(/must not contain a query string or fragment/)
    })
  })

  describe('GitHub release validation', () => {
    it('accepts a non-draft, non-prerelease release with APK and AAB', () => {
      const api = validateApiRelease(goodApiRelease)
      expect(api.tagName).toBe('v1.1.7')
      expect(api.versionName).toBe('1.1.7')
      expect(api.versionCode).toBe(9)
      expect(api.apkSizeBytes).toBe(5490311)
      expect(api.assetUrl).toBe(APK_URL)
      expect(api.apiAssetDigest).toBe(SHA)
      expect(api.aabAssetName).toBe('app-release.aab')
      expect(api.aabSizeBytes).toBe(4500000)
      expect(api.publishedAt).toBe('2026-10-30T11:32:08Z')
    })

    it('handles missing optional AAB gracefully', () => {
      const releaseWithoutAab = {
        ...goodApiRelease,
        assets: [goodApiRelease.assets[0]],
      }
      const api = validateApiRelease(releaseWithoutAab)
      expect(api.aabAssetName).toBeNull()
      expect(api.aabSizeBytes).toBeNull()
      expect(api.aabDownloadUrl).toBeNull()
    })

    it('rejects drafts and prereleases', () => {
      expect(() =>
        validateApiRelease({ ...goodApiRelease, draft: true }),
      ).toThrow(/is a draft/)
      expect(() =>
        validateApiRelease({ ...goodApiRelease, prerelease: true }),
      ).toThrow(/is a prerelease/)
    })

    it('requires at least one APK asset', () => {
      const aab = goodApiRelease.assets[1]
      expect(() =>
        validateApiRelease({
          ...goodApiRelease,
          assets: [aab],
        }),
      ).toThrow(/no APK asset \(\.apk\) in the latest release/)
    })

    it('rejects a malformed GitHub asset digest', () => {
      const apk = { ...goodApiRelease.assets[0], digest: 'sha256:not-a-hash' }
      expect(() =>
        validateApiRelease({
          ...goodApiRelease,
          assets: [apk, goodApiRelease.assets[1]],
        }),
      ).toThrow(/sha256:<64 hex>/)
    })
  })

  describe('APK integrity chain', () => {
    const apkBytes = Buffer.from('verified-noor-apk-bytes')
    const apkSha = createHash('sha256').update(apkBytes).digest('hex')

    it('passes when size and SHA-256 match', () => {
      expect(verifyApkIntegrity(apkBytes, apkBytes.byteLength)).toBe(
        apkSha.toUpperCase(),
      )
    })

    it('fails when the downloaded size differs from asset.size', () => {
      expect(() =>
        verifyApkIntegrity(apkBytes, apkBytes.byteLength + 1),
      ).toThrow(/size mismatch/)
    })

    it('requires the GitHub digest and computed digest to agree', () => {
      expect(() => assertDigestsAgree(SHA, SHA)).not.toThrow()
      expect(() => assertDigestsAgree(OTHER_SHA, SHA)).toThrow(
        /GitHub asset digest mismatch/,
      )
    })
  })

  describe('APK package identity', () => {
    it('parses package, versionCode and versionName from aapt output', () => {
      expect(
        parseAaptBadging(
          "package: name='dz.techvision.noor' versionCode='9' versionName='1.1.7' platformBuildVersionName='16'\n",
        ),
      ).toEqual({
        packageName: 'dz.techvision.noor',
        versionCode: 9,
        versionName: '1.1.7',
      })
    })

    it('rejects unparseable aapt output', () => {
      expect(() => parseAaptBadging('unexpected output')).toThrow(
        /could not parse package identity/,
      )
    })
  })

  describe('downgrade protection, idempotency and metadata-only refresh policy', () => {
    it('classifies downgrade, no-op and sync candidates', () => {
      expect(computeSyncResult(9, 8)).toBe('downgrade')
      expect(computeSyncResult(9, 9)).toBe('noop')
      expect(computeSyncResult(9, 10)).toBe('sync')
    })

    it('blocks a downgrade', () => {
      expect(() => decidedGeneratedAction(9, 8, '{}', {})).toThrow(
        /version downgrade blocked/,
      )
    })

    it('treats identical same-version metadata as a no-op', () => {
      const api = validateApiRelease(goodApiRelease)
      const generated = buildGenerated(api, SHA.toLowerCase())
      const serialized = serialize(generated)
      expect(decidedGeneratedAction(9, 9, serialized, generated)).toBe('noop')
    })

    it('allows safe metadata-only refresh at the same versionCode when SHA-256 is identical', () => {
      const api = validateApiRelease(goodApiRelease)
      const generated = buildGenerated(api, SHA.toLowerCase())
      const oldGenerated = { ...generated, releaseNotes: 'Old notes' }
      const oldSerialized = serialize(oldGenerated)

      expect(decidedGeneratedAction(9, 9, oldSerialized, generated)).toBe('write')
    })

    it('blocks same-version replacement if the APK SHA-256 digest differs', () => {
      const api = validateApiRelease(goodApiRelease)
      const generated = buildGenerated(api, SHA.toLowerCase())
      const oldGenerated = { ...generated, sha256: OTHER_SHA }
      const oldSerialized = serialize(oldGenerated)

      expect(() => decidedGeneratedAction(9, 9, oldSerialized, generated)).toThrow(
        /versionCode is unchanged but the APK SHA-256 digest differs/,
      )
    })

    it('permits syncing to a newer versionCode', () => {
      const api = validateApiRelease(goodApiRelease)
      const generated = buildGenerated(api, SHA.toLowerCase())
      const oldGenerated = { ...generated, versionCode: 8 }
      const oldSerialized = serialize(oldGenerated)

      expect(decidedGeneratedAction(8, 9, oldSerialized, generated)).toBe('write')
    })
  })

  describe('generated metadata', () => {
    it('builds the isolated NOOR metadata', () => {
      const api = validateApiRelease(goodApiRelease)
      const generated = buildGenerated(api, SHA.toLowerCase())

      expect(generated).toMatchObject({
        version: '1.1.7',
        versionCode: 9,
        releaseTag: 'v1.1.7',
        releaseName: 'NOOR 1.1.7',
        apkAssetName: 'app-release.apk',
        apkSizeBytes: 5490311,
        sha256: SHA,
        downloadUrl: APK_URL,
        releaseUrl: `https://github.com/${NOOR_OFFICIAL_OWNER}/${NOOR_OFFICIAL_REPO}/releases/tag/v1.1.7`,
        publishedAt: '2026-10-30T11:32:08Z',
        aabAssetName: 'app-release.aab',
        aabSizeBytes: 4500000,
        aabDownloadUrl: AAB_URL,
      })
      expect(serialize(generated).endsWith('\n')).toBe(true)
    })
  })
})
