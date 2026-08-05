import { describe, it, expect, beforeEach } from 'vitest';
import { getSession, setSession, clearSession } from './session-manager';
import { AUTH_CONFIG } from '@/features/auth/config/auth-constants';

describe('session-manager', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('getSession', () => {
    it('returns null when no session exists in localStorage', () => {
      expect(getSession()).toBeNull();
    });

    it('returns valid session data when localStorage contains valid session', () => {
      const session = { userId: 'abc-123', displayName: 'Test User', isDemo: false };
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));

      expect(getSession()).toEqual(session);
    });

    it('returns null and clears entry for corrupted JSON', () => {
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, '{invalid json}');

      expect(getSession()).toBeNull();
      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('returns null and clears entry when userId is empty', () => {
      const session = { userId: '', displayName: 'Test', isDemo: false };
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));

      expect(getSession()).toBeNull();
      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('returns null and clears entry when displayName is empty', () => {
      const session = { userId: 'abc', displayName: '', isDemo: false };
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));

      expect(getSession()).toBeNull();
      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('returns null and clears entry when userId is missing', () => {
      const session = { displayName: 'Test', isDemo: false };
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));

      expect(getSession()).toBeNull();
      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('returns null and clears entry when displayName is missing', () => {
      const session = { userId: 'abc', isDemo: false };
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));

      expect(getSession()).toBeNull();
      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('returns null and clears entry when isDemo is missing', () => {
      const session = { userId: 'abc', displayName: 'Test' };
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));

      expect(getSession()).toBeNull();
      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('returns null and clears entry when userId exceeds 36 chars', () => {
      const session = { userId: 'a'.repeat(37), displayName: 'Test', isDemo: false };
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));

      expect(getSession()).toBeNull();
      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('returns null and clears entry when displayName exceeds 255 chars', () => {
      const session = { userId: 'abc', displayName: 'a'.repeat(256), isDemo: false };
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));

      expect(getSession()).toBeNull();
      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('returns null and clears entry when value is not an object', () => {
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, '"just a string"');

      expect(getSession()).toBeNull();
      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('returns null and clears entry when value is null JSON', () => {
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, 'null');

      expect(getSession()).toBeNull();
      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('accepts userId at exactly 36 chars', () => {
      const session = { userId: 'a'.repeat(36), displayName: 'Test', isDemo: true };
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));

      expect(getSession()).toEqual(session);
    });

    it('accepts displayName at exactly 255 chars', () => {
      const session = { userId: 'abc', displayName: 'a'.repeat(255), isDemo: false };
      localStorage.setItem(AUTH_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(session));

      expect(getSession()).toEqual(session);
    });
  });

  describe('setSession', () => {
    it('writes session data to localStorage', () => {
      const session = { userId: 'user-1', displayName: 'Maria Garcia', isDemo: false };
      setSession(session);

      const stored = JSON.parse(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)!);
      expect(stored).toEqual(session);
    });

    it('only stores userId, displayName, and isDemo', () => {
      const session = { userId: 'user-1', displayName: 'Test', isDemo: true };
      setSession(session);

      const stored = JSON.parse(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)!);
      expect(Object.keys(stored).sort()).toEqual(['displayName', 'isDemo', 'userId']);
    });

    it('overwrites existing session data', () => {
      setSession({ userId: 'old', displayName: 'Old User', isDemo: false });
      setSession({ userId: 'new', displayName: 'New User', isDemo: true });

      const stored = JSON.parse(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)!);
      expect(stored.userId).toBe('new');
      expect(stored.displayName).toBe('New User');
      expect(stored.isDemo).toBe(true);
    });
  });

  describe('clearSession', () => {
    it('removes session entry from localStorage', () => {
      setSession({ userId: 'user-1', displayName: 'Test', isDemo: false });
      clearSession();

      expect(localStorage.getItem(AUTH_CONFIG.SESSION_STORAGE_KEY)).toBeNull();
    });

    it('does not throw if no session exists', () => {
      expect(() => clearSession()).not.toThrow();
    });
  });

  describe('round-trip', () => {
    it('setSession then getSession returns equivalent data', () => {
      const session = { userId: 'uuid-123-456', displayName: 'Ana López', isDemo: false };
      setSession(session);

      expect(getSession()).toEqual(session);
    });

    it('clearSession then getSession returns null', () => {
      setSession({ userId: 'x', displayName: 'Y', isDemo: true });
      clearSession();

      expect(getSession()).toBeNull();
    });
  });
});
