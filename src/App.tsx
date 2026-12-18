import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom'
import { PublicLayout } from './layouts/PublicLayout'
import { AuthProvider } from './lib/AuthProvider'
import { SavedArticlesProvider } from './lib/SavedArticlesProvider'
import { RequireAdmin } from './admin/components/RequireAdmin'
import { ErrorBoundary } from './components/ErrorBoundary'
import { RouterA11y } from './components/RouterA11y'
import { isSupabaseConfigured, SUPABASE_CONFIG_ERROR } from './lib/supabase/client'

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })))
const NewsPage = lazy(() => import('./pages/NewsPage').then((m) => ({ default: m.NewsPage })))
const ArticlePage = lazy(() => import('./pages/ArticlePage').then((m) => ({ default: m.ArticlePage })))
const CategoryPage = lazy(() =>
  import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage })),
)
const AuthorPage = lazy(() => import('./pages/AuthorPage').then((m) => ({ default: m.AuthorPage })))
const TagPage = lazy(() => import('./pages/TagPage').then((m) => ({ default: m.TagPage })))
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })))
const AppPage = lazy(() => import('./pages/AppPage').then((m) => ({ default: m.AppPage })))
const AppPrivacyPage = lazy(() =>
  import('./pages/AppPrivacyPage').then((m) => ({ default: m.AppPrivacyPage })),
)
const AppTermsPage = lazy(() =>
  import('./pages/AppTermsPage').then((m) => ({ default: m.AppTermsPage })),
)
const NoorPage = lazy(() => import('./pages/NoorPage').then((m) => ({ default: m.NoorPage })))
const NoorPrivacyPage = lazy(() =>
  import('./pages/NoorPrivacyPage').then((m) => ({ default: m.NoorPrivacyPage })),
)
const NoorTermsPage = lazy(() =>
  import('./pages/NoorTermsPage').then((m) => ({ default: m.NoorTermsPage })),
)
const NoteyPage = lazy(() => import('./pages/NoteyPage').then((m) => ({ default: m.NoteyPage })))
const NoteyPrivacyPage = lazy(() =>
  import('./pages/NoteyPrivacyPage').then((m) => ({ default: m.NoteyPrivacyPage })),
)
const NoteyTermsPage = lazy(() =>
  import('./pages/NoteyTermsPage').then((m) => ({ default: m.NoteyTermsPage })),
)
const TechyPlayerPage = lazy(() =>
  import('./pages/TechyPlayerPage').then((m) => ({ default: m.TechyPlayerPage })),
)
const TechyPlayerPrivacyPage = lazy(() =>
  import('./pages/TechyPlayerPrivacyPage').then((m) => ({ default: m.TechyPlayerPrivacyPage })),
)
const TechyPlayerTermsPage = lazy(() =>
  import('./pages/TechyPlayerTermsPage').then((m) => ({ default: m.TechyPlayerTermsPage })),
)
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })),
)
const SourcesPage = lazy(() =>
  import('./pages/SourcesPage').then((m) => ({ default: m.SourcesPage })),
)
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })),
)
const TermsPage = lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })))
const CopyrightPolicyPage = lazy(() =>
  import('./pages/CopyrightPolicyPage').then((m) => ({
    default: m.CopyrightPolicyPage,
  })),
)
const SearchPage = lazy(() => import('./pages/SearchPage').then((m) => ({ default: m.SearchPage })))
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)
const AffiliateRedirectPage = lazy(() =>
  import('./pages/AffiliateRedirectPage').then((m) => ({ default: m.AffiliateRedirectPage })),
)
const DownloadRedirectPage = lazy(() =>
  import('./pages/DownloadRedirectPage').then((m) => ({ default: m.DownloadRedirectPage })),
)
const AppReleaseRedirectPage = lazy(() =>
  import('./pages/AppReleaseRedirectPage').then((m) => ({ default: m.AppReleaseRedirectPage })),
)

const NewsletterUnsubscribePage = lazy(() =>
  import('./pages/NewsletterUnsubscribePage').then((m) => ({ default: m.NewsletterUnsubscribePage })),
)

const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)
const ForgotPage = lazy(() =>
  import('./pages/auth/ForgotPage').then((m) => ({ default: m.ForgotPage })),
)
const RecoverPage = lazy(() =>
  import('./pages/auth/RecoverPage').then((m) => ({ default: m.RecoverPage })),
)
const MfaChallengePage = lazy(() =>
  import('./pages/auth/MfaChallengePage').then((m) => ({ default: m.MfaChallengePage })),
)
const AccountLayout = lazy(() =>
  import('./pages/account/AccountLayout').then((m) => ({ default: m.AccountLayout })),
)
const AccountOverviewPage = lazy(() =>
  import('./pages/account/AccountOverviewPage').then((m) => ({ default: m.AccountOverviewPage })),
)
const AccountSavedPage = lazy(() =>
  import('./pages/account/AccountSavedPage').then((m) => ({ default: m.AccountSavedPage })),
)
const AccountSecurityPage = lazy(() =>
  import('./pages/account/AccountSecurityPage').then((m) => ({ default: m.AccountSecurityPage })),
)

