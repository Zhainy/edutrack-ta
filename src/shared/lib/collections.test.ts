import { describe, it, expect } from 'vitest';
import { groupBy, indexBy } from './collections';

describe('groupBy', () => {
  it('groups items by string key', () => {
    const items = [
      { studentId: 'a', value: 1 },
      { studentId: 'b', value: 2 },
      { studentId: 'a', value: 3 },
      { studentId: 'c', value: 4 },
      { studentId: 'b', value: 5 },
    ];

    const result = groupBy(items, 'studentId');

    expect(result.get('a')).toEqual([
      { studentId: 'a', value: 1 },
      { studentId: 'a', value: 3 },
    ]);
    expect(result.get('b')).toEqual([
      { studentId: 'b', value: 2 },
      { studentId: 'b', value: 5 },
    ]);
    expect(result.get('c')).toEqual([{ studentId: 'c', value: 4 }]);
  });

  it('returns empty Map for empty array', () => {
    const result = groupBy([], 'id');
    expect(result.size).toBe(0);
  });

  it('handles numeric key values by converting to string', () => {
    const items = [
      { moduleNumber: 1, name: 'Mod 1' },
      { moduleNumber: 2, name: 'Mod 2' },
      { moduleNumber: 1, name: 'Mod 1 extra' },
    ];

    const result = groupBy(items, 'moduleNumber');

    expect(result.get('1')).toHaveLength(2);
    expect(result.get('2')).toHaveLength(1);
  });

  it('handles undefined key values gracefully', () => {
    const items = [
      { id: 'a', cohortId: undefined },
      { id: 'b', cohortId: 'c1' },
    ];

    const result = groupBy(items, 'cohortId');

    expect(result.get('undefined')).toHaveLength(1);
    expect(result.get('c1')).toHaveLength(1);
  });

  it('preserves item references (no cloning)', () => {
    const item = { studentId: 'x', data: { nested: true } };
    const result = groupBy([item], 'studentId');

    expect(result.get('x')![0]).toBe(item);
  });
});

describe('indexBy', () => {
  it('indexes items by unique key', () => {
    const items = [
      { id: 'a', name: 'Ana' },
      { id: 'b', name: 'Bob' },
      { id: 'c', name: 'Carlos' },
    ];

    const result = indexBy(items, 'id');

    expect(result.get('a')).toEqual({ id: 'a', name: 'Ana' });
    expect(result.get('b')).toEqual({ id: 'b', name: 'Bob' });
    expect(result.get('c')).toEqual({ id: 'c', name: 'Carlos' });
    expect(result.size).toBe(3);
  });

  it('returns empty Map for empty array', () => {
    const result = indexBy([], 'id');
    expect(result.size).toBe(0);
  });

  it('last item wins on duplicate keys', () => {
    const items = [
      { id: 'a', version: 1 },
      { id: 'a', version: 2 },
    ];

    const result = indexBy(items, 'id');

    expect(result.get('a')).toEqual({ id: 'a', version: 2 });
    expect(result.size).toBe(1);
  });

  it('preserves item references (no cloning)', () => {
    const item = { id: 'x', data: { nested: true } };
    const result = indexBy([item], 'id');

    expect(result.get('x')).toBe(item);
  });
});
