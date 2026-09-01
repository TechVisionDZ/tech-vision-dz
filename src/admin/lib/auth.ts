// Re-export the shared session/auth context so existing admin feature imports
// continue to work. The provider and hook live in src/lib (shared), decoupling
// public components from admin internals.
export { AuthContext, useAuth } from '../../lib/auth-context'
export type { AuthState } from '../../lib/auth-context'
export { AuthProvider } from '../../lib/AuthProvider'