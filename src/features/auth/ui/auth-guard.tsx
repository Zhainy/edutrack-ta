import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/model/auth-store';

interface AuthGuardProps {
  children: React.ReactNode;
}

/**
 * Module-level variable to store the URL the user was trying to access
 * before being redirected to /login.
 */
let intendedUrl: string | null = null;

/**
 * Returns the stored intended URL and clears it after reading.
 * Used by LoginPage to redirect after successful authentication.
 */
export function getIntendedUrl(): string | null {
  const url = intendedUrl;
  intendedUrl = null;
  return url;
}

/**
 * Sets the intended URL. Exposed for testing or manual override.
 */
export function setIntendedUrl(url: string | null): void {
  intendedUrl = url;
}

/**
 * Route protection component that redirects unauthenticated users to /login.
 * Any route wrapped by AuthGuard is treated as protected by default.
 * Only /login and /demo are public (rendered outside AuthGuard).
 *
 * Behavior:
 * - If authenticated: renders children normally
 * - If unauthenticated: stores current URL (path + query params) in memory,
 *   redirects to /login via <Navigate replace />
 */
export const AuthGuard = ({ children }: AuthGuardProps) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const location = useLocation();

  if (!isAuthenticated) {
    // Store the full intended URL (pathname + search/query params)
    const fullPath = location.pathname + location.search;
    intendedUrl = fullPath;

    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};
