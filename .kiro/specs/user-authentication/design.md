# Design Document: User Authentication

## Overview

Este diseño implementa autenticación local offline-first para EduTrack TA (Fase 1). El sistema opera sin backend, almacenando credenciales en IndexedDB con passwords hasheados vía PBKDF2 (Web Crypto API). Incluye registro, login, protección de rutas, gestión de sesión con persistencia en localStorage, y un modo demo con base de datos aislada.

**Decisiones clave:**
- Web Crypto API (PBKDF2) para hashing — estándar del navegador, sin dependencias externas
- Zustand + localStorage para sesión — consistente con el stack existente
- Dexie.js versión 7 para tabla `users` — extensión incremental del schema actual
- Base de datos demo con prefijo `demo-` — aislamiento total de datos de producción
- AuthGuard como wrapper de rutas — integración limpia con React Router 6

## Architecture

```mermaid
graph TD
    subgraph "Public Routes"
        LP[Login Page /login]
        DP[Demo Page /demo]
    end

    subgraph "Auth Feature (features/auth/)"
        AM[Auth Model - Zustand Store]
        AL[Auth Lib - Password Hasher]
        AA[Auth API - Dexie queries]
        AU[Auth UI - LoginForm, RegisterForm, AuthGuard]
    end

    subgraph "Shared Layer"
        DB[(IndexedDB - EduTrackDatabase v7)]
        LS[localStorage - Session]
    end

    subgraph "Protected Routes"
        DASH[/dashboard]
        STU[/students]
        ING[/ingestion]
        ANA[/analytics]
        OTHER[...]
    end

    LP --> AU
    AU --> AM
    AM --> AL
    AM --> AA
    AA --> DB
    AM --> LS

    AU -->|AuthGuard| Protected Routes
    DP --> AM
    AM -->|Demo Mode| DB
```

### Flujo de datos

```mermaid
sequenceDiagram
    participant U as Usuario
    participant UI as LoginPage
    participant Store as authStore (Zustand)
    participant Lib as passwordHasher
    participant API as authApi (Dexie)
    participant DB as IndexedDB
    participant LS as localStorage

    Note over U, LS: Registro
    U->>UI: Submit formulario registro
    UI->>Store: register(name, email, password)
    Store->>Lib: hashPassword(password)
    Lib-->>Store: { hash, salt }
    Store->>API: createUser({ name, email, hash, salt })
    API->>API: findUserByEmail(email) — explicit check
    API->>DB: users.add(user)
    DB-->>API: success
    Store->>LS: setSession({ userId, displayName })
    Store-->>UI: authenticated = true
    UI->>U: Redirect → /dashboard

    Note over U, LS: Login
    U->>UI: Submit formulario login
    UI->>Store: login(email, password)
    Store->>Store: clearError()
    Store->>API: findUserByEmail(email)
    API->>DB: users.where('email').equals(email)
    DB-->>API: user | undefined
    Store->>Lib: verifyPassword(password, user.salt, user.hash)
    Lib-->>Store: boolean
    Store->>LS: setSession({ userId, displayName })
    Store-->>UI: authenticated = true
```

### Integración con Router

```mermaid
graph LR
    subgraph AppRouter
        direction TB
        AG[AuthGuard wraps all non-public routes] -->|authenticated| ML[MainLayout]
        AG -->|!authenticated| RD[Redirect /login]
        ML --> PR[Protected Routes - all by default]
    end

    subgraph "Public (excluded from AuthGuard)"
        LOGIN[/login]
        DEMO[/demo]
    end
```

**Routing strategy**: AuthGuard wraps the entire route tree. Only `/login` and `/demo` are rendered outside the guard. Any new route added to the app is automatically protected without additional configuration.

## Components and Interfaces

### Feature Structure (FSD)

```
src/features/auth/
├── model/
│   └── auth-store.ts          # Zustand store: session state, login/register/logout/demo actions
├── ui/
│   ├── login-form.tsx         # Formulario de inicio de sesión
│   ├── register-form.tsx      # Formulario de registro
│   ├── auth-guard.tsx         # Route protection component
│   ├── demo-banner.tsx        # Banner indicador de modo demo
│   └── index.ts               # Public exports
├── api/
│   └── auth-api.ts            # Dexie queries: createUser, findByEmail
├── lib/
│   ├── password-hasher.ts     # PBKDF2 hash/verify (pure, Web Crypto API)
│   ├── session-manager.ts     # localStorage read/write/clear
│   └── demo-seed.ts           # Seed data generator for demo mode
├── config/
│   └── auth-constants.ts      # PBKDF2 iterations, salt length, session keys
└── index.ts                   # Public API
```

