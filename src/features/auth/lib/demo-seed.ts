import { db } from '@/shared/lib/database';
import Dexie from 'dexie';
import { AUTH_CONFIG } from '@/features/auth/config/auth-constants';
import type { Cohort } from '@/entities/cohort';
import type { Student } from '@/entities/student';
import type { AttendanceRecord } from '@/entities/attendance';
import type { ProgressRecord } from '@/entities/progress';
import type { DedicationRecord } from '@/entities/dedication';
import type { SyllabusModule } from '@/entities/syllabus';

const DEMO_DB_NAME = `${AUTH_CONFIG.DEMO_DB_PREFIX}edutrack-ta`;

/**
 * Populates the currently active database with realistic bootcamp seed data.
 * The caller must ensure the active db is the demo instance before calling this.
 */
export async function seedDemoDatabase(): Promise<void> {
  const now = new Date();
  const cohortStartDate = new Date(now);
  cohortStartDate.setMonth(cohortStartDate.getMonth() - 2);

  const cohort = createCohort(cohortStartDate);
  const students = createStudents(cohort.id, cohortStartDate);
  const syllabusModules = createSyllabusModules(cohort.id, cohortStartDate);
  const attendance = createAttendanceRecords(students, cohortStartDate, now);
  const progress = createProgressRecords(students, syllabusModules);
  const dedication = createDedicationRecords(students, cohortStartDate, now);

  await db.transaction(
    'rw',
    db.cohorts,
    db.students,
    db.attendance,
    db.progress,
    db.dedication,
    db.syllabus,
    async () => {
      await db.cohorts.add(cohort);
      await db.students.bulkAdd(students);
      await db.syllabus.bulkAdd(syllabusModules);
      await db.attendance.bulkAdd(attendance);
      await db.progress.bulkAdd(progress);
      await db.dedication.bulkAdd(dedication);
    }
  );
}

/**
 * Deletes the entire demo database.
 */
export async function deleteDemoDatabase(): Promise<void> {
  await Dexie.delete(DEMO_DB_NAME);
}

// --- Data Generators ---

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function formatDatetime(date: Date): string {
  return date.toISOString();
}

function createCohort(startDate: Date): Cohort {
  const endDate = new Date(startDate);
  endDate.setMonth(endDate.getMonth() + 4);

  return {
    id: crypto.randomUUID(),
    code: 'RTD-24-02-08-0015-3',
    name: 'Desarrollo Web Full Stack - Cohorte 15',
    startDate: formatDate(startDate),
    endDate: formatDate(endDate),
    totalHours: 600,
    requiredHours: 153,
    requiredActivityCompletionPercent: 90,
    region: 'Metropolitana',
    schedule: 'Lunes a Viernes 09:00 - 13:00',
    instructor: 'Prof. Carolina Méndez',
    description: 'Programa intensivo de desarrollo web full stack con React, Node.js y bases de datos.',
    createdAt: formatDatetime(startDate),
    updatedAt: formatDatetime(startDate),
  };
}

interface StudentProfile {
  fullName: string;
  email: string;
  status: 'active' | 'inactive' | 'dropout';
  engagementLevel: 'high' | 'medium' | 'low' | 'minimal';
}

const STUDENT_PROFILES: StudentProfile[] = [
  { fullName: 'Valentina Rojas Muñoz', email: 'valentina.rojas@email.com', status: 'active', engagementLevel: 'high' },
  { fullName: 'Sebastián Torres Álvarez', email: 'sebastian.torres@email.com', status: 'active', engagementLevel: 'high' },
  { fullName: 'Camila Hernández Silva', email: 'camila.hernandez@email.com', status: 'active', engagementLevel: 'high' },
  { fullName: 'Matías González Pérez', email: 'matias.gonzalez@email.com', status: 'active', engagementLevel: 'medium' },
  { fullName: 'Isidora Vargas López', email: 'isidora.vargas@email.com', status: 'active', engagementLevel: 'medium' },
  { fullName: 'Diego Fuentes Castro', email: 'diego.fuentes@email.com', status: 'active', engagementLevel: 'medium' },
  { fullName: 'Francisca Morales Díaz', email: 'francisca.morales@email.com', status: 'active', engagementLevel: 'low' },
  { fullName: 'Joaquín Sepúlveda Reyes', email: 'joaquin.sepulveda@email.com', status: 'active', engagementLevel: 'low' },
  { fullName: 'Antonia Figueroa Navarro', email: 'antonia.figueroa@email.com', status: 'inactive', engagementLevel: 'minimal' },
  { fullName: 'Tomás Bravo Contreras', email: 'tomas.bravo@email.com', status: 'dropout', engagementLevel: 'minimal' },
];

