import { describe, it, expect } from 'vitest';
import { computeStatsFromNotes } from './compute-stats';
import type { Note } from '@/entities/note';

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: crypto.randomUUID(),
    studentId: 'student-1',
    type: 'general',
    title: 'Test note',
    priority: 'medium',
    isCompleted: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('computeStatsFromNotes', () => {
  it('returns zeroes for empty array', () => {
    const stats = computeStatsFromNotes([]);

    expect(stats).toEqual({
      total: 0,
      pending: 0,
      urgent: 0,
      byType: { context: 0, action: 0, alert: 0, general: 0 },
    });
  });

  it('counts total notes', () => {
    const notes = [makeNote(), makeNote(), makeNote()];
    const stats = computeStatsFromNotes(notes);

    expect(stats.total).toBe(3);
  });

  it('counts pending notes (isCompleted = false)', () => {
    const notes = [
      makeNote({ isCompleted: false }),
      makeNote({ isCompleted: true }),
      makeNote({ isCompleted: false }),
    ];
    const stats = computeStatsFromNotes(notes);

    expect(stats.pending).toBe(2);
  });

  it('counts urgent pending notes', () => {
    const notes = [
      makeNote({ priority: 'urgent', isCompleted: false }),
      makeNote({ priority: 'urgent', isCompleted: true }), // completed → not counted
      makeNote({ priority: 'high', isCompleted: false }), // not urgent
      makeNote({ priority: 'urgent', isCompleted: false }),
    ];
    const stats = computeStatsFromNotes(notes);

    expect(stats.urgent).toBe(2);
  });

  it('groups by type correctly', () => {
    const notes = [
      makeNote({ type: 'context' }),
      makeNote({ type: 'action' }),
      makeNote({ type: 'action' }),
      makeNote({ type: 'alert' }),
      makeNote({ type: 'general' }),
      makeNote({ type: 'general' }),
      makeNote({ type: 'general' }),
    ];
    const stats = computeStatsFromNotes(notes);

    expect(stats.byType).toEqual({
      context: 1,
      action: 2,
      alert: 1,
      general: 3,
    });
  });

  it('handles mixed scenario correctly', () => {
    const notes = [
      makeNote({ type: 'alert', priority: 'urgent', isCompleted: false }),
      makeNote({ type: 'action', priority: 'high', isCompleted: false }),
      makeNote({ type: 'context', priority: 'low', isCompleted: true }),
      makeNote({ type: 'general', priority: 'urgent', isCompleted: false }),
      makeNote({ type: 'alert', priority: 'medium', isCompleted: true }),
    ];
    const stats = computeStatsFromNotes(notes);

    expect(stats.total).toBe(5);
    expect(stats.pending).toBe(3);
    expect(stats.urgent).toBe(2);
    expect(stats.byType).toEqual({
      context: 1,
      action: 1,
      alert: 2,
      general: 1,
    });
  });
});
