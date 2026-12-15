import { TermsDocument } from '../components/TermsDocument'
import { noteyRelease } from '../lib/notey-release'
import { noteyTermsCopy } from '../lib/notey-terms-content'
import { NOTEY_HOME_PATH, NOTEY_PRIVACY_PATH, NOTEY_TERMS_PATH } from '../lib/notey-routes'

export function NoteyTermsPage() {
  return (
    <TermsDocument
      copy={noteyTermsCopy}
      termsPath={NOTEY_TERMS_PATH}
      privacyPath={NOTEY_PRIVACY_PATH}
      homePath={NOTEY_HOME_PATH}
      appName={noteyRelease.name}
      packageName={noteyRelease.packageName}
      version={noteyRelease.version}
      versionCode={noteyRelease.versionCode}
      minAndroid={noteyRelease.minAndroid}
      minSdk={noteyRelease.minSdk}
      contactEmail="privacy@techvisiondz.com"
      ogImage="/images/notey-app-icon-512.png"
      className="notey-policy-page"
    />
  )
}
