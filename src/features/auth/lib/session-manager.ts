import { AUTH_CONFIG } from '@/features/auth/config/auth-constants';

export interface SessionData {
  userId: string;
  displayName: string;
  isDemo: boolean;
}

/**
 * Reads session data from localStorage, validates its structure,
 * and returns null for invalid or missing data.
 * Clears corrupted entries gracefully.
 */
export function getSession(): SessionData | null {
  try {
    const raw = localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY);
    if (raw === null) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);

    if (!isValidSessionData(parsed)) {
      // Invalid structure — clear corrupted entry
      localStorage.removeItem(AUTH_CONFIG.SESSION_STORAGE_KEY);
      return null;
    }

    return parsed;
  } catch {
    // Corrupted JSON — clear and return null
    localStorage.removeItem(AUTH_CONFIG.SESSION_STORAGE_KEY);
    return null;
  }
}

/**
 * Writes session data (userId, displayName, isDemo) to localStorage.
 */
export function setSession(data: SessionData): void {
  const session: SessionData = {
    userId: data.userId,
    displayName: data.displayName,
    isDemo: data.isDemo,
  };
  localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));
}

/**
 * Removes the session entry from localStorage.
 */
export function clearSession(): void {
  localStorage.removeItem(AUTH_CONFIG.SESSION_STORAGE_KEY);
}

/**
 * Validates that a parsed value conforms to the SessionData interface.
 * - userId must be a non-empty string (max 36 chars)
 * - displayName must be a non-empty string (max 255 chars)
 * - isDemo must be a boolean
 */
function isValidSessionData(value: unknown): value is SessionData {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const obj = value as Record<string, unknown>;

  if (
    typeof obj.userId !== 'string' ||
    obj.userId.length === 0 ||
    obj.userId.length > 36
  ) {
    return false;
  }

  if (
    typeof obj.displayName !== 'string' ||
    obj.displayName.length === 0 ||
    obj.displayName.length > 255
  ) {
    return false;
  }

  if (typeof obj.isDemo !== 'boolean') {
    return false;
  }

  return true;
}