### New Entity

```
src/entities/user/
├── types.ts                   # User interface
├── schema.ts                  # UserSchema (Zod)
└── index.ts                   # Re-exports
```

### New Page

```
src/pages/login/
├── index.tsx                  # LoginPage component
└── index.ts                   # Re-export
```

### Key Interfaces

```typescript
// entities/user/types.ts
export interface User {
  id: string;              // crypto.randomUUID()
  name: string;            // 2-100 chars, trimmed
  email: string;           // unique, trimmed, lowercased
  passwordHash: string;    // PBKDF2 derived key (base64)
  salt: string;            // 128-bit random salt (base64)
  createdAt: string;       // ISO 8601 datetime
  updatedAt: string;       // ISO 8601 datetime
}

// features/auth/model/auth-store.ts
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

// login action behavior:
// 1. Set isLoading = true immediately on invocation
// 2. Clear any previous error (set error = null) BEFORE attempting authentication
// 3. Proceed with findUserByEmail + verifyPassword
// 4. On success: create session, set authenticated state
// 5. On failure: set error message

type AuthStore = AuthState & AuthActions;

// features/auth/lib/password-hasher.ts
interface HashResult {
  hash: string;   // base64-encoded derived key
  salt: string;   // base64-encoded salt
}

export function hashPassword(password: string): Promise<HashResult>;
export function verifyPassword(password: string, salt: string, hash: string): Promise<boolean>;

// features/auth/lib/session-manager.ts
interface SessionData {
  userId: string;
  displayName: string;
  isDemo: boolean;
}

export function getSession(): SessionData | null;
export function setSession(data: SessionData): void;
export function clearSession(): void;

// features/auth/api/auth-api.ts
export function createUser(user: User): Promise<void>;
// createUser implementation MUST:
// 1. Call findUserByEmail(user.email) to explicitly check for existing email
// 2. If a user is found, throw an error indicating email already exists
// 3. Only if no existing user is found, proceed with db.users.add(user)
// This explicit check is required instead of relying solely on the IndexedDB unique constraint error.
export function findUserByEmail(email: string): Promise<User | undefined>;

// features/auth/ui/auth-guard.tsx
interface AuthGuardProps {
  children: React.ReactNode;
}

// AuthGuard behavior:
// - Wraps ALL routes except the explicitly public ones (/login, /demo)
// - Any route not explicitly listed as public is treated as protected by default
// - This means new routes added to the app are automatically protected without
//   needing to register them in a "protected routes" list
```

### Component Responsibility

| Component | Responsibility |
|-----------|---------------|
| `LoginPage` | Layout centered card, tab switcher, demo button |
| `LoginForm` | Email + password inputs, validation, submit handler |
| `RegisterForm` | Name + email + password + confirm inputs, validation |
| `AuthGuard` | Check auth state, redirect if unauthenticated, store intended URL. Treats all routes as protected by default (only /login and /demo are public) |
| `DemoBanner` | Fixed top banner in demo mode with register CTA |
| `authStore` | Orchestrate auth actions, persist session, manage state. Login action clears previous errors before attempting auth |
| `passwordHasher` | Pure PBKDF2 operations via Web Crypto API |
| `sessionManager` | localStorage CRUD for session data |
| `demoSeed` | Generate fake cohort, students, attendance, progress, dedication, syllabus |

## Data Models

### User Table (Dexie v7)

```typescript
// Addition to EduTrackDatabase constructor
this.version(7).stores({
  users: 'id, &email'  // id = primary key, email = unique index
});
```

### User Entity Schema (Zod)

```typescript
// entities/user/schema.ts
import { z } from 'zod';

export const UserSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(255),
  email: z.string().email(),
  passwordHash: z.string().min(1),
  salt: z.string().min(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type UserRecord = z.infer<typeof UserSchema>;
```

### Registration Validation Schema

