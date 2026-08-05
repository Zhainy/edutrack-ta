/**
 * Collection utilities for batch data processing.
 * Used to index arrays by a field for O(1) lookup instead of repeated .filter() calls.
 */

/**
 * Groups an array of items by a key field, returning a Map where each key
 * maps to an array of items sharing that key value.
 *
 * @example
 * const attendance = [{ studentId: 'a', date: '...' }, { studentId: 'b', date: '...' }, { studentId: 'a', date: '...' }];
 * const byStudent = groupBy(attendance, 'studentId');
 * // Map { 'a' => [{...}, {...}], 'b' => [{...}] }
 */
export function groupBy<T>(items: T[], key: keyof T): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = String(item[key]);
    const group = map.get(k);
    if (group) {
      group.push(item);
    } else {
      map.set(k, [item]);
    }
  }
  return map;
}

/**
 * Indexes an array of items by a unique key field, returning a Map where each key
 * maps to a single item. If duplicates exist, the last item wins.
 *
 * @example
 * const students = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Bob' }];
 * const byId = indexBy(students, 'id');
 * // Map { 'a' => { id: 'a', name: 'Ana' }, 'b' => { id: 'b', name: 'Bob' } }
 */
export function indexBy<T>(items: T[], key: keyof T): Map<string, T> {
  const map = new Map<string, T>();
  for (const item of items) {
    map.set(String(item[key]), item);
  }
  return map;
}
