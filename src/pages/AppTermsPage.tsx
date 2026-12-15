import { TermsDocument } from '../components/TermsDocument'
import { appRelease } from '../lib/app-release'
import { appTermsCopy } from '../lib/app-terms-content'

export const APP_TERMS_PATH = '/app/terms'

export function AppTermsPage() {
  return (
    <TermsDocument
      copy={appTermsCopy}
      termsPath={APP_TERMS_PATH}
      privacyPath="/app/privacy"
      homePath="/app"
      appName={appRelease.name}
      packageName={appRelease.packageName}
      version={appRelease.version}
      versionCode={appRelease.versionCode}
      minAndroid={appRelease.minAndroid}
      minSdk={appRelease.minSdk}
      contactEmail="contact@techvisiondz.com"
    />
  )
}
