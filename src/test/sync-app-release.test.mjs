import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  APK_ASSET,
  OFFICIAL_OWNER,
  OFFICIAL_REPO,
  bindRelease,
  buildGenerated,
  computeSyncResult,
  extractManifestReleaseTag,
  requireHttpsUrl,
  serialize,
  validateApiRelease,
  validateManifest,
  verifyApkIntegrity,
} from '../../scripts/sync-app-release.mjs'

const DOWNLOAD = `https://github.com/${OFFICIAL_OWNER}/${OFFICIAL_REPO}/releases`
const STABLE_APK_URL = `${DOWNLOAD}/latest/download/${APK_ASSET}`
const VERSIONED_APK_URL = `${DOWNLOAD}/download/v1.0.1/${APK_ASSET}`

const goodManifest = {
  versionCode: 2,
  versionName: '1.0.0',
  downloadUrl: VERSIONED_APK_URL,
  releaseNotes: '',
  minimumVersionCode: 1,
  sha256: 'ee1c4a6120feb2c230cd19e9cd98327f9e9793bbd07c1887f0c86565b849a4ac',
}

const goodRelease = {
  draft: false,
  prerelease: false,
  tag_name: 'v1.0.1',
  assets: [
    {
      name: APK_ASSET,
      size: 3215139,
      browser_download_url: VERSIONED_APK_URL,
    },
  ],
}

const apkBytes = Buffer.alloc(3215139)

