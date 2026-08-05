# Implementation Plan: User Authentication

## Overview

Implementación de autenticación local offline-first para EduTrack TA (Fase 1). El sistema opera sin backend usando IndexedDB (Dexie.js) con passwords hasheados vía PBKDF2 (Web Crypto API). Incluye registro, login, protección de rutas, gestión de sesión con persistencia en localStorage, y modo demo con base de datos aislada.

## Tasks

- [x] 1. Set up User entity and database schema
  - [x] 1.1 Create User entity types and Zod schema
    - Create `src/entities/user/types.ts` with `User` interface (id, name, email, passwordHash, salt, createdAt, updatedAt)
    - Create `src/entities/user/schema.ts` with `UserSchema` Zod validation (id as UUID, name max 255, email format, non-empty hash/salt, ISO datetime fields)
    - Create `src/entities/user/index.ts` with re-exports
    - _Requirements: 6.1, 6.6_

  - [x] 1.2 Add users table to Dexie database (v7)
    - Add `users` table declaration to `EduTrackDatabase` class in `src/shared/lib/database.ts`
    - Add version 7 schema: `users: 'id, &email'` (id primary key, email unique index)
    - Import `User` type and declare `users!: Table<User, string>`
    - _Requirements: 6.1, 6.2_

- [x] 2. Implement auth library layer (pure functions)
  - [x] 2.1 Create auth constants configuration
    - Create `src/features/auth/config/auth-constants.ts` with `AUTH_CONFIG` object
    - Define PBKDF2_ITERATIONS (100,000), SALT_LENGTH_BYTES (16), DERIVED_KEY_LENGTH_BYTES (32), HASH_ALGORITHM ('SHA-256'), SESSION_STORAGE_KEY ('edutrack-session'), DEMO_DB_PREFIX ('demo-')
    - _Requirements: 1.3_

  - [x] 2.2 Implement password hasher with Web Crypto API
    - Create `src/features/auth/lib/password-hasher.ts`
    - Implement `hashPassword(password: string): Promise<HashResult>` — generates random 128-bit salt, derives key via PBKDF2 with 100,000 iterations, returns base64-encoded hash and salt
    - Implement `verifyPassword(password: string, salt: string, hash: string): Promise<boolean>` — always performs full PBKDF2 derivation (timing-safe), compares derived key with stored hash
    - Use constants from `auth-constants.ts`, never hardcode values
    - _Requirements: 1.3, 2.1, 2.2_

  - [ ]* 2.3 Write property tests for password hasher
    - **Property 1: Password hashing round-trip verification**
    - **Property 2: Different passwords produce verification failure**
    - **Property 3: Unique salts per hash operation**
    - **Validates: Requirements 1.3, 2.1, 2.2**

  - [x] 2.4 Implement session manager (localStorage CRUD)
    - Create `src/features/auth/lib/session-manager.ts`
    - Implement `getSession(): SessionData | null` — reads from localStorage, validates JSON structure, returns null for invalid/missing data
    - Implement `setSession(data: SessionData): void` — writes userId, displayName, isDemo to localStorage
    - Implement `clearSession(): void` — removes session entry from localStorage
    - Handle corrupted JSON gracefully (return null, clear invalid entry)
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 3.5_

  - [ ]* 2.5 Write property tests for session manager
    - **Property 6: Session persistence round-trip**
    - **Property 7: Invalid session data is treated as absent**
    - **Validates: Requirements 5.1, 5.2, 5.4, 3.5**

  - [x] 2.6 Create validation schemas for login and registration forms
    - Create `src/features/auth/lib/validation-schemas.ts`
    - Implement `RegisterSchema` — name (trim, 2-100 chars), email (trim, lowercase, valid format, max 254), password (8-128 chars), confirmPassword (must match)
    - Implement `LoginSchema` — email (trim, lowercase, valid format), password (min 8 chars)
    - All error messages in Spanish
    - _Requirements: 1.1, 1.4, 1.6, 1.7, 2.3_

  - [ ]* 2.7 Write property tests for validation schemas
    - **Property 4: Registration validation rejects whitespace-only names**
    - **Property 5: Email normalization is idempotent**
    - **Validates: Requirements 1.7, 1.1, 6.2**

- [x] 3. Implement auth API layer (Dexie queries)
  - [x] 3.1 Create auth API with Dexie queries
    - Create `src/features/auth/api/auth-api.ts`
    - Implement `createUser(user: User): Promise<void>` — MUST perform an explicit email existence check via `findUserByEmail(email)` BEFORE attempting the IndexedDB write; if email exists, reject with duplicate email error without writing to the database
    - Implement `findUserByEmail(email: string): Promise<User | undefined>` — queries users table by email index
    - Generate user ID with `crypto.randomUUID()`, set createdAt/updatedAt to ISO 8601 datetime
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 3.2 Write property test for duplicate email rejection
    - **Property 8: Registration with duplicate email fails without side effects**
    - **Validates: Requirements 1.2, 6.4**

