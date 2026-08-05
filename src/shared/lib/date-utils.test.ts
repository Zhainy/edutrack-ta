import { describe, it, expect } from 'vitest';
import { normalizeDate, tryParseDate, parseSpanishDate, DATE_FORMATS } from './date-utils';

describe('DATE_FORMATS', () => {
  it('exports a non-empty array of format strings', () => {
    expect(DATE_FORMATS.length).toBeGreaterThan(0);
    expect(DATE_FORMATS).toContain('yyyy-MM-dd');
    expect(DATE_FORMATS).toContain('dd/MM/yyyy');
  });
});

describe('normalizeDate', () => {
  it('parses ISO format (yyyy-MM-dd)', () => {
    expect(normalizeDate('2026-05-14')).toBe('2026-05-14');
  });

  it('parses dd/MM/yyyy format', () => {
    expect(normalizeDate('14/05/2026')).toBe('2026-05-14');
  });

  it('parses dd-MM-yyyy format', () => {
    expect(normalizeDate('14-05-2026')).toBe('2026-05-14');
  });

  it('parses dd.MM.yyyy format', () => {
    expect(normalizeDate('14.05.2026')).toBe('2026-05-14');
  });

  it('parses yyyy/MM/dd format', () => {
    expect(normalizeDate('2026/05/14')).toBe('2026-05-14');
  });

  it('parses MM/dd/yyyy format', () => {
    expect(normalizeDate('05/14/2026')).toBe('2026-05-14');
  });

  it('trims whitespace before parsing', () => {
    expect(normalizeDate('  2026-05-14  ')).toBe('2026-05-14');
  });

  it('returns null for empty string', () => {
    expect(normalizeDate('')).toBeNull();
  });

  it('returns null for whitespace-only string', () => {
    expect(normalizeDate('   ')).toBeNull();
  });

  it('returns null for garbage input', () => {
    expect(normalizeDate('not-a-date')).toBeNull();
    expect(normalizeDate('abc/def/ghij')).toBeNull();
  });

  it('handles ISO datetime as fallback (via native Date)', () => {
    const result = normalizeDate('2026-05-14T10:30:00Z');
    expect(result).toBe('2026-05-14');
  });
});

describe('tryParseDate', () => {
  it('is an alias for normalizeDate', () => {
    expect(tryParseDate).toBe(normalizeDate);
  });

  it('produces same results as normalizeDate', () => {
    expect(tryParseDate('14/05/2026')).toBe('2026-05-14');
    expect(tryParseDate('')).toBeNull();
  });
});

describe('parseSpanishDate', () => {
  it('parses full Spanish format with day-of-week and time', () => {
    expect(parseSpanishDate('jueves, 14 de mayo de 2026, 19:43')).toBe('2026-05-14');
  });

  it('parses Spanish format without day-of-week', () => {
    expect(parseSpanishDate('14 de mayo de 2026')).toBe('2026-05-14');
  });

  it('parses single-digit day', () => {
    expect(parseSpanishDate('3 de junio de 2026')).toBe('2026-06-03');
  });

  it('parses all Spanish months', () => {
    expect(parseSpanishDate('1 de enero de 2026')).toBe('2026-01-01');
    expect(parseSpanishDate('1 de febrero de 2026')).toBe('2026-02-01');
    expect(parseSpanishDate('1 de marzo de 2026')).toBe('2026-03-01');
    expect(parseSpanishDate('1 de abril de 2026')).toBe('2026-04-01');
    expect(parseSpanishDate('1 de julio de 2026')).toBe('2026-07-01');
    expect(parseSpanishDate('1 de agosto de 2026')).toBe('2026-08-01');
    expect(parseSpanishDate('1 de septiembre de 2026')).toBe('2026-09-01');
    expect(parseSpanishDate('1 de octubre de 2026')).toBe('2026-10-01');
    expect(parseSpanishDate('1 de noviembre de 2026')).toBe('2026-11-01');
    expect(parseSpanishDate('1 de diciembre de 2026')).toBe('2026-12-01');
  });

  it('falls back to DD/MM/YYYY format', () => {
    expect(parseSpanishDate('14/05/2026')).toBe('2026-05-14');
    expect(parseSpanishDate('03/06/2026')).toBe('2026-06-03');
  });

  it('returns null for empty string', () => {
    expect(parseSpanishDate('')).toBeNull();
  });

  it('returns null for unrecognized format', () => {
    expect(parseSpanishDate('garbage')).toBeNull();
    expect(parseSpanishDate('May 14, 2026')).toBeNull();
  });

  it('handles case-insensitive month names', () => {
    expect(parseSpanishDate('14 de Mayo de 2026')).toBe('2026-05-14');
    expect(parseSpanishDate('14 de MAYO de 2026')).toBe('2026-05-14');
  });
});
