import { describe, it, expect, vi, beforeEach } from 'vitest';

const { attendance, progress, dedication } = vi.hoisted(() => ({
  attendance: { toArray: vi.fn(), bulkDelete: vi.fn() },
  progress: { toArray: vi.fn(), bulkDelete: vi.fn() },
  dedication: { toArray: vi.fn(), bulkDelete: vi.fn() },
}));

vi.mock('@/shared/lib/database', () => ({
  db: { attendance, progress, dedication },
}));

import { cleanInvalidDateRecords } from './database-helpers';

beforeEach(() => {
  vi.clearAllMocks();
  attendance.toArray.mockResolvedValue([]);
  progress.toArray.mockResolvedValue([]);
  dedication.toArray.mockResolvedValue([]);
  attendance.bulkDelete.mockResolvedValue(undefined);
  progress.bulkDelete.mockResolvedValue(undefined);
  dedication.bulkDelete.mockResolvedValue(undefined);
});

describe('cleanInvalidDateRecords', () => {
  it('deletes only records with empty or unparseable dates', async () => {
    attendance.toArray.mockResolvedValue([
      { id: 'a-ok', date: '2026-05-14' },
      { id: 'a-empty', date: '' },
      { id: 'a-bad', date: 'not-a-date' },
    ]);
    progress.toArray.mockResolvedValue([
      { id: 'p-ok', completionDate: '2026-05-14' },
      { id: 'p-empty', completionDate: '' },
      { id: 'p-undefined', completionDate: undefined },
    ]);
    dedication.toArray.mockResolvedValue([
      { id: 'd-ok', date: '2026-05-14' },
      { id: 'd-bad', date: 'xx' },
    ]);

    const result = await cleanInvalidDateRecords();

    expect(result.attendance).toBe(2);
    expect(attendance.bulkDelete).toHaveBeenCalledWith(['a-empty', 'a-bad']);

    expect(result.progress).toBe(2);
    expect(progress.bulkDelete).toHaveBeenCalledWith(['p-empty', 'p-undefined']);

    expect(result.dedication).toBe(1);
    expect(dedication.bulkDelete).toHaveBeenCalledWith(['d-bad']);
  });

  it('does not delete anything when all dates are valid', async () => {
    attendance.toArray.mockResolvedValue([{ id: 'a1', date: '2026-05-14' }]);
    progress.toArray.mockResolvedValue([{ id: 'p1', completionDate: '2026-05-14' }]);
    dedication.toArray.mockResolvedValue([{ id: 'd1', date: '2026-05-14' }]);

    const result = await cleanInvalidDateRecords();

    expect(result).toEqual({ attendance: 0, progress: 0, dedication: 0 });
    expect(attendance.bulkDelete).not.toHaveBeenCalled();
    expect(progress.bulkDelete).not.toHaveBeenCalled();
    expect(dedication.bulkDelete).not.toHaveBeenCalled();
  });
});