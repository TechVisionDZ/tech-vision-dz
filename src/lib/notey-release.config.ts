// Notey is a separate Android application published from its own repository.
// Keep this configuration isolated from the TECH VISION DZ and NOOR release
// configs: different repo, package and release asset naming.
export interface NoteyReleaseConfig {
  name: string
  packageName: string
  minAndroid: string
  minSdk: number
  repoOwner: string
  repo: string
  apkAssetName: string
}

export const noteyReleaseConfig: NoteyReleaseConfig = {
  name: 'Notey',
  packageName: 'com.techvisiondz.notey',
  minAndroid: 'Android 16',
  minSdk: 36,
  repoOwner: 'TechVisionDZ',
  repo: 'notey',
  apkAssetName: 'Notey-v2.0.0-release.apk',
}
