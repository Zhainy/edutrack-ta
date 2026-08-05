import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SyllabusModule } from '@/entities/syllabus';

const syllabus: SyllabusModule[] = [
  {
    id: 'm1',
    cohortId: 'c1',
    moduleNumber: 1,
    moduleName: 'ORIENTACIÓN',
    startDate: '2026-05-14',
    endDate: '2026-06-01',
    expectedHours: 18,
    activities: [],
    createdAt: '2026-05-14',
  },
];

vi.mock('@/shared/lib/database', () => ({
  db: {
    syllabus: {
      toArray: vi.fn(async () => []),
    },
  },
}));

import { db } from '@/shared/lib/database';
import { generateAllClassDates, parseLocalDate, getMonthName, groupDatesByMonth } from './generate-dates';

const syllabusMock = db.syllabus as unknown as {
  toArray: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  vi.clearAllMocks();
  syllabusMock.toArray.mockResolvedValue(syllabus);
});

describe('generateAllClassDates', () => {
  it('covers the course range and only includes weekdays', async () => {
    const dates = await generateAllClassDates();
    const parsed = dates.map(d => parseLocalDate(d.date));

    expect(dates.length).toBeGreaterThan(0);
    expect(parsed[0].getFullYear()).toBe(2026);
    expect(parsed[0].getMonth()).toBe(4); // May
    expect(parsed[0].getDate()).toBe(14);

    const last = parsed[parsed.length - 1];
    expect(last.getFullYear()).toBe(2026);
    expect(last.getMonth()).toBe(7); // Aug
    expect(last.getDate()).toBeLessThanOrEqual(18);

    for (const d of parsed) {
      expect([1, 2, 3, 4, 5]).toContain(d.getDay());
    }
  });

  it('excludes Chilean holidays', async () => {
    const dates = await generateAllClassDates();
    const dateStrs = dates.map(d => d.date);
    expect(dateStrs).not.toContain('2026-05-21'); // Día de las Glorias Navales
    expect(dateStrs).not.toContain('2026-07-16'); // Virgen del Carmen
    expect(dateStrs).not.toContain('2026-08-15'); // Asunción de la Virgen
  });

  it('assigns moduleNumber to dates inside a module window', async () => {
    const dates = await generateAllClassDates();
    const inM1 = dates.filter(d => d.date <= '2026-06-01');
    expect(inM1.length).toBeGreaterThan(0);
    for (const d of inM1) {
      expect(d.moduleNumber).toBe(1);
    }
  });
});

describe('getMonthName', () => {
  it('returns Spanish month names', () => {
    expect(getMonthName(new Date(2026, 4, 14))).toBe('Mayo');
    expect(getMonthName(new Date(2026, 7, 18))).toBe('Agosto');
  });
});

describe('groupDatesByMonth', () => {
  it('groups dates by YYYY-MM key', () => {
    const grouped = groupDatesByMonth([
      { date: '2026-05-14', dayOfWeek: 4 },
      { date: '2026-05-15', dayOfWeek: 5 },
      { date: '2026-06-01', dayOfWeek: 1 },
    ]);
    expect([...grouped.keys()]).toEqual(['2026-05', '2026-06']);
    expect(grouped.get('2026-05')).toHaveLength(2);
    expect(grouped.get('2026-06')).toHaveLength(1);
  });
});