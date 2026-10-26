import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  NOOR_APK_ASSET,
  NOOR_MANIFEST_ASSET,
  NOOR_MAX_APK_BYTES,
  NOOR_MAX_MANIFEST_BYTES,
  NOOR_OFFICIAL_OWNER,
  NOOR_OFFICIAL_REPO,
  NOOR_PACKAGE_NAME,
  NOOR_SIGNING_CERT_SHA256,
  assertDigestsAgree,
  assertManifestMatchesTag,
  assertOfficialReleaseAssetUrl,
  assertStableManifestUrl,
  buildGenerated,
  computeSyncResult,
  decidedGeneratedAction,
  parseAaptBadging,
  requireHttpsUrl,
  serialize,
  validateApiRelease,
  validateManifest,
  verifyApkIntegrity,
} from '../../scripts/sync-noor-release.mjs'

const SHA = '0451BCE4199A6702821C0033FC7D6631A807A5F4794ECCC6550EA3CB849642A7'
const OTHER_SHA =
  '0000000000000000000000000000000000000000000000000000000000000000'
const RELEASE_BASE = `https://github.com/${NOOR_OFFICIAL_OWNER}/${NOOR_OFFICIAL_REPO}/releases/download/v1.1.4`
const APK_URL = `${RELEASE_BASE}/${NOOR_APK_ASSET}`
const MANIFEST_URL = `${RELEASE_BASE}/${NOOR_MANIFEST_ASSET}`

const goodManifest = {
  schemaVersion: 1,
  versionCode: 6,
  versionName: '1.1.4',
  apkAsset: NOOR_APK_ASSET,
  sha256: SHA,
  minimumSupportedVersionCode: 1,
  mandatory: false,
  publishedAt: '2026-10-26T12:39:51Z',
  releaseNotes: { ar: 'ملاحظات', en: 'Notes', fr: 'Notes' },
}

const goodApiRelease = {
  draft: false,
  prerelease: false,
  tag_name: 'v1.1.4',
  published_at: '2026-10-26T12:39:51Z',
  assets: [
    {
      name: NOOR_APK_ASSET,
      size: 5466407,
      browser_download_url: APK_URL,
      digest: `sha256:${SHA.toLowerCase()}`,
    },
    {
      name: NOOR_MANIFEST_ASSET,
      size: 512,
      browser_download_url: MANIFEST_URL,
    },
  ],
}

