import { describe, it, expect } from 'vitest';
import { calculateRisk } from './calculator';
import type { RiskInput } from '../types';
import type { SyllabusModule } from '@/entities/syllabus';
import type { Student } from '@/entities/student';

const student: Student = {
  id: 's1',
  cohortId: 'c1',
  externalId: 'E1',
  fullName: 'Estudiante Prueba',
  status: 'active',
  enrollmentDate: '2026-05-14',
  tags: [],
  createdAt: '2026-05-14',
  updatedAt: '2026-05-14',
};

const referenceDate = new Date(2026, 5, 15); // June 15, 2026

function baseInput(overrides: Partial<RiskInput> = {}): RiskInput {
  return {
    student,
    attendance: [],
    progress: [],
    dedication: [],
    syllabus: [],
    referenceDate,
    ...overrides,
  };
}

function modules(
  overrides: Array<Partial<SyllabusModule> & { startDate: string; endDate: string }>,
): SyllabusModule[] {
  return overrides.map((m, i) => {
    const base: SyllabusModule = {
      id: `m${i}`,
      cohortId: 'c1',
      moduleNumber: 1,
      moduleName: `Módulo ${i + 1}`,
      startDate: m.startDate,
      endDate: m.endDate,
      expectedHours: 40,
      activities: [],
      createdAt: '2026-05-14',
    };
    return { ...base, ...m };
  });
}

describe('calculateRisk', () => {
  it('returns low risk and zero score for a healthy student', () => {
    const input = baseInput({
      attendance: Array.from({ length: 5 }, (_, i) => ({
        id: `a${i}`,
        studentId: 's1',
        date: `2026-06-0${i + 1}`,
        status: 'present',
        uploadedAt: '2026-06-15',
      })),
      progress: [
        { id: 'p1', studentId: 's1', activityName: 'Act 1', completed: true, uploadedAt: '2026-06-15' },
      ],
      dedication: [
        { id: 'd1', studentId: 's1', date: '2026-06-13', hours: 20, platform: 'sence', uploadedAt: '2026-06-15' },
        { id: 'd2', studentId: 's1', date: '2026-06-14', hours: 20, platform: 'sence', uploadedAt: '2026-06-15' },
      ],
      syllabus: modules([{ startDate: '2026-05-14', endDate: '2026-06-01' }]),
    });

    const output = calculateRisk(input);

    expect(output.riskLevel).toBe('low');
    expect(output.riskScore).toBe(0);
    expect(output.factors).toHaveLength(0);
    expect(output.metrics.completionRate).toBe(100);
    expect(output.metrics.attendanceRate).toBe(100);
    expect(output.metrics.activityCompletion).toBe(100);
  });

  it('counts late attendance as present when computing attendance rate', () => {
    const input = baseInput({
      attendance: [
        { id: 'a1', studentId: 's1', date: '2026-06-01', status: 'late', uploadedAt: '2026-06-15' },
        { id: 'a2', studentId: 's1', date: '2026-06-02', status: 'present', uploadedAt: '2026-06-15' },
      ],
      dedication: [
        { id: 'd1', studentId: 's1', date: '2026-06-14', hours: 40, platform: 'sence', uploadedAt: '2026-06-15' },
      ],
      syllabus: modules([{ startDate: '2026-05-14', endDate: '2026-06-01' }]),
      progress: [
        { id: 'p1', studentId: 's1', activityName: 'Act 1', completed: true, uploadedAt: '2026-06-15' },
      ],
    });

    const output = calculateRisk(input);
    expect(output.metrics.attendanceRate).toBe(100);
    expect(output.riskLevel).toBe('low');
  });

  it('flags high risk when hours, attendance and activities are low', () => {
    const input = baseInput({
      attendance: Array.from({ length: 10 }, (_, i) => ({
        id: `a${i}`,
        studentId: 's1',
        date: `2026-05-${String(i + 11).padStart(2, '0')}`,
        status: i === 0 ? 'present' : 'absent',
        uploadedAt: '2026-06-15',
      })),
      progress: [
        { id: 'p1', studentId: 's1', activityName: 'Act 1', completed: false, uploadedAt: '2026-06-15' },
      ],
      dedication: [
        { id: 'd0', studentId: 's1', date: '2026-06-14', hours: 10, platform: 'sence', uploadedAt: '2026-06-15' },
      ],
      syllabus: modules([{ startDate: '2026-05-14', endDate: '2026-06-01' }]),
    });

    const output = calculateRisk(input);

    expect(output.riskScore).toBe(75);
    expect(output.riskLevel).toBe('high');
    expect(output.factors.some(f => f.category === 'hours' && f.severity === 'high')).toBe(true);
    expect(output.factors.some(f => f.category === 'attendance' && f.severity === 'medium')).toBe(true);
    expect(output.factors.some(f => f.category === 'activities' && f.severity === 'high')).toBe(true);
    expect(output.recommendations.length).toBeGreaterThan(0);
  });

  it('detects a declining dedication trend', () => {
    const input = baseInput({
      dedication: [
        { id: 'd1', studentId: 's1', date: '2026-05-24', hours: 20, platform: 'sence', uploadedAt: '2026-06-15' },
        { id: 'd2', studentId: 's1', date: '2026-06-14', hours: 4, platform: 'sence', uploadedAt: '2026-06-15' },
      ],
      progress: [
        { id: 'p1', studentId: 's1', activityName: 'Act 1', completed: true, uploadedAt: '2026-06-15' },
      ],
    });

    const output = calculateRisk(input);
    expect(output.metrics.velocityTrend).toBe('declining');
  });

  it('does not report 100% when a student has no attendance/hours data', () => {
    const input = baseInput(); // empty attendance, dedication, syllabus
    const output = calculateRisk(input);
    expect(output.metrics.attendanceRate).toBe(0);
    expect(output.metrics.completionRate).toBeNull();
    expect(output.factors.some(f => f.category === 'attendance')).toBe(false);
    expect(output.factors.some(f => f.category === 'hours')).toBe(false);
  });

  it('caps the total score at 100', () => {
    const input = baseInput({
      attendance: [
        { id: 'a1', studentId: 's1', date: '2026-05-20', status: 'absent', uploadedAt: '2026-06-15' },
      ],
      progress: [
        { id: 'p1', studentId: 's1', activityName: 'Act 1', completed: false, uploadedAt: '2026-06-15' },
      ],
      dedication: [
        { id: 'd1', studentId: 's1', date: '2026-05-01', hours: 5, platform: 'sence', uploadedAt: '2026-06-15' },
      ],
      syllabus: modules([{ startDate: '2026-05-14', endDate: '2026-06-01' }]),
    });

    const output = calculateRisk(input);
    expect(output.riskScore).toBeLessThanOrEqual(100);
  });
});