// NOOR is a separate Android application published from its own repository.
// Keep this configuration completely isolated from the TECH VISION DZ app
// release config: different repo, manifest, package, signing identity and
// generated metadata file.
export interface NoorReleaseConfig {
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

export const noorReleaseConfig: NoorReleaseConfig = {
  name: 'NOOR',
  packageName: 'dz.techvision.noor',
  minAndroid: 'Android 8.0',
  minSdk: 26,
  // Verified from the official APK with apksigner. The app itself pins the
  // same certificate before installing an update.
  signingCertificateSha256:
    '6c4e68e4f8a1bc982a09611886f0eda25893642e24f14fa77642ea1a6b3ef83d',
  repoOwner: 'nnou64396',
  repo: 'Noor',
  manifestUrl:
    'https://github.com/nnou64396/Noor/releases/latest/download/noor-update.json',
  apkAssetName: 'app-release.apk',
}
