import { describe, it, expect, vi, beforeEach } from 'vitest';

const { db } = vi.hoisted(() => {
  const notesToArray = vi.fn();
  const studentsToArray = vi.fn();
  const studentsEquals = vi.fn(() => ({ toArray: studentsToArray }));

  const db = {
    students: {
      where: vi.fn(() => ({ equals: studentsEquals })),
    },
    notes: {
      orderBy: vi.fn(() => ({ reverse: vi.fn(() => ({ toArray: notesToArray })) })),
    },
    __notesToArray: notesToArray,
    __studentsToArray: studentsToArray,
    __studentsEquals: studentsEquals,
  } as Record<string, unknown> & {
    __notesToArray: ReturnType<typeof vi.fn>;
    __studentsToArray: ReturnType<typeof vi.fn>;
    __studentsEquals: ReturnType<typeof vi.fn>;
    students: { where: ReturnType<typeof vi.fn> };
    notes: { orderBy: ReturnType<typeof vi.fn> };
  };

  return { db };
});

vi.mock('@/shared/lib/database', () => ({ db }));

import { getAllNotes } from './crm-api';

beforeEach(() => {
  vi.clearAllMocks();
  db.__notesToArray.mockResolvedValue([
    { id: 'n1', studentId: 's1', type: 'action', priority: 'urgent', isCompleted: false, createdAt: '2026-06-01', title: 'Nota 1' },
    { id: 'n2', studentId: 's2', type: 'context', priority: 'low', isCompleted: false, createdAt: '2026-06-02', title: 'Nota 2' },
  ]);
  db.__studentsToArray.mockResolvedValue([]);
});

describe('getAllNotes', () => {
  it('returns all notes when no filters are provided', async () => {
    const notes = await getAllNotes();
    expect(notes).toHaveLength(2);
  });

  it('filters notes to the given cohort students', async () => {
    db.__studentsToArray.mockResolvedValue([{ id: 's1' }]);

    const notes = await getAllNotes({ cohortId: 'cohort-1' });

    expect(db.students.where).toHaveBeenCalledWith('cohortId');
    expect(db.__studentsEquals).toHaveBeenCalledWith('cohort-1');
    expect(notes).toHaveLength(1);
    expect(notes[0].studentId).toBe('s1');
  });
});