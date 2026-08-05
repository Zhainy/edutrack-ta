import Dexie, { type Table } from 'dexie';
import type { Student } from '@/entities/student';
import type { Cohort } from '@/entities/cohort';
import type { AttendanceRecord } from '@/entities/attendance';
import type { ProgressRecord } from '@/entities/progress';
import type { DedicationRecord } from '@/entities/dedication';
import type { SyllabusModule } from '@/entities/syllabus';
import type { ModuleGrade } from '@/entities/module-grade';
import type { Note } from '@/entities/note';
import type { UploadLog } from '@/entities/upload-log';
import type { User } from '@/entities/user';

export class EduTrackDatabase extends Dexie {
  cohorts!: Table<Cohort, string>;
  students!: Table<Student, string>;
  attendance!: Table<AttendanceRecord, string>;
  progress!: Table<ProgressRecord, string>;
  dedication!: Table<DedicationRecord, string>;
  syllabus!: Table<SyllabusModule, string>;
  notes!: Table<Note, string>;
  uploadLogs!: Table<UploadLog, string>;
  moduleGrades!: Table<ModuleGrade, string>;
  users!: Table<User, string>;

  constructor(name = 'edutrack-ta') {
    super(name);

    // v1 — original schema
    this.version(1).stores({
      cohorts: 'id, name, startDate, endDate',
      students:
        'id, cohortId, externalId, email, status, fullName, [cohortId+status], [cohortId+externalId]',
      attendance: 'id, studentId, date, status, [studentId+date]',
      progress:
        'id, studentId, activityName, moduleNumber, completed, [studentId+activityName]',
      dedication: 'id, studentId, date, platform, [studentId+date]',
      syllabus: 'id, cohortId, moduleNumber, [cohortId+moduleNumber]',
      notes:
        'id, studentId, type, priority, dueDate, isCompleted, [studentId+type], [studentId+isCompleted]',
    });

    // v2 — added createdAt index on notes for orderBy('createdAt')
    this.version(2).stores({
      notes:
        'id, studentId, type, priority, dueDate, isCompleted, createdAt, [studentId+type], [studentId+isCompleted]',
    });

    // v3 — added uploadLogs table
    this.version(3).stores({
      uploadLogs: 'id, cohortId, fileType, status, uploadedAt',
    });

    // v4 — add code indexes on cohorts
    this.version(4).stores({
      cohorts: 'id, code, name, startDate, endDate, [code+startDate]',
    });

    // v5 — add moduleGrades table
    this.version(5).stores({
      moduleGrades: 'id, studentId, cohortId, moduleNumber, [studentId+moduleNumber]',
    });

    // v6 — backfill requiredHours on existing cohorts that don't have it set
    this.version(6).stores({}).upgrade(tx => {
      return tx.table('cohorts').toCollection().modify(cohort => {
        if (cohort.requiredHours === undefined || cohort.requiredHours === null) {
          cohort.requiredHours = 153;
        }
        if (cohort.requiredActivityCompletionPercent === undefined || cohort.requiredActivityCompletionPercent === null) {
          cohort.requiredActivityCompletionPercent = 90;
        }
      });
    });

    // v7 — add users table for authentication
    this.version(7).stores({
      users: 'id, &email'
    });
  }
}

// Use `let` so the binding can be swapped for demo mode.
// ES module exports are live bindings — reassigning `db` here
// makes all importers see the new instance on their next access.
// eslint-disable-next-line import/no-mutable-exports
export let db: EduTrackDatabase = new EduTrackDatabase();

const DEMO_DB_NAME = 'demo-edutrack-ta';

/**
 * Switches the active database to the demo instance.
 * All subsequent queries via `db` will target the demo database.
 */
export function switchToDemo(): EduTrackDatabase {
  db = new EduTrackDatabase(DEMO_DB_NAME);
  return db;
}

/**
 * Switches the active database back to the production instance.
 * Closes the demo database connection first.
 */
export function switchToProduction(): void {
  if (db.name === DEMO_DB_NAME) {
    db.close();
  }
  db = new EduTrackDatabase();
}
