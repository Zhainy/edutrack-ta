import { create } from 'zustand';
import { hashPassword, verifyPassword } from '@/features/auth/lib/password-hasher';
import {
  getSession,
  setSession,
  clearSession,
} from '@/features/auth/lib/session-manager';
import { createUser, findUserByEmail } from '@/features/auth/api/auth-api';
import { AUTH_ERRORS } from '@/features/auth/config/auth-errors';
import { seedDemoDatabase, deleteDemoDatabase } from '@/features/auth/lib/demo-seed';
import { switchToDemo, switchToProduction } from '@/shared/lib/database';

interface AuthState {
  isAuthenticated: boolean;
  userId: string | null;
  displayName: string | null;
  isDemo: boolean;
  isLoading: boolean;
  error: string | null;
}

interface AuthActions {
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  startDemo: () => Promise<void>;
  restoreSession: () => void;
  clearError: () => void;
}

export type AuthStore = AuthState & AuthActions;

export const useAuthStore = create<AuthStore>((set) => ({
  isAuthenticated: false,
  userId: null,
  displayName: null,
  isDemo: false,
  isLoading: false,
  error: null,

  register: async (name: string, email: string, password: string) => {
    const state = useAuthStore.getState();
    const wasDemo = state.isDemo;

    set({ isLoading: true, error: null });
    try {
      // If registering from demo mode, switch back to production first
      if (wasDemo) {
        switchToProduction();
        await deleteDemoDatabase();
      }

      const { hash, salt } = await hashPassword(password);
      const user = await createUser({
        name,
        email,
        passwordHash: hash,
        salt,
      });

      setSession({ userId: user.id, displayName: user.name, isDemo: false });
      set({
        isAuthenticated: true,
        userId: user.id,
        displayName: user.name,
        isDemo: false,
        isLoading: false,
        error: null,
      });
    } catch (err) {
      const message =
        err instanceof Error && err.message === 'EMAIL_ALREADY_EXISTS'
          ? AUTH_ERRORS.EMAIL_ALREADY_EXISTS
          : AUTH_ERRORS.REGISTRATION_FAILED;
      set({ isLoading: false, error: message });
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const user = await findUserByEmail(email);
      if (!user) {
        set({ isLoading: false, error: AUTH_ERRORS.INVALID_CREDENTIALS });
        return;
      }

      const isValid = await verifyPassword(password, user.salt, user.passwordHash);
      if (!isValid) {
        set({ isLoading: false, error: AUTH_ERRORS.INVALID_CREDENTIALS });
        return;
      }

      setSession({ userId: user.id, displayName: user.name, isDemo: false });
      set({
        isAuthenticated: true,
        userId: user.id,
        displayName: user.name,
        isDemo: false,
        isLoading: false,
        error: null,
      });
    } catch {
      set({ isLoading: false, error: AUTH_ERRORS.INVALID_CREDENTIALS });
    }
  },

  logout: async () => {
    const state = useAuthStore.getState();
    const wasDemo = state.isDemo;

    clearSession();

    if (wasDemo) {
      switchToProduction();
      await deleteDemoDatabase();
    }

    set({
      isAuthenticated: false,
      userId: null,
      displayName: null,
      isDemo: false,
      isLoading: false,
      error: null,
    });
  },

  startDemo: async () => {
    set({ isLoading: true, error: null });
    try {
      // Switch the global db reference to the demo database
      switchToDemo();
      // Seed demo data into the demo database
      await seedDemoDatabase();

      setSession({ userId: 'demo-user', displayName: 'Usuario Demo', isDemo: true });
      set({
        isAuthenticated: true,
        userId: 'demo-user',
        displayName: 'Usuario Demo',
        isDemo: true,
        isLoading: false,
        error: null,
      });
    } catch {
      // If seeding fails, switch back to production
      switchToProduction();
      set({ isLoading: false, error: AUTH_ERRORS.DEMO_INIT_FAILED });
    }
  },

  restoreSession: () => {
    const session = getSession();
    if (session) {
      // If restoring a demo session, switch to the demo database
      if (session.isDemo) {
        switchToDemo();
      }

      set({
        isAuthenticated: true,
        userId: session.userId,
        displayName: session.displayName,
        isDemo: session.isDemo,
      });
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
