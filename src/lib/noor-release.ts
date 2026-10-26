import { noorReleaseConfig } from './noor-release.config'
import generated from './noor-release.generated.json'

export interface NoorRelease {
  name: string
  version: string
  versionCode: number
  packageName: string
  minAndroid: string
  minSdk: number
  apkSizeBytes: number
  apkSizeLabel: string
  /** SHA-256 published in noor-update.json on GitHub. */
  manifestSha256: string
  /** SHA-256 computed locally from the downloaded APK during verification. */
  sha256: string
  signingCertificateSha256: string
  downloadUrl: string
  releaseUrl: string
  releaseTag: string
  publishedAt: string
}

export const noorRelease: NoorRelease = {
  name: noorReleaseConfig.name,
  version: generated.version,
  versionCode: generated.versionCode,
  packageName: noorReleaseConfig.packageName,
  minAndroid: noorReleaseConfig.minAndroid,
  minSdk: noorReleaseConfig.minSdk,
  apkSizeBytes: generated.apkSizeBytes,
  apkSizeLabel: generated.apkSizeLabel,
  manifestSha256: generated.manifestSha256,
  sha256: generated.sha256,
  signingCertificateSha256: noorReleaseConfig.signingCertificateSha256,
  downloadUrl: generated.downloadUrl,
  releaseUrl: generated.releaseUrl,
  releaseTag: generated.releaseTag,
  publishedAt: generated.publishedAt,
}
