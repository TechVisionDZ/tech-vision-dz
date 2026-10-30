import { noorReleaseConfig } from './noor-release.config'
import generated from './noor-release.generated.json'

export interface NoorRelease {
  name: string
  version: string
  versionCode: number
  packageName: string
  minAndroid: string
  minSdk: number
  apkAssetName: string
  apkSizeBytes: number
  apkSizeLabel: string
  sha256: string
  signingCertificateSha256: string
  /** Stable public download URL for users and landing page CTAs. */
  downloadUrl: string
  /** Version-specific release asset URL used during artifact verification. */
  releaseAssetUrl: string
  releaseUrl: string
  releaseTag: string
  releaseName: string
  releaseNotes: string
  publishedAt: string
  aabAssetName?: string | null
  aabSizeBytes?: number | null
  aabSizeLabel?: string | null
  aabDownloadUrl?: string | null
}

export const noorRelease: NoorRelease = {
  name: noorReleaseConfig.name,
  version: generated.version,
  versionCode: generated.versionCode,
  packageName: noorReleaseConfig.packageName,
  minAndroid: noorReleaseConfig.minAndroid,
  minSdk: noorReleaseConfig.minSdk,
  apkAssetName: generated.apkAssetName,
  apkSizeBytes: generated.apkSizeBytes,
  apkSizeLabel: generated.apkSizeLabel,
  sha256: generated.sha256,
  signingCertificateSha256: noorReleaseConfig.signingCertificateSha256,
  downloadUrl: `https://github.com/${noorReleaseConfig.repoOwner}/${noorReleaseConfig.repo}/releases/latest/download/${generated.apkAssetName || 'app-release.apk'}`,
  releaseAssetUrl: generated.downloadUrl,
  releaseUrl: generated.releaseUrl,
  releaseTag: generated.releaseTag,
  releaseName: generated.releaseName,
  releaseNotes: generated.releaseNotes,
  publishedAt: generated.publishedAt,
  aabAssetName: generated.aabAssetName ?? null,
  aabSizeBytes: generated.aabSizeBytes ?? null,
  aabSizeLabel: generated.aabSizeLabel ?? null,
  aabDownloadUrl: generated.aabDownloadUrl ?? null,
}
