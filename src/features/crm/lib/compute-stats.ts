import type { Note } from '@/entities/note';
import type { NotesStats } from '../api/crm-api';

/**
 * Computes notes statistics from an in-memory array.
 * Pure function — no DB access. Use this to avoid double-fetching notes
 * when the caller already has the full notes array loaded.
 */
export function computeStatsFromNotes(notes: Note[]): NotesStats {
  let pending = 0;
  let urgent = 0;

  const byType: Record<Note['type'], number> = {
    context: 0,
    action: 0,
    alert: 0,
    general: 0,
  };

  for (const note of notes) {
    byType[note.type]++;

    if (!note.isCompleted) {
      pending++;
      if (note.priority === 'urgent') {
        urgent++;
      }
    }
  }

  return {
    total: notes.length,
    pending,
    urgent,
    byType,
  };
}