```typescript
// features/auth/lib/validation-schemas.ts
import { z } from 'zod';

export const RegisterSchema = z.object({
  name: z.string()
    .transform(v => v.trim())
    .pipe(z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(100, 'El nombre no puede exceder 100 caracteres')),
  email: z.string()
    .transform(v => v.trim().toLowerCase())
    .pipe(z.string().email('Formato de correo inválido').max(254)),
  password: z.string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(128, 'La contraseña no puede exceder 128 caracteres'),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmPassword'],
});

export const LoginSchema = z.object({
  email: z.string()
    .transform(v => v.trim().toLowerCase())
    .pipe(z.string().email('Formato de correo inválido')),
  password: z.string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres'),
});
```

### Session Storage Schema

```typescript
// localStorage key: 'edutrack-session'
interface StoredSession {
  userId: string;      // max 36 chars (UUID)
  displayName: string; // max 255 chars
  isDemo: boolean;
}
```

### Demo Database

- Database name: `demo-edutrack-ta` (prefixed with `demo-`)
- Contains same schema as production but populated with seed data
- Completely isolated — demo operations never touch production `edutrack-ta` database
- Deleted entirely on logout/register from demo mode

### Password Hashing Configuration

```typescript
// features/auth/config/auth-constants.ts
export const AUTH_CONFIG = {
  PBKDF2_ITERATIONS: 100_000,
  SALT_LENGTH_BYTES: 16,       // 128-bit
  DERIVED_KEY_LENGTH_BYTES: 32, // 256-bit
  HASH_ALGORITHM: 'SHA-256',
  SESSION_STORAGE_KEY: 'edutrack-session',
  DEMO_DB_PREFIX: 'demo-',
} as const;
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Password hashing round-trip verification

*For any* valid password string (8–128 characters), hashing it with `hashPassword` and then verifying the same password with `verifyPassword` using the returned salt and hash SHALL return `true`.

**Validates: Requirements 1.3, 2.1**

### Property 2: Different passwords produce verification failure

*For any* two distinct passwords `p1` and `p2`, hashing `p1` and then verifying `p2` against the resulting salt and hash SHALL return `false`.

**Validates: Requirements 2.2**

### Property 3: Unique salts per hash operation

*For any* password (even the same password hashed twice), each call to `hashPassword` SHALL produce a unique salt, ensuring that the resulting hashes are distinct.

**Validates: Requirements 1.3**

### Property 4: Registration validation rejects whitespace-only names

*For any* string composed entirely of whitespace characters, the registration validation SHALL reject it as an invalid name (below minimum length after trimming).

**Validates: Requirements 1.7**

### Property 5: Email normalization is idempotent

*For any* email string, applying the normalization (trim + lowercase) twice SHALL produce the same result as applying it once.

**Validates: Requirements 1.1, 6.2**

### Property 6: Session persistence round-trip

*For any* valid session data (non-empty userId of max 36 chars, non-empty displayName of max 255 chars), writing it with `setSession` and reading it back with `getSession` SHALL return an equivalent object.

**Validates: Requirements 5.1, 5.2**

### Property 7: Invalid session data is treated as absent

*For any* localStorage value that is not valid JSON, or is valid JSON but missing `userId` or `displayName`, or has empty string for either field, `getSession` SHALL return `null`.

**Validates: Requirements 3.5, 5.4**

### Property 8: Registration with duplicate email fails without side effects

*For any* existing user with email `e`, attempting to register a new user with the same email `e` (regardless of case or whitespace) SHALL fail and leave the existing user record unmodified.

**Validates: Requirements 1.2, 6.4**

## Error Handling

### Strategy by Layer

| Layer | Error Type | Handling |
|-------|-----------|----------|
| **UI (forms)** | Validation errors | Zod field-level errors displayed inline in rose-500 below each field |
| **UI (forms)** | Loading state | Immediately on button click: show spinning Loader2 icon, replace text with "Cargando...", disable all inputs |
| **Auth Store** | Authentication failures | Generic "Credenciales incorrectas" message — no email existence leak |
| **Auth Store** | Registration failures (including duplicate email) | Displayed using the same error mechanism as auth failures: rose-500 below the form for general errors, preserving form field values |
| **Auth Store** | IndexedDB write failure | "No se pudo crear la cuenta. Intente nuevamente." — preserves form values |
| **Auth Store** | Demo seed failure | "No se pudo inicializar el modo demo." — remains on Login_Page |
| **Session Manager** | Corrupted localStorage | Silently clear invalid session, treat as unauthenticated |
| **Password Hasher** | Web Crypto unavailable | Throw explicit error — should not happen in modern browsers |

### Loading and Error Display Behavior

- **Loading state (Req 7.5)**: Appears immediately on submit button click. The button shows a spinning `Loader2` icon, text changes to "Cargando...", and all form inputs are disabled. This applies to both login and registration forms.
- **Registration errors (Req 7.6)**: All registration errors — including duplicate email — are displayed using the same error mechanism as login errors: rose-500 text below the form for general errors (like duplicate email), or inline below the specific field for validation errors. The user's input is preserved in all fields except the password field.

### Error Messages (Spanish)

```typescript
export const AUTH_ERRORS = {
  INVALID_CREDENTIALS: 'Correo o contraseña incorrectos',
  EMAIL_ALREADY_EXISTS: 'Este correo ya está registrado',
  REGISTRATION_FAILED: 'No se pudo crear la cuenta. Intente nuevamente.',
  DEMO_INIT_FAILED: 'No se pudo inicializar el modo demo.',
  SESSION_EXPIRED: 'Su sesión ha expirado. Inicie sesión nuevamente.',
} as const;
```

### Security Considerations

1. **No email enumeration** — login failure message is identical whether email exists or not
2. **Password never stored** — only PBKDF2 hash + salt persisted
3. **Session data minimal** — only userId + displayName in localStorage, never password/hash
4. **Password field cleared on error** — form preserves all fields except password on auth failure
5. **Timing-safe comparison** — `verifyPassword` always performs full PBKDF2 derivation even if user not found (prevents timing attacks)

## Testing Strategy

### Unit Tests (Vitest)

| Module | Test Focus | Examples |
|--------|-----------|----------|
| `password-hasher.ts` | Correctness of hash/verify cycle, salt uniqueness | Hash then verify same password → true; different password → false |
| `session-manager.ts` | Read/write/clear operations, invalid data handling | Write session → read returns same; corrupted JSON → returns null |
| `auth-constants.ts` | Configuration values are within security bounds | Iterations ≥ 100,000; salt ≥ 16 bytes |
| `RegisterSchema` | Validation edge cases | Whitespace name → rejected; email normalization; password length bounds |
| `LoginSchema` | Validation edge cases | Missing fields; malformed email; short password |
| `auth-api.ts` | Dexie operations (with fake-indexeddb) | Create user → findByEmail returns it; duplicate email → throws |
| `auth-store.ts` | Integration of actions | register → sets session; login with wrong pw → error; logout → clears state |
| `AuthGuard` | Redirect behavior | Unauthenticated → redirect to /login; authenticated → render children |
| `DemoBanner` | Rendering in demo mode | Shows banner when isDemo; hidden otherwise |

### Property-Based Tests (fast-check)

The project will use [fast-check](https://github.com/dubzzz/fast-check) for property-based testing.

Each property test must:
- Run a minimum of 100 iterations
- Reference its design document property in a comment tag
- Use the tag format: **Feature: user-authentication, Property {N}: {title}**

| Property | Generator Strategy |
|----------|-------------------|
| Property 1: Password round-trip | Generate arbitrary strings of 8–128 chars (including unicode, special chars) |
| Property 2: Different passwords fail | Generate pairs of distinct strings of valid length |
| Property 3: Unique salts | Generate same password, hash it twice, compare salts |
| Property 4: Whitespace names rejected | Generate strings of whitespace characters (spaces, tabs, newlines) |
| Property 5: Email normalization idempotent | Generate strings containing uppercase, whitespace padding, @ and . |
| Property 6: Session round-trip | Generate valid SessionData objects with random userId (1–36 chars) and displayName (1–255 chars) |
| Property 7: Invalid sessions | Generate various invalid shapes: non-JSON strings, objects missing fields, objects with empty fields |
| Property 8: Duplicate email rejection | Generate a user, then attempt re-registration with case/whitespace variants of the same email |

### Integration Tests

- Full registration → login → access protected route → logout flow
- Demo mode → browse app → logout → demo database deleted
- Session restore on page reload
- AuthGuard redirect preserves intended URL

### Test Configuration

```typescript
// vitest.config.ts addition for fake-indexeddb
// Use fake-indexeddb for Dexie tests in jsdom environment
```
