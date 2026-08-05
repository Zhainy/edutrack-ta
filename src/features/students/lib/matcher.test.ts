import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Student } from '@/entities/student';

const students: Student[] = [
  {
    id: 's1',
    cohortId: 'c1',
    externalId: 'E1',
    fullName: 'María José Pérez',
    email: 'maria.perez@mail.cl',
    status: 'active',
    enrollmentDate: '2026-05-14',
    tags: [],
    createdAt: '2026-05-14',
    updatedAt: '2026-05-14',
  },
  {
    id: 's2',
    cohortId: 'c1',
    externalId: 'E2',
    fullName: 'Juan Pablo Duran',
    status: 'active',
    enrollmentDate: '2026-05-14',
    tags: [],
    createdAt: '2026-05-14',
    updatedAt: '2026-05-14',
  },
];

const { toArray } = vi.hoisted(() => ({
  toArray: vi.fn(),
}));

vi.mock('@/shared/lib/database', () => ({
  db: {
    students: {
      toArray,
    },
  },
}));

import { findStudentId, findStudentInMemory } from './matcher';

beforeEach(() => {
  vi.clearAllMocks();
  toArray.mockResolvedValue(students);
});

describe('findStudentInMemory', () => {
  it('matches by exact email (case-insensitive)', () => {
    const id = findStudentInMemory(students, undefined, 'Maria.Perez@mail.cl');
    expect(id).toBe('s1');
  });

  it('matches name ignoring accents and case', () => {
    const id = findStudentInMemory(students, 'MARIA JOSE PEREZ');
    expect(id).toBe('s1');
  });

  it('matches on a partial name (substring)', () => {
    const id = findStudentInMemory(students, 'juan pabl');
    expect(id).toBe('s2');
  });

  it('returns null when there is no match', () => {
    const id = findStudentInMemory(students, 'Nombre Inexistente');
    expect(id).toBeNull();
  });

  it('returns null when no name or email is provided', () => {
    expect(findStudentInMemory(students)).toBeNull();
  });
});

describe('findStudentId', () => {
  it('loads students from DB and delegates to findStudentInMemory', async () => {
    const id = await findStudentId('MARIA JOSE PEREZ');
    expect(id).toBe('s1');
    expect(toArray).toHaveBeenCalled();
  });

  it('matches by email using in-memory search', async () => {
    const id = await findStudentId(undefined, 'maria.perez@mail.cl');
    expect(id).toBe('s1');
  });

  it('returns null when there is no match', async () => {
    const id = await findStudentId('Nombre Inexistente');
    expect(id).toBeNull();
  });

  it('returns null when no name or email is provided', async () => {
    expect(await findStudentId()).toBeNull();
  });
});
