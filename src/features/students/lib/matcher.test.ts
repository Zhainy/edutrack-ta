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

const { equalsFirst, toArray, whereImpl, equalsImpl } = vi.hoisted(() => ({
  equalsFirst: vi.fn(),
  toArray: vi.fn(),
  whereImpl: vi.fn(() => ({ equals: equalsImpl })),
  equalsImpl: vi.fn(() => ({ first: equalsFirst })),
}));

vi.mock('@/shared/lib/database', () => ({
  db: {
    students: {
      where: whereImpl,
      toArray,
    },
  },
}));

import { findStudentId } from './matcher';

beforeEach(() => {
  vi.clearAllMocks();
  toArray.mockResolvedValue(students);
  equalsFirst.mockResolvedValue(null);
});

describe('findStudentId', () => {
  it('matches by exact email', async () => {
    equalsFirst.mockResolvedValue(students[0]);

    const id = await findStudentId(undefined, 'maria.perez@mail.cl');
    expect(id).toBe('s1');
    expect(whereImpl).toHaveBeenCalledWith('email');
    expect(equalsImpl).toHaveBeenCalledWith('maria.perez@mail.cl');
  });

  it('matches name ignoring accents and case', async () => {
    const id = await findStudentId('MARIA JOSE PEREZ');
    expect(id).toBe('s1');
  });

  it('matches on a partial name (substring of a token)', async () => {
    const id = await findStudentId('juan pabl');
    expect(id).toBe('s2');
  });

  it('returns null when there is no match', async () => {
    const id = await findStudentId('Nombre Inexistente');
    expect(id).toBeNull();
  });

  it('returns null when no name or email is provided', async () => {
    expect(await findStudentId()).toBeNull();
  });
});