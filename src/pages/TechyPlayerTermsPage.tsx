import { TermsDocument } from '../components/TermsDocument'
import { techyPlayerRelease } from '../lib/techy-player-release'
import { techyPlayerTermsCopy } from '../lib/techy-player-terms-content'
import { TECHY_PLAYER_HOME_PATH, TECHY_PLAYER_PRIVACY_PATH, TECHY_PLAYER_TERMS_PATH } from '../lib/techy-player-routes'

export function TechyPlayerTermsPage() {
  return (
    <TermsDocument
      copy={techyPlayerTermsCopy}
      termsPath={TECHY_PLAYER_TERMS_PATH}
      privacyPath={TECHY_PLAYER_PRIVACY_PATH}
      homePath={TECHY_PLAYER_HOME_PATH}
      appName={techyPlayerRelease.name}
      packageName={techyPlayerRelease.packageName}
      version={techyPlayerRelease.version}
      versionCode={techyPlayerRelease.versionCode}
      minAndroid={techyPlayerRelease.minAndroid}
      minSdk={techyPlayerRelease.minSdk}
      contactEmail="privacy@techvisiondz.com"
      ogImage="/images/techy-player-app-icon.jpeg"
      className="notey-policy-page"
    />
  )
}
