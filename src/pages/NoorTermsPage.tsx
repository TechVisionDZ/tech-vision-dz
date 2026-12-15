import { TermsDocument } from '../components/TermsDocument'
import { noorRelease } from '../lib/noor-release'
import { noorTermsCopy } from '../lib/noor-terms-content'
import { NOOR_HOME_PATH, NOOR_PRIVACY_PATH, NOOR_TERMS_PATH } from '../lib/noor-routes'

export function NoorTermsPage() {
  return (
    <TermsDocument
      copy={noorTermsCopy}
      termsPath={NOOR_TERMS_PATH}
      privacyPath={NOOR_PRIVACY_PATH}
      homePath={NOOR_HOME_PATH}
      appName={noorRelease.name}
      packageName={noorRelease.packageName}
      version={noorRelease.version}
      versionCode={noorRelease.versionCode}
      minAndroid={noorRelease.minAndroid}
      minSdk={noorRelease.minSdk}
      contactEmail="noor@techvisiondz.com"
      ogImage="/images/noor-app-icon-512.png"
      className="noor-policy-page"
    />
  )
}
