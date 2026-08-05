import { db } from '@/shared/lib/database';
import { log } from '@/shared/lib/logger';
import type { Student } from '@/entities/student';
import type { AttendanceRecord } from '@/entities/attendance';
import type { ProgressRecord } from '@/entities/progress';
import type { DedicationRecord } from '@/entities/dedication';
import type { SyllabusModule } from '@/entities/syllabus';
import type { ModuleGrade } from '@/entities/module-grade';
import type { Note } from '@/entities/note';
import type { UploadLog } from '@/entities/upload-log';

// ── Bulk upsert helpers ──────────────────────────────────────────────────

export async function bulkUpsertStudents(students: Student[]): Promise<number> {
  if (students.length === 0) return 0;
  log.debug('ingestion-api', `Upserting ${students.length} students`);
  await db.students.bulkPut(students);
  return students.length;
}

export async function bulkUpsertAttendance(records: AttendanceRecord[]): Promise<number> {
  if (records.length === 0) return 0;
  log.debug('ingestion-api', `Upserting ${records.length} attendance records`);
  await db.attendance.bulkPut(records);
  return records.length;
}

export async function bulkUpsertProgress(records: ProgressRecord[]): Promise<number> {
  if (records.length === 0) return 0;
  log.debug('ingestion-api', `Upserting ${records.length} progress records`);
  await db.progress.bulkPut(records);
  return records.length;
}

export async function bulkUpsertDedication(records: DedicationRecord[]): Promise<number> {
  if (records.length === 0) return 0;
  log.debug('ingestion-api', `Upserting ${records.length} dedication records`);
  await db.dedication.bulkPut(records);
  return records.length;
}

export async function bulkUpsertSyllabus(modules: SyllabusModule[]): Promise<number> {
  if (modules.length === 0) return 0;
  log.debug('ingestion-api', `Upserting ${modules.length} syllabus modules`);
  await db.syllabus.bulkPut(modules);
  return modules.length;
}

export async function bulkUpsertModuleGrades(grades: ModuleGrade[]): Promise<number> {
  if (grades.length === 0) return 0;
  log.debug('ingestion-api', `Upserting ${grades.length} module grades`);
  await db.moduleGrades.bulkPut(grades);
  return grades.length;
}

export async function bulkUpsertNotes(notes: Note[]): Promise<number> {
  if (notes.length === 0) return 0;
  log.debug('ingestion-api', `Upserting ${notes.length} notes`);
  await db.notes.bulkPut(notes);
  return notes.length;
}

// ── Upload log helpers ───────────────────────────────────────────────────

export async function getUploadLogs(): Promise<UploadLog[]> {
  const logs = await db.uploadLogs
    .orderBy('uploadedAt')
    .reverse()
    .toArray();
  return logs;
}

export async function addUploadLog(entry: UploadLog): Promise<void> {
  log.debug('ingestion-api', `Adding upload log: ${entry.fileName} (${entry.status})`);
  await db.uploadLogs.put(entry);
}

export async function clearUploadLogs(): Promise<void> {
  log.debug('ingestion-api', 'Clearing all upload logs');
  await db.uploadLogs.clear();
}
