export interface AppReleaseConfig {
  name: string
  packageName: string
  minAndroid: string
  minSdk: number
  signingCertificateSha256: string
  repoOwner: string
  repo: string
  manifestUrl: string
  apkAssetName: string
}

export const appReleaseConfig: AppReleaseConfig = {
  name: 'TECH VISION DZ',
  packageName: 'com.techvisiondz.app',
  minAndroid: 'Android 8.0',
  minSdk: 26,
  signingCertificateSha256:
    '1FBF843195367E3895D1BB614481F7A3D7F0DB1DA8FFE69EBA3CE4716BE20D33',
  repoOwner: 'TechVisionDZ',
  repo: 'tech-vision-dz-android',
  manifestUrl:
    'https://github.com/TechVisionDZ/tech-vision-dz-android/releases/latest/download/update-manifest.json',
  apkAssetName: 'app-release.apk',
}