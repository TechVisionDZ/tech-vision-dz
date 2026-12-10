import { noteyReleaseConfig } from './notey-release.config'
import generated from './notey-release.generated.json'

export interface NoteyRelease {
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
  /** Version-specific GitHub release asset URL. */
  releaseAssetUrl: string
  /** Public download URL shown to users. */
  downloadUrl: string
  releaseUrl: string
  releaseTag: string
  releaseName: string
  publishedAt: string
}

export const noteyRelease: NoteyRelease = {
  name: noteyReleaseConfig.name,
  version: generated.version,
  versionCode: generated.versionCode,
  packageName: noteyReleaseConfig.packageName,
  minAndroid: noteyReleaseConfig.minAndroid,
  minSdk: noteyReleaseConfig.minSdk,
  apkAssetName: generated.apkAssetName,
  apkSizeBytes: generated.apkSizeBytes,
  apkSizeLabel: generated.apkSizeLabel,
  sha256: generated.sha256,
  releaseAssetUrl: generated.downloadUrl,
  downloadUrl: generated.downloadUrl,
  releaseUrl: generated.releaseUrl,
  releaseTag: generated.releaseTag,
  releaseName: generated.releaseName,
  publishedAt: generated.publishedAt,
}