function createStudents(cohortId: string, startDate: Date): Student[] {
  const now = formatDatetime(new Date());

  return STUDENT_PROFILES.map((profile) => ({
    id: crypto.randomUUID(),
    cohortId,
    externalId: profile.email,
    fullName: profile.fullName,
    email: profile.email,
    status: profile.status,
    enrollmentDate: formatDate(startDate),
    tags: profile.engagementLevel === 'high' ? ['destacado'] :
      profile.engagementLevel === 'low' ? ['seguimiento'] :
        profile.status === 'dropout' ? ['desertor'] : [],
    createdAt: now,
    updatedAt: now,
  }));
}

function createSyllabusModules(cohortId: string, startDate: Date): SyllabusModule[] {
  const now = formatDatetime(new Date());
  const modules = [
    {
      moduleNumber: 1,
      moduleName: 'Fundamentos Web: HTML5 y CSS3',
      durationWeeks: 2,
      expectedHours: 30,
      activities: [
        'Estructura semántica HTML',
        'Formularios y validación HTML',
        'Selectores y especificidad CSS',
        'Flexbox Layout',
        'Grid Layout',
        'Responsive Design con Media Queries',
      ],
    },
    {
      moduleNumber: 2,
      moduleName: 'JavaScript Esencial',
      durationWeeks: 3,
      expectedHours: 45,
      activities: [
        'Variables y tipos de datos',
        'Funciones y scope',
        'Arrays y métodos de iteración',
        'Objetos y desestructuración',
        'Promesas y async/await',
        'Manipulación del DOM',
        'Eventos y delegación',
      ],
    },
    {
      moduleNumber: 3,
      moduleName: 'React Fundamentos',
      durationWeeks: 2,
      expectedHours: 38,
      activities: [
        'Componentes y JSX',
        'Props y estado',
        'Hooks: useState y useEffect',
        'Renderizado condicional y listas',
        'Formularios controlados',
        'React Router básico',
      ],
    },
    {
      moduleNumber: 4,
      moduleName: 'React Avanzado y Estado Global',
      durationWeeks: 2,
      expectedHours: 40,
      activities: [
        'Custom Hooks',
        'Context API',
        'Zustand para estado global',
        'React Query / TanStack Query',
        'Optimización de rendimiento',
        'Testing con Vitest',
      ],
    },
  ];

  let currentDate = new Date(startDate);

  return modules.map((mod) => {
    const moduleStart = new Date(currentDate);
    const moduleEnd = new Date(currentDate);
    moduleEnd.setDate(moduleEnd.getDate() + mod.durationWeeks * 7 - 1);
    currentDate = new Date(moduleEnd);
    currentDate.setDate(currentDate.getDate() + 1);

    return {
      id: crypto.randomUUID(),
      cohortId,
      moduleNumber: mod.moduleNumber,
      moduleName: mod.moduleName,
      startDate: formatDate(moduleStart),
      endDate: formatDate(moduleEnd),
      expectedHours: mod.expectedHours,
      activities: mod.activities,
      createdAt: now,
    };
  });
}

function createAttendanceRecords(
  students: Student[],
  startDate: Date,
  endDate: Date
): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];
  const now = formatDatetime(new Date());

  // Generate weekdays between start and end
  const weekdays = getWeekdays(startDate, endDate);

  for (const student of students) {
    const profile = STUDENT_PROFILES.find(p => p.email === student.email);
    if (!profile) continue;

    for (const day of weekdays) {
      const status = generateAttendanceStatus(profile.engagementLevel);
      records.push({
        id: crypto.randomUUID(),
        studentId: student.id,
        date: formatDate(day),
        status,
        uploadedAt: now,
      });
    }
  }

  return records;
}

