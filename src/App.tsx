import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { PublicLayout } from './layouts/PublicLayout'
import { AuthProvider } from './admin/lib/AuthProvider'
import { RequireAdmin } from './admin/components/RequireAdmin'
import { AdminLayout } from './admin/components/AdminLayout'
import { AdminLoginPage } from './admin/pages/AdminLoginPage'
import { AdminDashboardPage } from './admin/pages/AdminDashboardPage'
import { AdminArticlesPage } from './admin/pages/AdminArticlesPage'
import { AdminArticleEditorPage } from './admin/pages/AdminArticleEditorPage'
import { AdminCategoriesPage } from './admin/pages/AdminCategoriesPage'
import { AdminAuthorsPage } from './admin/pages/AdminAuthorsPage'
import { AdminTagsPage } from './admin/pages/AdminTagsPage'
import { AdminMediaPage } from './admin/pages/AdminMediaPage'
import { AdminCommentsPage } from './admin/pages/AdminCommentsPage'
import { AdminAuditLogPage } from './admin/pages/AdminAuditLogPage'
import { AdminUsersPage } from './admin/pages/AdminUsersPage'
import { AdminComingSoonPage } from './admin/pages/AdminComingSoonPage'
import { HomePage } from './pages/HomePage'
import { NewsPage } from './pages/NewsPage'
import { ArticlePage } from './pages/ArticlePage'
import { CategoryPage } from './pages/CategoryPage'
import { AuthorPage } from './pages/AuthorPage'
import { TagPage } from './pages/TagPage'
import { AboutPage } from './pages/AboutPage'
import { ContactPage } from './pages/ContactPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { TermsPage } from './pages/TermsPage'
import { SearchPage } from './pages/SearchPage'
import { NotFoundPage } from './pages/NotFoundPage'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/article/:slug" element={<ArticlePage />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/author/:slug" element={<AuthorPage />} />
            <Route path="/tag/:slug" element={<TagPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/404" element={<NotFoundPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<RequireAdmin />}>
            <Route element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="articles" element={<AdminArticlesPage />} />
              <Route path="articles/new" element={<AdminArticleEditorPage />} />
              <Route path="articles/:id" element={<AdminArticleEditorPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="authors" element={<AdminAuthorsPage />} />
              <Route path="tags" element={<AdminTagsPage />} />
              <Route path="media" element={<AdminMediaPage />} />
              <Route path="comments" element={<AdminCommentsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="audit-log" element={<AdminAuditLogPage />} />
              <Route path="settings" element={<AdminComingSoonPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
