# Requirements Document

## Introduction

Sistema de autenticación local para EduTrack TA que permite registro de usuarios, inicio de sesión y acceso a un modo demo sin autenticación. En Fase 1 (MVP), la autenticación opera completamente offline usando IndexedDB (Dexie.js) con passwords hasheados via Web Crypto API. En Fase 2, se migrará a Supabase Auth.

## Glossary

- **Auth_System**: Módulo de autenticación responsable de gestionar registro, login, sesión y acceso demo
- **User**: Entidad que representa a un Teacher Assistant registrado en la aplicación, almacenado en IndexedDB
- **Session_Manager**: Componente que gestiona el estado de sesión del usuario autenticado usando Zustand con persistencia en localStorage
- **Password_Hasher**: Servicio que cifra passwords usando PBKDF2 (Web Crypto API) antes de almacenarlos
- **Demo_Mode**: Modo de acceso sin registro que carga datos seed predefinidos para explorar la aplicación
- **Auth_Guard**: Componente de protección de rutas que redirige a la página de login si no hay sesión activa
- **Login_Page**: Página pública con formularios de inicio de sesión y registro
- **Seed_Data**: Conjunto de datos precargados (cohorte, estudiantes, asistencia, progreso) para demostración

## Requirements

### Requirement 1: Registro de Usuario

**User Story:** Como Teacher Assistant, quiero crear una cuenta con mi nombre, correo y contraseña, para poder acceder a mis datos de forma privada.

#### Acceptance Criteria

1. WHEN a valid registration form is submitted with name (between 2 and 100 characters, trimmed), email (trimmed, lowercased, max 254 characters) and password (between 8 and 128 characters), THE Auth_System SHALL create a new User record in IndexedDB with the trimmed name, normalized email and hashed password
2. IF a registration is attempted with an email that already exists in IndexedDB, THEN THE Auth_System SHALL reject the registration and display an error message indicating the email is already registered, preserving all form field values
3. WHEN the Auth_System stores a password, THE Password_Hasher SHALL hash the password using PBKDF2 with a random 128-bit salt and 100,000 iterations before writing it to IndexedDB
4. IF a registration form is submitted with a password shorter than 8 characters or longer than 128 characters, THEN THE Auth_System SHALL reject the submission and display a validation error indicating the allowed length range
5. WHEN a registration is successful, THE Session_Manager SHALL create an active session and redirect the User to the dashboard within 1 second of form submission
6. IF the email field value does not match a valid email format as defined by Zod email schema, THEN THE Auth_System SHALL reject the submission and display a validation error indicating invalid email format
7. IF a registration form is submitted with a name shorter than 2 characters or longer than 100 characters after trimming, THEN THE Auth_System SHALL reject the submission and display a validation error indicating the allowed name length
8. IF the IndexedDB write operation fails during registration, THEN THE Auth_System SHALL display an error message indicating the account could not be created and preserve all form field values for retry

### Requirement 2: Inicio de Sesión

**User Story:** Como Teacher Assistant registrado, quiero iniciar sesión con mi correo y contraseña, para acceder a mi información guardada.

#### Acceptance Criteria

1. WHEN the User submits the login form with an email matching a registered account and a password that matches the stored hash for that account, THE Auth_System SHALL clear any previously displayed error messages, create an active session containing the user ID and display name, and redirect the User to the dashboard within 1 second
2. WHEN the User submits the login form with an email that does not match any registered account OR a password that does not match the stored hash, THE Auth_System SHALL display a single error message indicating that the credentials are incorrect without revealing whether the email exists or the password is wrong, and SHALL NOT create a session
3. IF the User submits the login form with an empty email field, an email not matching the pattern `[chars]@[chars].[chars]`, an empty password field, or a password shorter than 8 characters, THEN THE Auth_System SHALL display inline field-level validation errors in Spanish and SHALL NOT submit the form to the authentication logic
4. WHEN a session is created, THE Session_Manager SHALL persist the session state in localStorage including the user ID and display name
5. IF the User navigates to the Login_Page while an active valid session exists, THEN THE Auth_Guard SHALL redirect the User to the dashboard without displaying the login form

### Requirement 3: Protección de Rutas

**User Story:** Como Teacher Assistant, quiero que mis datos estén protegidos y solo sean accesibles después de autenticarme.

#### Acceptance Criteria

1. WHEN an unauthenticated User attempts to navigate to any protected route (/dashboard, /students, /students/:id, /ingestion, /analytics, /crm, /settings, /ai-insights, /attendance), THE Auth_Guard SHALL redirect the User to the Login_Page within the same navigation cycle without rendering the protected route content
2. WHEN the Auth_Guard redirects an unauthenticated User to the Login_Page, THE Auth_Guard SHALL store the originally requested URL path (including query parameters) in memory, and WHEN the User subsequently completes successful authentication, THE Auth_Guard SHALL redirect the User to that stored URL. IF no stored URL exists, THEN THE Auth_Guard SHALL redirect to /dashboard as the default route
3. WHEN the User clicks the logout action, THE Session_Manager SHALL remove the session entry from localStorage, clear the authentication state from the Zustand store, and redirect the User to the Login_Page within 500ms
4. THE Auth_System SHALL treat /login and /demo as public routes accessible without authentication, rendering their content regardless of authentication state
5. WHEN a route is not explicitly listed as public (/login, /demo), THE Auth_Guard SHALL treat that route as protected and require authentication before rendering its content
6. IF the session entry exists in localStorage but contains an invalid value (corrupted JSON or missing required fields), THEN THE Auth_Guard SHALL treat the User as unauthenticated, remove the invalid entry from localStorage, and redirect to the Login_Page
7. WHEN an already-authenticated User navigates to /login, THE Auth_Guard SHALL redirect the User to /dashboard to prevent re-authentication

