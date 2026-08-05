import { db } from '@/shared/lib/database';
import { groupBy } from '@/shared/lib/collections';
import { calculateRisk } from './calculator';
import type { Student } from '@/entities/student';
import type { RiskOutput } from '../types';

export interface StudentRiskResult {
  student: Student;
  risk: RiskOutput;
}

/**
 * Calculates risk for all active students in a cohort using batch data loading.
 * Loads all related data in a single pass (1 query per table) and computes
 * risk for each student in memory — avoiding N+1 query patterns.
 *
 * @param cohortId - The cohort to compute risks for. If not provided, computes for all students.
 * @returns Array of student + risk result pairs, sorted by riskScore descending.
 */
export async function computeCohortRisks(cohortId?: string): Promise<StudentRiskResult[]> {
  // 1. Load students and cohort config
  const allStudents = cohortId
    ? await db.students.where('cohortId').equals(cohortId).toArray()
    : await db.students.toArray();

  const activeStudents = allStudents.filter(s => s.status === 'active' || s.status === 'replacement');

  if (activeStudents.length === 0) {
    return [];
  }

  // Load cohort to get requiredHours/requiredActivityCompletionPercent
  const cohort = cohortId ? await db.cohorts.get(cohortId) : undefined;
  const requiredHours = cohort?.requiredHours;
  const requiredActivityCompletionPercent = cohort?.requiredActivityCompletionPercent;

  const studentIds = allStudents.map(s => s.id);

  // 2. Batch load all related data (1 query per table)
  const [allAttendance, allProgress, allDedication, allSyllabus] = await Promise.all([
    db.attendance.where('studentId').anyOf(studentIds).toArray(),
    db.progress.where('studentId').anyOf(studentIds).toArray(),
    db.dedication.where('studentId').anyOf(studentIds).toArray(),
    cohortId
      ? db.syllabus.where('cohortId').equals(cohortId).toArray()
      : db.syllabus.toArray(),
  ]);

  // 3. Index by studentId for O(1) lookup
  const attendanceByStudent = groupBy(allAttendance, 'studentId');
  const progressByStudent = groupBy(allProgress, 'studentId');
  const dedicationByStudent = groupBy(allDedication, 'studentId');

  // Syllabus is per-cohort, index by cohortId
  const syllabusByCohort = groupBy(allSyllabus, 'cohortId');

  const referenceDate = new Date();

  // 4. Compute risk for each active student
  const results: StudentRiskResult[] = activeStudents.map(student => {
    const attendance = attendanceByStudent.get(student.id) ?? [];
    const progress = progressByStudent.get(student.id) ?? [];
    const dedication = dedicationByStudent.get(student.id) ?? [];
    const syllabus = syllabusByCohort.get(student.cohortId) ?? [];

    const risk = calculateRisk({
      student,
      attendance,
      progress,
      dedication,
      syllabus,
      referenceDate,
      allCohortProgress: allProgress,
      requiredHours,
      requiredActivityCompletionPercent,
    });

    return { student, risk };
  });

  // 5. Sort by risk score descending (highest risk first)
  results.sort((a, b) => b.risk.riskScore - a.risk.riskScore);

  return results;
}

/**
 * Preloaded variant: computes risk for students when data is already in memory.
 * Useful when the caller already batch-loaded data for other purposes.
 */
export interface PreloadedCohortData {
  students: Student[];
  attendance: import('@/entities/attendance').AttendanceRecord[];
  progress: import('@/entities/progress').ProgressRecord[];
  dedication: import('@/entities/dedication').DedicationRecord[];
  syllabus: import('@/entities/syllabus').SyllabusModule[];
  requiredHours?: number;
  requiredActivityCompletionPercent?: number;
}

export function computeRisksFromPreloadedData(data: PreloadedCohortData): StudentRiskResult[] {
  const activeStudents = data.students.filter(s => s.status === 'active');

  if (activeStudents.length === 0) {
    return [];
  }

  const attendanceByStudent = groupBy(data.attendance, 'studentId');
  const progressByStudent = groupBy(data.progress, 'studentId');
  const dedicationByStudent = groupBy(data.dedication, 'studentId');
  const syllabusByCohort = groupBy(data.syllabus, 'cohortId');

  const referenceDate = new Date();

  const results: StudentRiskResult[] = activeStudents.map(student => {
    const attendance = attendanceByStudent.get(student.id) ?? [];
    const progress = progressByStudent.get(student.id) ?? [];
    const dedication = dedicationByStudent.get(student.id) ?? [];
    const syllabus = syllabusByCohort.get(student.cohortId) ?? [];

    const risk = calculateRisk({
      student,
      attendance,
      progress,
      dedication,
      syllabus,
      referenceDate,
      allCohortProgress: data.progress,
      requiredHours: data.requiredHours,
      requiredActivityCompletionPercent: data.requiredActivityCompletionPercent,
    });

    return { student, risk };
  });

  results.sort((a, b) => b.risk.riskScore - a.risk.riskScore);

  return results;
}
