import { techyPlayerReleaseConfig } from './techy-player-release.config'
import generated from './techy-player-release.generated.json'

export interface TechyPlayerRelease {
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
  releaseAssetUrl: string
  downloadUrl: string
  releaseUrl: string
  releaseTag: string
  releaseName: string
  publishedAt: string
}

export const techyPlayerRelease: TechyPlayerRelease = {
  name: techyPlayerReleaseConfig.name,
  version: generated.version,
  versionCode: generated.versionCode,
  packageName: techyPlayerReleaseConfig.packageName,
  minAndroid: techyPlayerReleaseConfig.minAndroid,
  minSdk: techyPlayerReleaseConfig.minSdk,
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
