import './admin.css'
import { AdminLayout } from './components/AdminLayout'

// Lazy layout element for the admin area, mounted *inside* RequireAdmin.
//
// admin.css used to be imported from main.tsx, so every public visitor
// downloaded the sidebar, topbar and data-table styles with the first page.
// Importing it from this lazy chunk keeps the stylesheet out of the public
// bundle and loads it only once an authenticated admin reaches the CMS.
// AdminLoginPage imports the same file for its own signed-out screen.
export function AdminShell() {
  return <AdminLayout />
}