- [x] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement auth store (Zustand)
  - [x] 5.1 Create auth store with register, login, logout, demo, and restoreSession actions
    - Create `src/features/auth/model/auth-store.ts`
    - Define `AuthState` interface: isAuthenticated, userId, displayName, isDemo, isLoading, error
    - Implement `register(name, email, password)` — validate with RegisterSchema, hash password, create user via auth-api, set session, update state
    - Implement `login(email, password)` — validate with LoginSchema, find user by email, verify password. On success: call `clearError()` to clear any previously displayed error messages, then set session and update state. Use generic error message "Correo o contraseña incorrectos" (no email enumeration)
    - Implement `logout()` — clear session from localStorage, clear Zustand state, delete demo DB if isDemo
    - Implement `startDemo()` — create demo session, seed demo database, update state
    - Implement `restoreSession()` — read session from localStorage, restore state if valid
    - Implement `clearError()` — clears error state
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 1.8, 2.1, 2.2, 3.3, 4.1, 4.6, 5.1, 5.3_

  - [x] 5.2 Create error messages constants
    - Create `src/features/auth/config/auth-errors.ts`
    - Define `AUTH_ERRORS` object with Spanish messages: INVALID_CREDENTIALS, EMAIL_ALREADY_EXISTS, REGISTRATION_FAILED, DEMO_INIT_FAILED
    - _Requirements: 2.2, 1.2, 1.8, 4.3_

  - [x] 5.3 Create demo seed data generator
    - Create `src/features/auth/lib/demo-seed.ts`
    - Implement `seedDemoDatabase()` — creates a separate Dexie database with prefix "demo-", populates with: 1 cohort, 10 students, attendance records, progress records, dedication records, syllabus modules
    - Implement `deleteDemoDatabase()` — deletes the entire demo database
    - Use realistic sample data appropriate for a front-end bootcamp context
    - _Requirements: 4.2, 4.5, 4.6_

  - [ ]* 5.4 Write unit tests for auth store actions
    - Test register flow: valid registration creates user and sets session
    - Test login flow: correct credentials → authenticated; wrong password → generic error
    - Test logout: clears session and state
    - Test restoreSession: valid localStorage data → authenticated state
    - Use fake-indexeddb for Dexie operations
    - _Requirements: 1.1, 1.2, 2.1, 2.2, 3.3, 5.1_

- [x] 6. Implement auth UI components
  - [x] 6.1 Create LoginForm component
    - Create `src/features/auth/ui/login-form.tsx`
    - Use React Hook Form with zodResolver and LoginSchema
    - Email input (required, email format) and password input (required, min 8 chars, max 128 chars)
    - Submit button with Loader2 spinner and "Cargando..." text during submission — loading state must appear immediately on click
    - Display field-level errors in rose-500 below inputs
    - Display general auth error below form in rose-500
    - Disable inputs during submission, 30s timeout
    - Dark theme: slate-800/50 inputs, indigo focus rings, gradient submit button
    - _Requirements: 2.1, 2.2, 2.3, 7.3, 7.5, 7.6_

  - [x] 6.2 Create RegisterForm component
    - Create `src/features/auth/ui/register-form.tsx`
    - Use React Hook Form with zodResolver and RegisterSchema
    - Full name (2-100 chars), email (valid format), password (8-128 chars), confirm password (must match)
    - Submit button with loading state (Loader2 + "Cargando...")
    - Display field-level errors in rose-500, preserve input values on error (clear password fields on auth error)
    - Registration errors (e.g., duplicate email) are displayed using the same error mechanism as other auth errors (rose-500 message below the form)
    - Dark theme consistent with LoginForm
    - _Requirements: 1.1, 1.2, 1.4, 1.6, 1.7, 1.8, 7.4, 7.5, 7.6_

  - [x] 6.3 Create AuthGuard component
    - Create `src/features/auth/ui/auth-guard.tsx`
    - Check `isAuthenticated` from auth store
    - If unauthenticated: store current URL (path + query params) in memory, redirect to /login
    - If authenticated: render children
    - On successful auth: redirect to stored URL or /dashboard as default
    - Handle invalid session in localStorage (clear and redirect)
    - Note: Any route not explicitly listed as public (/login, /demo) defaults to protected — no whitelist of protected routes needed
    - _Requirements: 3.1, 3.2, 3.5, 3.6_

  - [x] 6.4 Create DemoBanner component
    - Create `src/features/auth/ui/demo-banner.tsx`
    - Non-dismissible fixed banner at top of viewport when `isDemo === true`
    - Display "Modo Demo" status text with register CTA button
    - Use amber/warning color scheme with appropriate contrast
    - Include `aria-label` for accessibility
    - _Requirements: 4.4_

  - [x] 6.5 Create feature index with public exports
    - Create `src/features/auth/index.ts`
    - Export: LoginForm, RegisterForm, AuthGuard, DemoBanner, useAuthStore
    - _Requirements: N/A (architecture)_

