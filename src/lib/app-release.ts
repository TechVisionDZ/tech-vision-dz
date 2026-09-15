// Public metadata for the official TECH VISION DZ Android app (release v1.0.1).
// Single source of truth for the /app landing page and the SoftwareApplication
// structured data. Only public release information lives here — never secrets.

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
  releaseUrl: string
}

export const appRelease: AppRelease = {
  name: 'TECH VISION DZ',
  version: '1.0.0',
  versionCode: 2,
  packageName: 'com.techvisiondz.app',
  minAndroid: 'Android 8.0',
  minSdk: 26,
  apkSizeBytes: 3215139,
  apkSizeLabel: '~3.07 م.ب',
  sha256: 'EE1C4A6120FEB2C230CD19E9CD98327F9E9793BBD07C1887F0C86565B849A4AC',
  signingCertificateSha256:
    '1FBF843195367E3895D1BB614481F7A3D7F0DB1DA8FFE69EBA3CE4716BE20D33',
  downloadUrl:
    'https://github.com/nnou64396/tech-vision-dz-android/releases/latest/download/app-release.apk',
  releaseUrl:
    'https://github.com/nnou64396/tech-vision-dz-android/releases/tag/v1.0.1',
}