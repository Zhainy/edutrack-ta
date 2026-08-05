/**
 * Date parsing and normalization utilities.
 * Single source of truth for multi-format date parsing used by ingestion pipeline.
 */

import { parse, format } from 'date-fns';

// ── Supported date formats for multi-format parsing ───────────────────────

export const DATE_FORMATS = [
  'yyyy-MM-dd',
  'dd/MM/yyyy',
  'MM/dd/yyyy',
  'yyyy/MM/dd',
  'dd-MM-yyyy',
  'MM-dd-yyyy',
  'dd.MM.yyyy',
  'yyyy.MM.dd',
  'dd MMM yyyy',
  'dd MMMM yyyy',
] as const;

// ── Spanish month map ─────────────────────────────────────────────────────

const SPANISH_MONTHS: Record<string, number> = {
  enero: 0,
  febrero: 1,
  marzo: 2,
  abril: 3,
  mayo: 4,
  junio: 5,
  julio: 6,
  agosto: 7,
  septiembre: 8,
  octubre: 9,
  noviembre: 10,
  diciembre: 11,
};

// ── Multi-format date normalizer ──────────────────────────────────────────

/**
 * Attempts to parse a date string using multiple known formats and returns
 * an ISO 8601 date string (YYYY-MM-DD). Returns null if no format matches.
 *
 * @example
 * normalizeDate('14/05/2026')   // → '2026-05-14'
 * normalizeDate('2026-05-14')   // → '2026-05-14'
 * normalizeDate('14.05.2026')   // → '2026-05-14'
 * normalizeDate('garbage')      // → null
 */
export function normalizeDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  for (const fmt of DATE_FORMATS) {
    try {
      const parsed = parse(trimmed, fmt, new Date());
      if (!isNaN(parsed.getTime())) {
        return format(parsed, 'yyyy-MM-dd');
      }
    } catch {
      continue;
    }
  }

  // Fallback: try native Date constructor (handles ISO 8601 with time, etc.)
  try {
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      return format(d, 'yyyy-MM-dd');
    }
  } catch {
    // ignore
  }

  return null;
}

/**
 * Alias for normalizeDate — used in validators where the name `tryParseDate`
 * better communicates intent.
 */
export const tryParseDate = normalizeDate;

// ── Spanish date parser ───────────────────────────────────────────────────

/**
 * Parses Spanish-formatted date strings commonly found in CSV exports from LMS.
 * Handles formats like:
 * - "jueves, 14 de mayo de 2026, 19:43"
 * - "14 de mayo de 2026"
 * - "14/05/2026" (DD/MM/YYYY fallback)
 *
 * @returns ISO 8601 date string (YYYY-MM-DD) or null if unparseable
 *
 * @example
 * parseSpanishDate('jueves, 14 de mayo de 2026, 19:43') // → '2026-05-14'
 * parseSpanishDate('3 de junio de 2026')                // → '2026-06-03'
 * parseSpanishDate('14/05/2026')                        // → '2026-05-14'
 */
export function parseSpanishDate(dateStr: string): string | null {
  if (!dateStr) return null;

  // Pattern: "día de mes de año" with optional day-of-week prefix and time suffix
  const match = dateStr.match(
    /(\d{1,2})\s+de\s+(\w+)\s+de\s+(\d{4})(?:,\s+(\d{1,2}):(\d{2}))?/
  );
  if (match) {
    const day = parseInt(match[1], 10);
    const month = SPANISH_MONTHS[match[2].toLowerCase()];
    const year = parseInt(match[3], 10);
    if (month !== undefined) {
      const date = new Date(year, month, day);
      return date.toISOString().split('T')[0];
    }
  }

  // Fallback: DD/MM/YYYY
  const shortMatch = dateStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (shortMatch) {
    const day = parseInt(shortMatch[1], 10);
    const month = parseInt(shortMatch[2], 10) - 1;
    const year = parseInt(shortMatch[3], 10);
    return new Date(year, month, day).toISOString().split('T')[0];
  }

  return null;
}
