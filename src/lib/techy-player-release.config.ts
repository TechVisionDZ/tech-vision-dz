export interface TechyPlayerReleaseConfig {
  name: string
  packageName: string
  minAndroid: string
  minSdk: number
  repoOwner: string
  repo: string
  apkAssetName: string
}

export const techyPlayerReleaseConfig: TechyPlayerReleaseConfig = {
  name: 'Techy Player',
  packageName: 'com.techvisiondz.techyplayer',
  minAndroid: 'Android 16',
  minSdk: 36,
  repoOwner: 'TechVisionDZ',
  repo: 'techy-player',
  apkAssetName: 'TechyPlayer-v1.0.0-release.apk',
}