- [x] 7. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Create Login page and integrate router
  - [x] 8.1 Create LoginPage component
    - Create `src/pages/login/index.tsx`
    - Centered card (max-width 448px) with application logo
    - Tab switcher between "Iniciar Sesión" and "Registro" (controlled state)
    - "Acceso Demo" button below forms — calls `startDemo()` from auth store
    - Dark theme: bg-slate-950 page, bg-slate-900 card, gradient buttons, slate inputs
    - Redirect to dashboard if already authenticated (using AuthGuard logic)
    - _Requirements: 7.1, 7.2, 7.7, 7.8, 3.6_

  - [x] 8.2 Integrate AuthGuard and login route into app router
    - Modify `src/app/routers/app-router.tsx`
    - Add `/login` as public route rendering LoginPage
    - Add `/demo` as public route that triggers demo mode and redirects to dashboard
    - Wrap all existing protected routes with AuthGuard component
    - Redirect `/` to `/dashboard` (AuthGuard will handle unauthenticated redirect)
    - _Requirements: 3.1, 3.2, 3.4, 3.6_

  - [x] 8.3 Add session restoration on app initialization
    - Modify `src/App.tsx` or appropriate provider to call `restoreSession()` on mount
    - Ensure session is restored before router renders protected routes
    - Handle loading state during session restoration (brief splash or spinner)
    - _Requirements: 5.1, 5.2_

- [x] 9. Implement demo mode with isolated database
  - [x] 9.1 Implement demo database isolation
    - Ensure demo mode uses a separate Dexie instance with name `demo-edutrack-ta`
    - Modify auth store's `startDemo()` to swap the active database reference or configure database context
    - Ensure all app queries use the demo database when `isDemo === true`
    - On logout/register from demo: call `deleteDemoDatabase()` to remove demo DB entirely, then clear session
    - _Requirements: 4.1, 4.2, 4.5, 4.6_

  - [ ]* 9.2 Write integration tests for demo mode flow
    - Test: click demo → seed data loaded → browse app → logout → demo DB deleted
    - Test: demo user clicks register → demo DB deleted → navigate to registration
    - Use fake-indexeddb for testing
    - _Requirements: 4.1, 4.2, 4.5, 4.6_

- [x] 10. Final integration and wiring
  - [x] 10.1 Add logout action to application layout
    - Add logout button/menu item to the existing sidebar or header in `src/widgets/layout/`
    - Wire to `authStore.logout()` action
    - Display current user's displayName in layout header
    - _Requirements: 3.3_

  - [ ]* 10.2 Write integration tests for full auth flow
    - Test: register → auto-login → access protected route → logout → redirected to login
    - Test: login with wrong credentials → error displayed → no session created
    - Test: session restore on reload → user remains authenticated
    - Test: AuthGuard redirect preserves intended URL after login
    - Use fake-indexeddb and React Testing Library
    - _Requirements: 1.5, 2.1, 2.2, 3.1, 3.2, 3.3, 5.1_

- [x] 11. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- All UI text must be in Spanish; code and comments in English
- The demo database uses a separate Dexie instance (`demo-edutrack-ta`) completely isolated from production data
- Password is never stored — only PBKDF2 hash + salt
- Login error messages must be generic to prevent email enumeration

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["1.2", "2.2", "2.4", "2.6"] },
    { "id": 2, "tasks": ["2.3", "2.5", "2.7", "3.1", "5.2"] },
    { "id": 3, "tasks": ["3.2", "5.1", "5.3"] },
    { "id": 4, "tasks": ["5.4", "6.1", "6.2", "6.3", "6.4"] },
    { "id": 5, "tasks": ["6.5", "8.1"] },
    { "id": 6, "tasks": ["8.2", "8.3", "9.1"] },
    { "id": 7, "tasks": ["9.2", "10.1"] },
    { "id": 8, "tasks": ["10.2"] }
  ]
}
```
