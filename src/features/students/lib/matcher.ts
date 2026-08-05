import { db } from '@/shared/lib/database';
import { normalizeForSearch } from '@/shared/lib/text-utils';
import type { Student } from '@/entities/student';

/**
 * Finds a student ID by name or email from a pre-loaded student list.
 * Pure function — no DB access. Uses fuzzy matching for names.
 */
export function findStudentInMemory(
  students: Student[],
  name?: string,
  email?: string
): string | null {
  if (email) {
    const emailLower = email.trim().toLowerCase();
    const byEmail = students.find(s => s.email?.trim().toLowerCase() === emailLower);
    if (byEmail) return byEmail.id;
  }

  if (name) {
    const normalizedName = normalizeForSearch(name);

    // Exact match
    const exactMatch = students.find(s => normalizeForSearch(s.fullName) === normalizedName);
    if (exactMatch) return exactMatch.id;

    // Partial/contains match
    const partialMatch = students.find(s => {
      const sn = normalizeForSearch(s.fullName);
      return sn.includes(normalizedName) || normalizedName.includes(sn);
    });
    if (partialMatch) return partialMatch.id;

    // First+last name prefix match
    const nameParts = normalizedName.split(' ');
    if (nameParts.length >= 2) {
      const firstLast = `${nameParts[0]} ${nameParts[1]}`;
      const partsMatch = students.find(s =>
        normalizeForSearch(s.fullName).startsWith(firstLast)
      );
      if (partsMatch) return partsMatch.id;
    }
  }

  return null;
}

/**
 * Legacy wrapper that queries DB. Used by external callers that don't have
 * the student list pre-loaded.
 */
export async function findStudentId(
  name?: string,
  email?: string
): Promise<string | null> {
  const allStudents = await db.students.toArray();
  return findStudentInMemory(allStudents, name, email);
}

export async function matchAllRecords(): Promise<{
  matched: number;
  unmatched: number;
}> {
  let matched = 0;
  let unmatched = 0;

  // Load ALL students once (avoid N queries)
  const allStudents = await db.students.toArray();

  // Batch-load all unmatched records upfront
  const [
    unmatchedAttendance,
    unmatchedDedication,
    unmatchedProgress,
    unmatchedNotes,
    unmatchedModuleGrades,
  ] = await Promise.all([
    db.attendance.filter(a => !a.studentId || a.studentId === '').toArray(),
    db.dedication.filter(d => !d.studentId || d.studentId === '').toArray(),
    db.progress.filter(p => !p.studentId || p.studentId === '').toArray(),
    db.notes.filter(n => !n.studentId || n.studentId === '').toArray(),
    db.moduleGrades.filter(g => !g.studentId || g.studentId === '').toArray(),
  ]);

  // Process attendance
  for (const record of unmatchedAttendance) {
    const studentId = findStudentInMemory(allStudents, record.studentName);
    if (studentId) {
      await db.attendance.update(record.id, { studentId });
      matched++;
    } else {
      unmatched++;
    }
  }

  // Process dedication
  for (const record of unmatchedDedication) {
    const studentId = findStudentInMemory(allStudents, record.studentName);
    if (studentId) {
      await db.dedication.update(record.id, { studentId });
      matched++;
    } else {
      unmatched++;
    }
  }

  // Process progress (match by email, fallback to name)
  for (const record of unmatchedProgress) {
    const studentId = findStudentInMemory(allStudents, record.studentName, record.studentEmail);
    if (studentId) {
      await db.progress.update(record.id, { studentId });
      matched++;
    } else {
      unmatched++;
    }
  }

  // Process notes
  for (const record of unmatchedNotes) {
    const name = record.studentName;
    if (!name) continue;
    const studentId = findStudentInMemory(allStudents, name);
    if (studentId) {
      await db.notes.update(record.id, { studentId });
      matched++;
    } else {
      unmatched++;
    }
  }

  // Process module grades
  for (const record of unmatchedModuleGrades) {
    const name = record.studentName;
    if (!name) continue;
    const studentId = findStudentInMemory(allStudents, name);
    if (studentId) {
      await db.moduleGrades.update(record.id, { studentId });
      matched++;
    } else {
      unmatched++;
    }
  }

  return { matched, unmatched };
}
