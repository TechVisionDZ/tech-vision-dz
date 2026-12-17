import { appRelease } from './app-release'
import { noorRelease } from './noor-release'
import { noteyRelease } from './notey-release'

export interface FooterApp {
  id: string
  name: string
  icon: string
  downloadUrl: string
}

// Only public release URLs are allowed here. The session-gated /go/release/:app
// redirect must never be used from the footer: APK downloads stay public.
export const FOOTER_APPS: FooterApp[] = [
  {
    id: 'noor',
    name: 'NOOR',
    icon: '/images/noor-app-icon-512.png',
    downloadUrl: noorRelease.downloadUrl,
  },
  {
    id: 'tech-vision-dz',
    name: 'TECH VISION DZ',
    icon: '/images/app-icon-tech-vision-dz.jpeg',
    downloadUrl: appRelease.apkDownloadUrl,
  },
  {
    id: 'notey',
    name: 'Notey',
    icon: '/images/notey-app-icon-512.png',
    downloadUrl: noteyRelease.downloadUrl,
  },
]