function generateAttendanceStatus(
  engagement: string
): 'present' | 'absent' | 'late' | 'excused' {
  const rand = Math.random();

  switch (engagement) {
    case 'high':
      // 90% present, 5% late, 3% excused, 2% absent
      if (rand < 0.90) return 'present';
      if (rand < 0.95) return 'late';
      if (rand < 0.98) return 'excused';
      return 'absent';
    case 'medium':
      // 75% present, 10% late, 5% excused, 10% absent
      if (rand < 0.75) return 'present';
      if (rand < 0.85) return 'late';
      if (rand < 0.90) return 'excused';
      return 'absent';
    case 'low':
      // 55% present, 10% late, 10% excused, 25% absent
      if (rand < 0.55) return 'present';
      if (rand < 0.65) return 'late';
      if (rand < 0.75) return 'excused';
      return 'absent';
    case 'minimal':
    default:
      // 30% present, 5% late, 10% excused, 55% absent
      if (rand < 0.30) return 'present';
      if (rand < 0.35) return 'late';
      if (rand < 0.45) return 'excused';
      return 'absent';
  }
}

function createProgressRecords(
  students: Student[],
  syllabusModules: SyllabusModule[]
): ProgressRecord[] {
  const records: ProgressRecord[] = [];
  const now = formatDatetime(new Date());

  for (const student of students) {
    const profile = STUDENT_PROFILES.find(p => p.email === student.email);
    if (!profile) continue;

    const completionRate = getCompletionRate(profile.engagementLevel);

    for (const mod of syllabusModules) {
      for (const activity of mod.activities) {
        const completed = Math.random() < completionRate;
        const score = completed
          ? Math.round(60 + Math.random() * 40) // 60-100
          : undefined;

        records.push({
          id: crypto.randomUUID(),
          studentId: student.id,
          activityName: activity,
          moduleNumber: mod.moduleNumber,
          completed,
          completionDate: completed ? formatDate(randomDateInRange(
            new Date(mod.startDate),
            new Date(mod.endDate)
          )) : undefined,
          score,
          uploadedAt: now,
        });
      }
    }
  }

  return records;
}

function getCompletionRate(engagement: string): number {
  switch (engagement) {
    case 'high': return 0.95;
    case 'medium': return 0.75;
    case 'low': return 0.50;
    case 'minimal': return 0.20;
    default: return 0.50;
  }
}

function createDedicationRecords(
  students: Student[],
  startDate: Date,
  endDate: Date
): DedicationRecord[] {
  const records: DedicationRecord[] = [];
  const now = formatDatetime(new Date());
  const weekdays = getWeekdays(startDate, endDate);

  for (const student of students) {
    const profile = STUDENT_PROFILES.find(p => p.email === student.email);
    if (!profile) continue;

    const baseHours = getBaseHours(profile.engagementLevel);

    for (const day of weekdays) {
      // Add some variance to daily hours
      const variance = (Math.random() - 0.5) * 1.5;
      const hours = Math.max(0, parseFloat((baseHours + variance).toFixed(2)));

      // Skip some days for lower engagement students
      if (profile.engagementLevel === 'minimal' && Math.random() < 0.5) continue;
      if (profile.engagementLevel === 'low' && Math.random() < 0.2) continue;

      records.push({
        id: crypto.randomUUID(),
        studentId: student.id,
        date: formatDate(day),
        hours,
        platform: 'main',
        uploadedAt: now,
      });
    }
  }

  return records;
}

function getBaseHours(engagement: string): number {
  switch (engagement) {
    case 'high': return 4.5;
    case 'medium': return 3.0;
    case 'low': return 1.8;
    case 'minimal': return 0.8;
    default: return 2.5;
  }
}

function getWeekdays(start: Date, end: Date): Date[] {
  const days: Date[] = [];
  const current = new Date(start);
  current.setHours(0, 0, 0, 0);
  const endClean = new Date(end);
  endClean.setHours(0, 0, 0, 0);

  while (current <= endClean) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      days.push(new Date(current));
    }
    current.setDate(current.getDate() + 1);
  }

  return days;
}

function randomDateInRange(start: Date, end: Date): Date {
  const startMs = start.getTime();
  const endMs = end.getTime();
  return new Date(startMs + Math.random() * (endMs - startMs));
}
