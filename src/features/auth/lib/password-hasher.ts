import { AUTH_CONFIG } from '@/features/auth/config/auth-constants';

export interface HashResult {
  hash: string; // base64-encoded derived key
  salt: string; // base64-encoded salt
}

/**
 * Converts a Uint8Array to a base64 string.
 */
function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Converts a base64 string to a Uint8Array.
 */
function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Derives a PBKDF2 key from a password and salt using Web Crypto API.
 */
async function deriveKey(password: string, salt: Uint8Array): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: AUTH_CONFIG.PBKDF2_ITERATIONS,
      hash: AUTH_CONFIG.HASH_ALGORITHM,
    },
    keyMaterial,
    AUTH_CONFIG.DERIVED_KEY_LENGTH_BYTES * 8
  );

  return new Uint8Array(derivedBits);
}

/**
 * Hashes a password using PBKDF2 with a random 128-bit salt.
 * @param password - The plaintext password to hash
 * @returns Object containing base64-encoded hash and salt
 */
export async function hashPassword(password: string): Promise<HashResult> {
  const salt = new Uint8Array(AUTH_CONFIG.SALT_LENGTH_BYTES);
  crypto.getRandomValues(salt);

  const derivedKey = await deriveKey(password, salt);

  return {
    hash: uint8ArrayToBase64(derivedKey),
    salt: uint8ArrayToBase64(salt),
  };
}

/**
 * Verifies a password against a stored hash and salt.
 * Always performs the full PBKDF2 derivation for timing-safety.
 * @param password - The plaintext password to verify
 * @param salt - Base64-encoded salt from the stored record
 * @param hash - Base64-encoded hash from the stored record
 * @returns true if the password matches, false otherwise
 */
export async function verifyPassword(
  password: string,
  salt: string,
  hash: string
): Promise<boolean> {
  const saltBytes = base64ToUint8Array(salt);
  const derivedKey = await deriveKey(password, saltBytes);
  const derivedBase64 = uint8ArrayToBase64(derivedKey);

  // Constant-time-ish comparison: always compare full strings
  // The timing safety comes from always performing the full PBKDF2 derivation above
  if (derivedBase64.length !== hash.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < derivedBase64.length; i++) {
    result |= derivedBase64.charCodeAt(i) ^ hash.charCodeAt(i);
  }

  return result === 0;
}