const AdminLoginPage = lazy(() =>
  import('./admin/pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
)
const AdminDashboardPage = lazy(() =>
  import('./admin/pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
)
const AdminArticlesPage = lazy(() =>
  import('./admin/pages/AdminArticlesPage').then((m) => ({ default: m.AdminArticlesPage })),
)
const AdminArticleEditorPage = lazy(() =>
  import('./admin/pages/AdminArticleEditorPage').then((m) => ({ default: m.AdminArticleEditorPage })),
)
const AdminCategoriesPage = lazy(() =>
  import('./admin/pages/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage })),
)
const AdminPollsPage = lazy(() =>
  import('./admin/pages/AdminPollsPage').then((m) => ({ default: m.AdminPollsPage })),
)
const AdminAuthorsPage = lazy(() =>
  import('./admin/pages/AdminAuthorsPage').then((m) => ({ default: m.AdminAuthorsPage })),
)
const AdminTagsPage = lazy(() =>
  import('./admin/pages/AdminTagsPage').then((m) => ({ default: m.AdminTagsPage })),
)
const AdminMediaPage = lazy(() =>
  import('./admin/pages/AdminMediaPage').then((m) => ({ default: m.AdminMediaPage })),
)

const AdminMessagesPage = lazy(() =>
  import('./admin/pages/AdminMessagesPage').then((m) => ({ default: m.AdminMessagesPage })),
)
const AdminAuditLogPage = lazy(() =>
  import('./admin/pages/AdminAuditLogPage').then((m) => ({ default: m.AdminAuditLogPage })),
)
const AdminUsersPage = lazy(() =>
  import('./admin/pages/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
)
const AdminShell = lazy(() =>
  import('./admin/AdminShell').then((m) => ({ default: m.AdminShell })),
)
const AdminSettingsPage = lazy(() =>
  import('./admin/pages/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })),
)
const AdminNewsletterPage = lazy(() =>
  import('./admin/pages/AdminNewsletterPage').then((m) => ({ default: m.AdminNewsletterPage })),
)
const AdminNewsletterCampaignsPage = lazy(() =>
  import('./admin/pages/AdminNewsletterCampaignsPage').then((m) => ({ default: m.AdminNewsletterCampaignsPage })),
)
const AdminNewsletterCampaignEditorPage = lazy(() =>
  import('./admin/pages/AdminNewsletterCampaignEditorPage').then((m) => ({ default: m.AdminNewsletterCampaignEditorPage })),
)
const AdminNewsletterCampaignDetailsPage = lazy(() =>
  import('./admin/pages/AdminNewsletterCampaignDetailsPage').then((m) => ({ default: m.AdminNewsletterCampaignDetailsPage })),
)
const AdminAffiliateProgramsPage = lazy(() =>
  import('./admin/pages/AdminAffiliateProgramsPage').then((m) => ({ default: m.AdminAffiliateProgramsPage })),
)
const AdminAffiliateLinksPage = lazy(() =>
  import('./admin/pages/AdminAffiliateLinksPage').then((m) => ({ default: m.AdminAffiliateLinksPage })),
)
const AdminAffiliateClicksPage = lazy(() =>
  import('./admin/pages/AdminAffiliateClicksPage').then((m) => ({ default: m.AdminAffiliateClicksPage })),
)
const AdminDownloadLinksPage = lazy(() =>
  import('./admin/pages/AdminDownloadLinksPage').then((m) => ({ default: m.AdminDownloadLinksPage })),
)
const AdminDownloadClicksPage = lazy(() =>
  import('./admin/pages/AdminDownloadClicksPage').then((m) => ({ default: m.AdminDownloadClicksPage })),
)
const AdminAnalyticsPage = lazy(() =>
  import('./admin/pages/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage })),
)
const AdminDownloadAnalyticsPage = lazy(() =>
  import('./admin/pages/AdminDownloadAnalyticsPage').then((m) => ({ default: m.AdminDownloadAnalyticsPage })),
)
const AdminCommentsPage = lazy(() =>
  import('./admin/pages/AdminCommentsPage').then((m) => ({ default: m.AdminCommentsPage })),
)
const AdminCommentReportsPage = lazy(() =>
  import('./admin/pages/AdminCommentReportsPage').then((m) => ({ default: m.AdminCommentReportsPage })),
)
const AdminAppCountersPage = lazy(() =>
  import('./admin/pages/AdminAppCountersPage').then((m) => ({ default: m.AdminAppCountersPage })),
)


function PageFallback() {
  return <div className="route-fallback">...</div>
}

function App() {
  if (!isSupabaseConfigured) {
    return (
      <div className="page-section">
        <div className="container">
          <div className="card" style={{ padding: '2rem', maxWidth: '48rem', margin: '4rem auto' }}>
            <h1>فشل إعداد الاتصال</h1>
            <p>{SUPABASE_CONFIG_ERROR}</p>
            <p>أضف المتغيرات التالية في ملف .env.local أو .env:</p>
            <ul>
              <li>VITE_SUPABASE_URL</li>
              <li>VITE_SUPABASE_PUBLISHABLE_KEY</li>
            </ul>
          </div>
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <RouterA11y />
      <AuthProvider>
        <SavedArticlesProvider>
        <ErrorBoundary>
          <Suspense fallback={<PageFallback />}>
            <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/news" element={<NewsPage />} />
              <Route path="/article/:slug" element={<ArticlePage />} />
              <Route path="/:lang/article/:slug" element={<ArticlePage />} />
              <Route path="/category/:slug" element={<CategoryPage />} />
              <Route path="/author/:slug" element={<AuthorPage />} />
              <Route path="/tag/:slug" element={<TagPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/app" element={<AppPage />} />
              <Route path="/app/privacy" element={<AppPrivacyPage />} />
              <Route path="/app/terms" element={<AppTermsPage />} />
              <Route path="/prayer-times" element={<Navigate to="/" replace />} />
              <Route path="/Noor" element={<NoorPage />} />
              <Route path="/Noor/Privacy" element={<NoorPrivacyPage />} />
              <Route path="/Noor/Terms" element={<NoorTermsPage />} />
              <Route path="/Notey" element={<NoteyPage />} />
              <Route path="/Notey/Privacy" element={<NoteyPrivacyPage />} />
              <Route path="/Notey/Terms" element={<NoteyTermsPage />} />
              <Route path="/TechyPlayer" element={<TechyPlayerPage />} />
              <Route path="/TechyPlayer/Privacy" element={<TechyPlayerPrivacyPage />} />
              <Route path="/TechyPlayer/Terms" element={<TechyPlayerTermsPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/sources" element={<SourcesPage />} />
              <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/copyright-policy" element={<CopyrightPolicyPage />} />
              <Route path="/search" element={<SearchPage />} />

              <Route path="/go/d/:slug" element={<DownloadRedirectPage />} />
              <Route path="/go/release/:appKey" element={<AppReleaseRedirectPage />} />
              <Route path="/go/:slug" element={<AffiliateRedirectPage />} />
              <Route path="/404" element={<NotFoundPage />} />
              <Route path="/newsletter/unsubscribe" element={<NewsletterUnsubscribePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            <Route path="/auth/login" element={<LoginPage />} />
            <Route path="/auth/register" element={<RegisterPage />} />
            <Route path="/auth/forgot" element={<ForgotPage />} />
            <Route path="/auth/mfa" element={<MfaChallengePage />} />
            <Route path="/account/recover" element={<RecoverPage />} />
            <Route path="/account" element={<AccountLayout />}>
              <Route index element={<AccountOverviewPage />} />
              <Route path="saved" element={<AccountSavedPage />} />
              <Route path="security" element={<AccountSecurityPage />} />
            </Route>

            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<RequireAdmin />}>
              <Route element={<AdminShell />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="articles" element={<AdminArticlesPage />} />
                <Route path="articles/new" element={<AdminArticleEditorPage />} />
                <Route path="articles/:id" element={<AdminArticleEditorPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="polls" element={<AdminPollsPage />} />
                <Route path="authors" element={<AdminAuthorsPage />} />
                <Route path="tags" element={<AdminTagsPage />} />
                <Route path="media" element={<AdminMediaPage />} />

                <Route path="messages" element={<AdminMessagesPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="audit-log" element={<AdminAuditLogPage />} />
                <Route path="analytics" element={<AdminAnalyticsPage />} />
                <Route path="download-analytics" element={<AdminDownloadAnalyticsPage />} />
                <Route path="comments" element={<AdminCommentsPage />} />
                <Route path="comment-reports" element={<AdminCommentReportsPage />} />
                <Route path="app-counters" element={<AdminAppCountersPage />} />

                <Route path="newsletter" element={<AdminNewsletterPage />} />
                <Route path="newsletter/campaigns" element={<AdminNewsletterCampaignsPage />} />
                <Route path="newsletter/campaigns/new" element={<AdminNewsletterCampaignEditorPage />} />
                <Route path="newsletter/campaigns/:id" element={<AdminNewsletterCampaignDetailsPage />} />
                <Route path="newsletter/campaigns/:id/edit" element={<AdminNewsletterCampaignEditorPage />} />
                <Route path="affiliate/programs" element={<AdminAffiliateProgramsPage />} />
                <Route path="affiliate/links" element={<AdminAffiliateLinksPage />} />
                <Route path="affiliate/clicks" element={<AdminAffiliateClicksPage />} />
                <Route path="downloads" element={<AdminDownloadLinksPage />} />
                <Route path="downloads/clicks" element={<AdminDownloadClicksPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>
            </Route>
            </Routes>
          </Suspense>
        </ErrorBoundary>
        </SavedArticlesProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