describe('sync-app-release security rules', () => {
  describe('manifest/release binding', () => {
    it('extracts the tag from a versioned manifest URL', () => {
      expect(extractManifestReleaseTag(VERSIONED_APK_URL)).toBe('v1.0.1')
    })

    it('returns null for a stable latest manifest URL', () => {
      expect(extractManifestReleaseTag(STABLE_APK_URL)).toBeNull()
    })

    it('binds a versioned manifest tag to the matching API tag', () => {
      expect(bindRelease(goodManifest, { tagName: 'v1.0.1' })).toBe('v1.0.1')
    })

    it('rejects a versioned manifest tag that differs from the API tag', () => {
      const stale = { ...goodManifest, downloadUrl: `${DOWNLOAD}/download/v1.0.0/${APK_ASSET}` }
      expect(() => bindRelease(stale, { tagName: 'v1.0.1' })).toThrow(/binding mismatch/)
    })

    it('accepts a stable latest manifest URL without inventing a tag', () => {
      const stable = { ...goodManifest, downloadUrl: STABLE_APK_URL }
      expect(bindRelease(stable, { tagName: 'v1.0.1' })).toBeNull()
      expect(validateApiRelease(goodRelease, STABLE_APK_URL).apkSizeBytes).toBe(3215139)
    })
  })

  describe('APK integrity chain', () => {
    it('passes when size and SHA-256 match', () => {
      const expectedHash = createHash('sha256').update(apkBytes).digest('hex')
      expect(verifyApkIntegrity(apkBytes, 3215139, expectedHash)).toBe(
        expectedHash.toUpperCase(),
      )
    })

    it('fails when the downloaded byte size differs from API asset.size', () => {
      expect(() => verifyApkIntegrity(apkBytes, 3215138, goodManifest.sha256)).toThrow(
        /size mismatch/,
      )
    })

    it('fails when the computed SHA-256 differs from the manifest', () => {
      expect(() =>
        verifyApkIntegrity(
          apkBytes,
          3215139,
          'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
        ),
      ).toThrow(/SHA-256 mismatch/)
    })
  })

  describe('URL hardening', () => {
    it('rejects userinfo in URLs', () => {
      expect(() => requireHttpsUrl(`https://user:pass@github.com/${APK_ASSET}`, 'u')).toThrow(
        /userinfo/,
      )
    })

    it('rejects non-443 ports', () => {
      expect(() => requireHttpsUrl(`https://github.com:9999/${APK_ASSET}`, 'u')).toThrow(
        /default HTTPS port/,
      )
    })

    it('accepts an explicit :443 port', () => {
      expect(requireHttpsUrl(`${DOWNLOAD}/download/v1.0.1/${APK_ASSET}`, 'u')).toBe(
        `${DOWNLOAD}/download/v1.0.1/${APK_ASSET}`,
      )
    })

    it('rejects plain HTTP', () => {
      expect(() => requireHttpsUrl(`http://github.com/${APK_ASSET}`, 'u')).toThrow(/HTTPS/)
    })
  })

  describe('manifest validation', () => {
    it('accepts the current verified manifest', () => {
      expect(validateManifest(goodManifest).versionCode).toBe(2)
    })

    it('accepts the real v1.1.4 manifest without releaseNotes/minimumVersionCode', () => {
      const v114Manifest = {
        versionCode: 7,
        versionName: '1.1.4',
        downloadUrl: `https://github.com/${OFFICIAL_OWNER}/${OFFICIAL_REPO}/releases/download/v1.1.4/${APK_ASSET}`,
        sha256: '0ced03e2a78d06d194bbaa5d6c8dbe9f84fe6f0af158942642bebc4876390428',
      }
      const validated = validateManifest(v114Manifest)
      expect(validated.versionCode).toBe(7)
      expect(validated.releaseNotes).toBeUndefined()
      expect(validated.minimumVersionCode).toBeUndefined()
    })

    it('still rejects a non-string releaseNotes when present', () => {
      for (const bad of [null, 42, [], {}]) {
        expect(() => validateManifest({ ...goodManifest, releaseNotes: bad })).toThrow(
          /string when present/,
        )
      }
    })

    it('still rejects a non-positive minimumVersionCode when present', () => {
      for (const bad of [0, -1, 1.5, '2']) {
        expect(() => validateManifest({ ...goodManifest, minimumVersionCode: bad })).toThrow(
          /positive integer/,
        )
      }
    })

    it('rejects a non-positive integer versionCode', () => {
      for (const bad of [0, -1, 1.5, '2']) {
        expect(() => validateManifest({ ...goodManifest, versionCode: bad })).toThrow(
          /positive integer/,
        )
      }
    })

    it('rejects an invalid SHA-256', () => {
      expect(() => validateManifest({ ...goodManifest, sha256: '' })).toThrow(/non-empty string/)
      for (const bad of ['zzzz', 'not-a-sha', 'a'.repeat(63), 'a'.repeat(65)]) {
        expect(() => validateManifest({ ...goodManifest, sha256: bad })).toThrow(
          /64 hexadecimal/,
        )
      }
    })

    it('rejects a download URL outside the official repository asset path', () => {
      expect(() =>
        validateManifest({
          ...goodManifest,
          downloadUrl: 'https://github.com/evil/other/releases/download/v1.0.0/app-release.apk',
        }),
      ).toThrow(/not the official release asset URL/)
    })

    it('rejects a manifest lacking required fields', () => {
      expect(() => validateManifest({ versionCode: 2 })).toThrow(/non-empty string/)
    })
  })

  describe('GitHub API release validation', () => {
    it('rejects a draft release', () => {
      expect(() => validateApiRelease({ ...goodRelease, draft: true }, VERSIONED_APK_URL)).toThrow(
        /draft/,
      )
    })

    it('rejects a prerelease', () => {
      expect(() =>
        validateApiRelease({ ...goodRelease, prerelease: true }, VERSIONED_APK_URL),
      ).toThrow(/prerelease/)
    })

    it('rejects a release missing the APK asset', () => {
      expect(
        () =>
          validateApiRelease({ ...goodRelease, assets: [] }, VERSIONED_APK_URL),
      ).toThrow(/no asset named/)
    })

    it('rejects a non-positive asset size', () => {
      const release = {
        ...goodRelease,
        assets: [{ name: APK_ASSET, size: 0, browser_download_url: VERSIONED_APK_URL }],
      }
      expect(() => validateApiRelease(release, VERSIONED_APK_URL)).toThrow(/positive integer/)
    })

    it('rejects an asset URL outside the official repository', () => {
      const release = {
        ...goodRelease,
        assets: [
          {
            name: APK_ASSET,
            size: 3215139,
            browser_download_url: 'https://github.com/other/repo/releases/download/v1.0.1/app-release.apk',
          },
        ],
      }
      expect(() => validateApiRelease(release, VERSIONED_APK_URL)).toThrow(
        /not the official release asset URL/,
      )
    })

    it('accepts the exact latest path and rejects non-latest manifest asset paths', () => {
      expect(() => validateApiRelease(goodRelease, STABLE_APK_URL)).not.toThrow()
      expect(() =>
        validateApiRelease(goodRelease, `${DOWNLOAD}/download/v1.0.1/${APK_ASSET}`),
      ).not.toThrow()
      expect(() =>
        validateApiRelease(goodRelease, `${DOWNLOAD}/latest/download/other.apk`),
      ).toThrow()
    })
  })

  describe('synchronization decision', () => {
    it('classifies a matching versionCode as noop', () => {
      expect(computeSyncResult(2, 2)).toBe('noop')
    })

    it('classifies a newer versionCode as sync', () => {
      expect(computeSyncResult(1, 2)).toBe('sync')
      expect(computeSyncResult(0, 2)).toBe('sync')
    })

    it('classifies an older versionCode as downgrade', () => {
      expect(computeSyncResult(3, 2)).toBe('downgrade')
    })
  })

  describe('generated output preservation', () => {
    it('still produces the current verified metadata with the stable website URL', () => {
      const generated = buildGenerated(goodManifest, {
        tagName: 'v1.0.1',
        apkSizeBytes: 3215139,
        assetUrl: VERSIONED_APK_URL,
      })
      expect(generated).toEqual({
        version: '1.0.0',
        versionCode: 2,
        releaseTag: 'v1.0.1',
        apkSizeBytes: 3215139,
        apkSizeLabel: '~3.07 م.ب',
        sha256: 'EE1C4A6120FEB2C230CD19E9CD98327F9E9793BBD07C1887F0C86565B849A4AC',
        downloadUrl: STABLE_APK_URL,
        releaseUrl: `${DOWNLOAD}/tag/v1.0.1`,
      })
    })
  })
})