import { db } from '@/shared/lib/database';
import type { User } from '@/entities/user';

/**
 * Creates a new user in IndexedDB after verifying email uniqueness.
 * Performs an explicit email existence check BEFORE attempting the write.
 *
 * @param userData - User data without id, createdAt, updatedAt (generated internally)
 * @returns The created User record
 * @throws Error with 'EMAIL_ALREADY_EXISTS' if email is already registered
 */
export async function createUser(
  userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>
): Promise<User> {
  // 1. Explicit email existence check before writing
  const existing = await findUserByEmail(userData.email);
  if (existing) {
    throw new Error('EMAIL_ALREADY_EXISTS');
  }

  // 2. Generate ID and timestamps
  const now = new Date().toISOString();
  const user: User = {
    ...userData,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };

  // 3. Write to IndexedDB
  await db.users.add(user);
  return user;
}

/**
 * Finds a user by their email address using the indexed email field.
 *
 * @param email - The email to search for
 * @returns The User if found, undefined otherwise
 */
export async function findUserByEmail(email: string): Promise<User | undefined> {
  return db.users.where('email').equals(email).first();
}
