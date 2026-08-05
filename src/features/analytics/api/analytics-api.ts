import { db } from '@/shared/lib/database';
import { groupBy } from '@/shared/lib/collections';
import { normalizeForSearch } from '@/shared/lib/text-utils';
import { computeCohortRisks } from '@/features/risk-engine';
import type { Student } from '@/entities/student';
import type { AttendanceRecord } from '@/entities/attendance';

export interface CohortAnalytics {
  totalStudents: number;
  activeStudents: number;
  dropoutStudents: number;
  averageAttendance: number;
  averageHours: number;
  averageRiskScore: number;
  riskDistribution: {
    low: number;
    medium: number;
    high: number;
  };
  weeklyAttendance: Array<{
    week: string;
    date: string;
    attendanceRate: number;
    presentCount: number;
    totalClasses: number;
  }>;
  topPerformers: Array<{
    student: Student;
    attendance: number;
    hours: number;
    riskScore: number;
  }>;
  atRiskStudents: Array<{
    student: Student;
    attendance: number;
    hours: number;
    riskScore: number;
    mainFactor: string;
  }>;
}

export async function getCohortAnalytics(cohortId: string): Promise<CohortAnalytics> {
  // 1. Load students for this cohort
  const students = await db.students
    .where('cohortId')
    .equals(cohortId)
    .toArray();

  const studentIds = students.map(s => s.id);

  // 2. Batch load related data — include unmatched records resolvable by name
  const [riskResults, allAttendanceRaw, allDedicationRaw] = await Promise.all([
    computeCohortRisks(cohortId),
    db.attendance.toArray(),
    db.dedication.toArray(),
  ]);

  // Resolve records by studentId OR studentName for cohort students
  const studentIdSet = new Set(studentIds);
  const nameToId = new Map(students.map(s => [normalizeForSearch(s.fullName), s.id]));

  function resolveStudentId(record: { studentId: string; studentName?: string }): string | null {
    if (record.studentId && studentIdSet.has(record.studentId)) return record.studentId;
    if (record.studentName) {
      return nameToId.get(normalizeForSearch(record.studentName)) ?? null;
    }
    return null;
  }

  const allAttendance = allAttendanceRaw
    .map(r => ({ ...r, studentId: resolveStudentId(r) ?? r.studentId }))
    .filter(r => studentIdSet.has(r.studentId));

  const allDedication = allDedicationRaw
    .map(r => ({ ...r, studentId: resolveStudentId(r) ?? r.studentId }))
    .filter(r => studentIdSet.has(r.studentId));

  // 3. Index by studentId for O(1) lookup
  const attendanceByStudent = groupBy(allAttendance, 'studentId');
  const dedicationByStudent = groupBy(allDedication, 'studentId');

  // 4. Index risk results by studentId
  const riskByStudentId = new Map(
    riskResults.map(r => [r.student.id, r.risk])
  );

  // 5. Compute per-student metrics from pre-loaded data
  const studentMetrics = students.map(student => {
    const attendance = attendanceByStudent.get(student.id) ?? [];
    const dedication = dedicationByStudent.get(student.id) ?? [];
    const risk = riskByStudentId.get(student.id);

    const totalHours = dedication.reduce((sum, d) => sum + d.hours, 0);
    const presentClasses = attendance.filter(a =>
      a.status === 'present' || a.status === 'late'
    ).length;
    const attendanceRate = attendance.length > 0
      ? (presentClasses / attendance.length) * 100
      : 0;

    return {
      student,
      risk,
      totalHours,
      attendanceRate,
    };
  });

  // Only include students with risk data for risk-based metrics
  const metricsWithRisk = studentMetrics.filter(m => m.risk != null);

  const riskDistribution = {
    low: metricsWithRisk.filter(m => m.risk!.riskLevel === 'low').length,
    medium: metricsWithRisk.filter(m => m.risk!.riskLevel === 'medium').length,
    high: metricsWithRisk.filter(m => m.risk!.riskLevel === 'high').length,
  };

  const weeklyAttendance = calculateWeeklyAttendance(allAttendance);

  const averageAttendance = studentMetrics.length > 0
    ? studentMetrics.reduce((sum, m) => sum + m.attendanceRate, 0) / studentMetrics.length
    : 0;

  const averageHours = studentMetrics.length > 0
    ? studentMetrics.reduce((sum, m) => sum + m.totalHours, 0) / studentMetrics.length
    : 0;

  const averageRiskScore = metricsWithRisk.length > 0
    ? metricsWithRisk.reduce((sum, m) => sum + m.risk!.riskScore, 0) / metricsWithRisk.length
    : 0;

  const topPerformers = [...studentMetrics]
    .filter(m => m.risk != null)
    .sort((a, b) => b.attendanceRate - a.attendanceRate || a.risk!.riskScore - b.risk!.riskScore)
    .slice(0, 5)
    .map(m => ({
      student: m.student,
      attendance: m.attendanceRate,
      hours: m.totalHours,
      riskScore: m.risk!.riskScore,
    }));

  const atRiskStudents = [...studentMetrics]
    .filter(m => m.risk != null)
    .sort((a, b) => b.risk!.riskScore - a.risk!.riskScore || a.attendanceRate - b.attendanceRate)
    .slice(0, 5)
    .map(m => ({
      student: m.student,
      attendance: m.attendanceRate,
      hours: m.totalHours,
      riskScore: m.risk!.riskScore,
      mainFactor: m.risk!.factors[0]?.description || 'Sin factores',
    }));

  return {
    totalStudents: students.length,
    activeStudents: students.filter(s => s.status === 'active' || s.status === 'replacement').length,
    dropoutStudents: students.filter(s => s.status === 'dropout').length,
    averageAttendance,
    averageHours,
    averageRiskScore,
    riskDistribution,
    weeklyAttendance,
    topPerformers,
    atRiskStudents,
  };
}

function calculateWeeklyAttendance(
  attendance: AttendanceRecord[]
): CohortAnalytics['weeklyAttendance'] {
  const weeklyData = new Map<string, {
    present: number;
    total: number;
    firstDate: string;
  }>();

  for (const record of attendance) {
    const date = new Date(record.date);
    if (Number.isNaN(date.getTime())) continue;
    const weekKey = getWeekKey(date);

    if (!weeklyData.has(weekKey)) {
      weeklyData.set(weekKey, {
        present: 0,
        total: 0,
        firstDate: record.date,
      });
    }

    const week = weeklyData.get(weekKey)!;
    week.total++;

    if (record.status === 'present' || record.status === 'late') {
      week.present++;
    }
  }

  return Array.from(weeklyData.entries())
    .map(([week, data]) => ({
      week,
      date: data.firstDate,
      attendanceRate: data.total > 0 ? (data.present / data.total) * 100 : 0,
      presentCount: data.present,
      totalClasses: data.total,
    }))
    .sort((a, b) => {
      const ta = new Date(a.date).getTime();
      const tb = new Date(b.date).getTime();
      if (Number.isNaN(ta)) return 1;
      if (Number.isNaN(tb)) return -1;
      return ta - tb;
    });
}

function getWeekKey(date: Date): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}
