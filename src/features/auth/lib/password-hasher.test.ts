import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from './password-hasher';

describe('password-hasher', () => {
  describe('hashPassword', () => {
    it('returns a hash and salt as base64 strings', async () => {
      const result = await hashPassword('testPassword123');

      expect(result.hash).toBeDefined();
      expect(result.salt).toBeDefined();
      expect(typeof result.hash).toBe('string');
      expect(typeof result.salt).toBe('string');
      // Base64 strings should have reasonable length
      expect(result.hash.length).toBeGreaterThan(0);
      expect(result.salt.length).toBeGreaterThan(0);
    });

    it('produces different salts for the same password', async () => {
      const result1 = await hashPassword('samePassword');
      const result2 = await hashPassword('samePassword');

      expect(result1.salt).not.toBe(result2.salt);
      expect(result1.hash).not.toBe(result2.hash);
    });

    it('produces a 256-bit (32-byte) derived key', async () => {
      const result = await hashPassword('myPassword');
      // base64 of 32 bytes = 44 chars (with padding)
      const decoded = atob(result.hash);
      expect(decoded.length).toBe(32);
    });

    it('produces a 128-bit (16-byte) salt', async () => {
      const result = await hashPassword('myPassword');
      // base64 of 16 bytes = 24 chars (with padding)
      const decoded = atob(result.salt);
      expect(decoded.length).toBe(16);
    });
  });

  describe('verifyPassword', () => {
    it('returns true for the correct password', async () => {
      const password = 'correctPassword123';
      const { hash, salt } = await hashPassword(password);

      const isValid = await verifyPassword(password, salt, hash);
      expect(isValid).toBe(true);
    });

    it('returns false for an incorrect password', async () => {
      const { hash, salt } = await hashPassword('originalPassword');

      const isValid = await verifyPassword('wrongPassword', salt, hash);
      expect(isValid).toBe(false);
    });

    it('returns false when salt is modified', async () => {
      const password = 'myPassword';
      const { hash } = await hashPassword(password);
      // Use a different salt
      const { salt: differentSalt } = await hashPassword('otherPassword');

      const isValid = await verifyPassword(password, differentSalt, hash);
      expect(isValid).toBe(false);
    });

    it('handles passwords with special characters', async () => {
      const password = '¡Hóla Müñdo! @#$%^&*()';
      const { hash, salt } = await hashPassword(password);

      const isValid = await verifyPassword(password, salt, hash);
      expect(isValid).toBe(true);
    });

    it('handles minimum length passwords (8 chars)', async () => {
      const password = '12345678';
      const { hash, salt } = await hashPassword(password);

      const isValid = await verifyPassword(password, salt, hash);
      expect(isValid).toBe(true);
    });
  });
});
