import { describe, it, expect } from 'vitest';
import { RegisterSchema, LoginSchema } from './validation-schemas';

describe('RegisterSchema', () => {
  it('accepts valid registration data', () => {
    const result = RegisterSchema.safeParse({
      name: 'Juan Pérez',
      email: 'Juan@Example.COM',
      password: 'password123',
      confirmPassword: 'password123',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe('Juan Pérez');
      expect(result.data.email).toBe('juan@example.com');
    }
  });

  it('trims name whitespace', () => {
    const result = RegisterSchema.safeParse({
      name: '  Ana  ',
      email: 'ana@test.com',
      password: 'securepass1',
      confirmPassword: 'securepass1',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe('Ana');
    }
  });

  it('rejects name shorter than 2 characters after trim', () => {
    const result = RegisterSchema.safeParse({
      name: ' a ',
      email: 'test@test.com',
      password: 'password123',
      confirmPassword: 'password123',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const nameError = result.error.issues.find((i) => i.path.includes('name'));
      expect(nameError?.message).toBe('El nombre debe tener al menos 2 caracteres');
    }
  });

  it('rejects name longer than 100 characters', () => {
    const result = RegisterSchema.safeParse({
      name: 'a'.repeat(101),
      email: 'test@test.com',
      password: 'password123',
      confirmPassword: 'password123',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const nameError = result.error.issues.find((i) => i.path.includes('name'));
      expect(nameError?.message).toBe('El nombre no puede exceder 100 caracteres');
    }
  });

  it('normalizes email to lowercase and trims', () => {
    const result = RegisterSchema.safeParse({
      name: 'Test User',
      email: '  USER@TEST.COM  ',
      password: 'password123',
      confirmPassword: 'password123',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('user@test.com');
    }
  });

  it('rejects invalid email format', () => {
    const result = RegisterSchema.safeParse({
      name: 'Test User',
      email: 'not-an-email',
      password: 'password123',
      confirmPassword: 'password123',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const emailError = result.error.issues.find((i) => i.path.includes('email'));
      expect(emailError?.message).toBe('Formato de correo inválido');
    }
  });

  it('rejects password shorter than 8 characters', () => {
    const result = RegisterSchema.safeParse({
      name: 'Test User',
      email: 'test@test.com',
      password: 'short',
      confirmPassword: 'short',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const pwError = result.error.issues.find((i) => i.path.includes('password'));
      expect(pwError?.message).toBe('La contraseña debe tener al menos 8 caracteres');
    }
  });

  it('rejects password longer than 128 characters', () => {
    const longPw = 'a'.repeat(129);
    const result = RegisterSchema.safeParse({
      name: 'Test User',
      email: 'test@test.com',
      password: longPw,
      confirmPassword: longPw,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const pwError = result.error.issues.find((i) => i.path.includes('password'));
      expect(pwError?.message).toBe('La contraseña no puede exceder 128 caracteres');
    }
  });

  it('rejects mismatched confirmPassword', () => {
    const result = RegisterSchema.safeParse({
      name: 'Test User',
      email: 'test@test.com',
      password: 'password123',
      confirmPassword: 'differentpass',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const confirmError = result.error.issues.find((i) =>
        i.path.includes('confirmPassword')
      );
      expect(confirmError?.message).toBe('Las contraseñas no coinciden');
    }
  });

  it('rejects whitespace-only name', () => {
    const result = RegisterSchema.safeParse({
      name: '   ',
      email: 'test@test.com',
      password: 'password123',
      confirmPassword: 'password123',
    });

    expect(result.success).toBe(false);
  });
});

describe('LoginSchema', () => {
  it('accepts valid login data', () => {
    const result = LoginSchema.safeParse({
      email: 'user@example.com',
      password: 'password123',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('user@example.com');
    }
  });

  it('normalizes email to lowercase and trims', () => {
    const result = LoginSchema.safeParse({
      email: '  User@EXAMPLE.COM  ',
      password: 'password123',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('user@example.com');
    }
  });

  it('rejects invalid email format', () => {
    const result = LoginSchema.safeParse({
      email: 'invalid',
      password: 'password123',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const emailError = result.error.issues.find((i) => i.path.includes('email'));
      expect(emailError?.message).toBe('Formato de correo inválido');
    }
  });

  it('rejects password shorter than 8 characters', () => {
    const result = LoginSchema.safeParse({
      email: 'user@example.com',
      password: 'short',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const pwError = result.error.issues.find((i) => i.path.includes('password'));
      expect(pwError?.message).toBe('La contraseña debe tener al menos 8 caracteres');
    }
  });
});
