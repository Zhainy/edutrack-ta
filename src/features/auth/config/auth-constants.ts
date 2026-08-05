export const AUTH_CONFIG = {
  PBKDF2_ITERATIONS: 100_000,
  SALT_LENGTH_BYTES: 16,        // 128-bit
  DERIVED_KEY_LENGTH_BYTES: 32, // 256-bit
  HASH_ALGORITHM: 'SHA-256',
  SESSION_STORAGE_KEY: 'edutrack-session',
  DEMO_DB_PREFIX: 'demo-',
} as const;