### Requirement 4: Acceso Demo sin Autenticación

**User Story:** Como visitante, quiero explorar la aplicación con datos de ejemplo sin necesidad de crear una cuenta, para evaluar si la herramienta me es útil.

#### Acceptance Criteria

1. WHEN the User clicks the demo access button on the Login_Page, THE Auth_System SHALL create a demo session stored in localStorage that persists until the User explicitly logs out, clicks register, or clears browser data
2. WHEN a demo session starts, THE Auth_System SHALL load Seed_Data into an IndexedDB database named with a "demo-" prefix (separate from the production database instance) containing at minimum: 1 cohort, 10 students, attendance records, progress records, dedication records, and syllabus modules
3. IF the Seed_Data fails to load into IndexedDB (storage quota exceeded or write error), THEN THE Auth_System SHALL display an error message indicating the demo could not be initialized and remain on the Login_Page
4. WHILE in Demo_Mode, THE Auth_System SHALL display a non-dismissible banner at the top of the viewport indicating demo mode status and providing a call-to-action to register
5. WHILE in Demo_Mode, THE Auth_System SHALL grant access to all application routes and allow the User to create, edit, and delete data (notes, uploads) within the demo database
6. WHEN the demo User clicks logout or register, THE Session_Manager SHALL delete the demo IndexedDB database entirely and remove the demo session flag from localStorage before navigating to the Login_Page or registration flow respectively

### Requirement 5: Gestión de Sesión

**User Story:** Como Teacher Assistant, quiero que mi sesión persista entre recargas del navegador, para no tener que iniciar sesión repetidamente.

#### Acceptance Criteria

1. WHEN the application loads and localStorage contains a session object with a non-empty `userId` (string, max 36 characters) and a non-empty `displayName` (string, max 255 characters), THE Session_Manager SHALL restore the authenticated state in the Zustand store and the Auth_Guard SHALL route the user to the protected area without displaying the login screen
2. WHEN the User closes and reopens the browser tab, THE Session_Manager SHALL persist the session data in localStorage such that criterion 1 applies on the subsequent load without requiring re-authentication
3. THE Session_Manager SHALL store only the user ID and display name in localStorage, never the password or password hash
4. IF localStorage does not contain a session object, or the session object is missing the `userId` or `displayName` fields, or either field is an empty string, THEN THE Session_Manager SHALL treat the session as absent and the Auth_Guard SHALL route the user to the login screen

### Requirement 6: Modelo de Datos de Usuario

**User Story:** Como desarrollador, quiero un modelo de datos de usuario bien definido en IndexedDB, para garantizar consistencia y preparar la migración a Supabase en Fase 2.

#### Acceptance Criteria

1. WHEN the EduTrackDatabase is instantiated, THE Auth_System SHALL declare a `users` table in a new Dexie version increment with fields: id (string, primary key), name (string, max 255 characters), email (string, unique index), passwordHash (string), salt (string), createdAt (ISO 8601 datetime string), and updatedAt (ISO 8601 datetime string)
2. THE Auth_System SHALL enforce email uniqueness at the IndexedDB index level by declaring a unique index (`&email`) on the users table in the Dexie schema definition
3. WHEN a new User record is created, THE Auth_System SHALL generate the user ID using `crypto.randomUUID()` and set both createdAt and updatedAt to the current ISO 8601 datetime string
4. IF a User record is created with an email that already exists in the users table, THEN THE Auth_System SHALL perform an explicit email existence check before attempting the database write, and reject the operation returning an error indicating that the email is already registered, without modifying existing data
5. WHEN a User record is updated, THE Auth_System SHALL set the updatedAt field to the current ISO 8601 datetime string while preserving the original createdAt value
6. THE Auth_System SHALL define a Zod schema (`UserSchema`) in `entities/user/schema.ts` that validates: id as UUID string, name as non-empty string with maximum 255 characters, email as valid email format, passwordHash as non-empty string, salt as non-empty string, createdAt as ISO 8601 datetime string, and updatedAt as ISO 8601 datetime string

### Requirement 7: Interfaz de Login y Registro

**User Story:** Como Teacher Assistant, quiero una interfaz clara y consistente con el diseño de la aplicación para iniciar sesión o registrarme.

#### Acceptance Criteria

1. THE Login_Page SHALL display a centered card (max-width 448px) containing the application logo, a tab switcher between "Iniciar Sesión" and "Registro" forms, and a "Acceso Demo" button below the forms
2. THE Login_Page SHALL use the application dark theme (bg-slate-950) and the existing design system (gradient buttons, slate inputs, indigo focus rings)
3. THE Login_Form SHALL contain an email input field (required, validated as email format) and a password input field (required, minimum 8 characters, maximum 128 characters)
4. THE Registration_Form SHALL contain a full name input field (required, 2–100 characters), an email input field (required, validated as email format), a password input field (required, minimum 8 characters, maximum 128 characters), and a confirm password field (required, must match password)
5. WHEN the User clicks the submit button, THE Login_Page SHALL immediately display a spinning Loader2 icon on the submit button, replace the button text with "Cargando...", and disable all form inputs until the response is received or a timeout of 30 seconds elapses
6. IF a form validation, authentication, or registration error occurs (including duplicate email during registration), THEN THE Login_Page SHALL display an error message in rose-500 color below the relevant field for field-level errors, or below the form for general authentication and registration errors, and preserve the user's input in all fields except the password field
7. WHEN the user clicks "Acceso Demo", THE Login_Page SHALL bypass authentication and navigate the user to the dashboard page using pre-configured demo credentials without requiring manual input
8. WHEN authentication or registration succeeds, THE Login_Page SHALL navigate the user to the dashboard page within 1 second of receiving the success response