describe('sync-noor-release isolation and security rules', () => {
  it('is pinned to the official NOOR repository, package and signing identity', () => {
    expect(NOOR_OFFICIAL_OWNER).toBe('nnou64396')
    expect(NOOR_OFFICIAL_REPO).toBe('Noor')
    expect(NOOR_PACKAGE_NAME).toBe('com.noor.islamic')
    expect(NOOR_SIGNING_CERT_SHA256).toBe(
      '6c4e68e4f8a1bc982a09611886f0eda25893642e24f14fa77642ea1a6b3ef83d',
    )
    expect(NOOR_APK_ASSET).toBe('app-release.apk')
    expect(NOOR_MANIFEST_ASSET).toBe('noor-update.json')
  })

  describe('URL allowlist', () => {
    it('accepts only the stable official manifest URL', () => {
      expect(() =>
        assertStableManifestUrl(
          'https://github.com/nnou64396/Noor/releases/latest/download/noor-update.json',
        ),
      ).not.toThrow()
      expect(() =>
        assertStableManifestUrl(
          'https://github.com/evil/Noor/releases/latest/download/noor-update.json',
        ),
      ).toThrow(/not the official stable NOOR manifest/)
    })

    it('rejects non-HTTPS and userinfo URLs', () => {
      expect(() =>
        requireHttpsUrl('http://github.com/nnou64396/Noor', 'url'),
      ).toThrow(/must use HTTPS/)
      expect(() =>
        requireHttpsUrl('https://user:pass@github.com/nnou64396/Noor', 'url'),
      ).toThrow(/must not contain userinfo/)
    })

    it('accepts only official release asset paths for the requested asset', () => {
      expect(() =>
        assertOfficialReleaseAssetUrl(APK_URL, 'apk', NOOR_APK_ASSET),
      ).not.toThrow()
      expect(() =>
        assertOfficialReleaseAssetUrl(
          `https://github.com/other/Noor/releases/download/v1.1.4/${NOOR_APK_ASSET}`,
          'apk',
          NOOR_APK_ASSET,
        ),
      ).toThrow(/not the official NOOR release asset URL/)
      expect(() =>
        assertOfficialReleaseAssetUrl(
          `${APK_URL}?download=1`,
          'apk',
          NOOR_APK_ASSET,
        ),
      ).toThrow(/must not contain a query string or fragment/)
      expect(() =>
        assertOfficialReleaseAssetUrl(APK_URL, 'manifest', NOOR_MANIFEST_ASSET),
      ).toThrow(/must point at noor-update.json/)
    })
  })

  describe('manifest validation', () => {
    it('normalises a valid manifest and binds it to its version tag', () => {
      const manifest = validateManifest(goodManifest)
      expect(manifest).toMatchObject({
        schemaVersion: 1,
        versionCode: 6,
        versionName: '1.1.4',
        apkAsset: NOOR_APK_ASSET,
        sha256: SHA,
      })
      expect(assertManifestMatchesTag(manifest, 'v1.1.4')).toBe('v1.1.4')
      expect(() => assertManifestMatchesTag(manifest, 'v1.1.5')).toThrow(
        /release binding mismatch/,
      )
    })

    it('rejects an unsupported schema, asset name or digest', () => {
      expect(() =>
        validateManifest({ ...goodManifest, schemaVersion: 2 }),
      ).toThrow(/schemaVersion must be 1/)
      expect(() =>
        validateManifest({ ...goodManifest, apkAsset: 'other.apk' }),
      ).toThrow(/apkAsset must be app-release.apk/)
      expect(() =>
        validateManifest({ ...goodManifest, sha256: 'abc' }),
      ).toThrow(/exactly 64 hexadecimal characters/)
    })

    it('rejects an invalid version code and malformed release notes', () => {
      expect(() =>
        validateManifest({ ...goodManifest, versionCode: 0 }),
      ).toThrow(/positive integer/)
      expect(() =>
        validateManifest({
          ...goodManifest,
          releaseNotes: { ar: '' },
        }),
      ).toThrow(/releaseNotes.ar must be a non-empty string/)
    })
  })

  describe('GitHub release validation', () => {
    it('accepts a non-draft, non-prerelease release with one APK and one manifest', () => {
      const api = validateApiRelease(goodApiRelease)
      expect(api.tagName).toBe('v1.1.4')
      expect(api.apkSizeBytes).toBe(5466407)
      expect(api.assetUrl).toBe(APK_URL)
      expect(api.apiAssetDigest).toBe(SHA)
      expect(api.publishedAt).toBe('2026-10-26T12:39:51Z')
    })

    it('rejects drafts and prereleases', () => {
      expect(() =>
        validateApiRelease({ ...goodApiRelease, draft: true }),
      ).toThrow(/is a draft/)
      expect(() =>
        validateApiRelease({ ...goodApiRelease, prerelease: true }),
      ).toThrow(/is a prerelease/)
    })

    it('requires exactly one APK and one manifest asset', () => {
      const apk = goodApiRelease.assets[0]
      const manifest = goodApiRelease.assets[1]
      expect(() =>
        validateApiRelease({
          ...goodApiRelease,
          assets: [manifest],
        }),
      ).toThrow(/no asset named app-release.apk/)
      expect(() =>
        validateApiRelease({
          ...goodApiRelease,
          assets: [apk, { ...apk }, manifest],
        }),
      ).toThrow(/multiple app-release.apk assets/)
      expect(() =>
        validateApiRelease({ ...goodApiRelease, assets: [apk] }),
      ).toThrow(/exactly one noor-update.json asset/)
    })

    it('enforces the APK and manifest size caps', () => {
      const apk = {
        ...goodApiRelease.assets[0],
        size: NOOR_MAX_APK_BYTES + 1,
      }
      expect(() =>
        validateApiRelease({
          ...goodApiRelease,
          assets: [apk, goodApiRelease.assets[1]],
        }),
      ).toThrow(/APK asset is too large/)

      const manifest = {
        ...goodApiRelease.assets[1],
        size: NOOR_MAX_MANIFEST_BYTES + 1,
      }
      expect(() =>
        validateApiRelease({
          ...goodApiRelease,
          assets: [goodApiRelease.assets[0], manifest],
        }),
      ).toThrow(/manifest asset is too large/)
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
    const apkBytes = Buffer.from('verified-nooor-apk-bytes')
    const apkSha = createHash('sha256').update(apkBytes).digest('hex')

    it('passes when size and SHA-256 match', () => {
      expect(
        verifyApkIntegrity(apkBytes, apkBytes.byteLength, apkSha),
      ).toBe(apkSha.toUpperCase())
    })

    it('fails when the downloaded size differs from asset.size', () => {
      expect(() =>
        verifyApkIntegrity(apkBytes, apkBytes.byteLength + 1, apkSha),
      ).toThrow(/size mismatch/)
    })

    it('fails when the computed SHA-256 differs from the manifest', () => {
      expect(() =>
        verifyApkIntegrity(apkBytes, apkBytes.byteLength, OTHER_SHA),
      ).toThrow(/APK SHA-256 mismatch/)
    })

    it('requires the manifest, GitHub digest and computed digest to agree', () => {
      expect(() => assertDigestsAgree(SHA, SHA, SHA)).not.toThrow()
      expect(() => assertDigestsAgree(SHA, OTHER_SHA, SHA)).toThrow(
        /GitHub asset digest mismatch/,
      )
      expect(() => assertDigestsAgree(SHA, null, OTHER_SHA)).toThrow(
        /APK SHA-256 mismatch/,
      )
    })
  })

  describe('APK package identity', () => {
    it('parses package, versionCode and versionName from aapt output', () => {
      expect(
        parseAaptBadging(
          "package: name='com.noor.islamic' versionCode='6' versionName='1.1.4' platformBuildVersionName='16'\n",
        ),
      ).toEqual({
        packageName: 'com.noor.islamic',
        versionCode: 6,
        versionName: '1.1.4',
      })
    })

    it('rejects unparseable aapt output', () => {
      expect(() => parseAaptBadging('unexpected output')).toThrow(
        /could not parse package identity/,
      )
    })
  })

  describe('downgrade protection and idempotency', () => {
    it('classifies downgrade, no-op and sync candidates', () => {
      expect(computeSyncResult(6, 5)).toBe('downgrade')
      expect(computeSyncResult(6, 6)).toBe('noop')
      expect(computeSyncResult(6, 7)).toBe('sync')
    })

    it('blocks a downgrade', () => {
      expect(() => decidedGeneratedAction(6, 5, '{}', '{}')).toThrow(
        /version downgrade blocked/,
      )
    })

    it('blocks replacing last-known-good metadata at the same versionCode', () => {
      expect(() => decidedGeneratedAction(6, 6, 'old', 'new')).toThrow(
        /refusing to replace last-known-good metadata/,
      )
    })

    it('treats identical same-version metadata as a no-op and unchanged sync idempotently', () => {
      expect(decidedGeneratedAction(6, 6, 'same', 'same')).toBe('noop')
      expect(decidedGeneratedAction(6, 7, 'same', 'same')).toBe('unchanged')
      expect(decidedGeneratedAction(6, 7, 'old', 'new')).toBe('write')
    })
  })

  describe('generated metadata', () => {
    it('builds the isolated NOOR metadata with both digest sources', () => {
      const manifest = validateManifest(goodManifest)
      const api = validateApiRelease(goodApiRelease)
      const generated = buildGenerated(manifest, api, SHA.toLowerCase())

      expect(generated).toEqual({
        version: '1.1.4',
        versionCode: 6,
        releaseTag: 'v1.1.4',
        apkSizeBytes: 5466407,
        apkSizeLabel: '~5.21 م.ب',
        manifestSha256: SHA,
        sha256: SHA,
        downloadUrl: `https://github.com/${NOOR_OFFICIAL_OWNER}/${NOOR_OFFICIAL_REPO}/releases/latest/download/${NOOR_APK_ASSET}`,
        releaseUrl: `https://github.com/${NOOR_OFFICIAL_OWNER}/${NOOR_OFFICIAL_REPO}/releases/tag/v1.1.4`,
        publishedAt: '2026-10-26T12:39:51Z',
      })
      expect(serialize(generated).endsWith('\n')).toBe(true)
    })
  })
})
