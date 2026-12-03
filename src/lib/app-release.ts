import { appReleaseConfig } from './app-release.config'
import generated from './app-release.generated.json'

export interface AppRelease {
  name: string
  version: string
  versionCode: number
  packageName: string
  minAndroid: string
  minSdk: number
  apkSizeBytes: number
  apkSizeLabel: string
  sha256: string
  signingCertificateSha256: string
  downloadUrl: string
  apkDownloadUrl: string
  releaseUrl: string
  releaseTag: string
}

export const appRelease: AppRelease = {
  name: appReleaseConfig.name,
  version: generated.version,
  versionCode: generated.versionCode,
  packageName: appReleaseConfig.packageName,
  minAndroid: appReleaseConfig.minAndroid,
  minSdk: appReleaseConfig.minSdk,
  apkSizeBytes: generated.apkSizeBytes,
  apkSizeLabel: generated.apkSizeLabel,
  sha256: generated.sha256,
  signingCertificateSha256: appReleaseConfig.signingCertificateSha256,
  downloadUrl: generated.downloadUrl,
  apkDownloadUrl: `https://github.com/${appReleaseConfig.repoOwner}/${appReleaseConfig.repo}/releases/download/${generated.releaseTag}/${appReleaseConfig.apkAssetName}`,
  releaseUrl: generated.releaseUrl,
  releaseTag: generated.releaseTag,
}