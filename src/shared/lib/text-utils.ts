/**
 * Text utilities for cleaning corrupted encoding and normalizing text for search.
 * Single source of truth for character mapping — used by ingestion parsers and matcher.
 */

/**
 * Map of corrupted characters (common in Latin-1/UTF-8 encoding mismatches from XLSX files)
 * to their correct Unicode equivalents.
 */
const CHAR_MAP: Record<string, string> = {
  'ﾍ': 'í',
  'ﾁ': 'á',
  'ﾑ': 'ñ',
  'ﾓ': 'ó',
  'ﾕ': 'ú',
  'ｻ': 'Á',
  'ﾉ': 'é',
  'ﾅ': 'Ñ',
  'ｵ': 'Ó',
  'ﾌ': 'é',
  '｣': 'ó',
  '｢': 'Ó',
  'ｩ': 'ú',
  'ｳ': 'ó',
};

/**
 * Replaces corrupted encoding characters with their correct Unicode equivalents.
 * Handles the common Latin-1/UTF-8 encoding mismatches found in XLSX exports.
 *
 * @example
 * cleanCorruptedEncoding('Mart\uff8dnez') // → 'Martínez'
 * cleanCorruptedEncoding('Pe\uff81a')     // → 'Peña'
 */
export function cleanCorruptedEncoding(text: string): string {
  if (!text) return text;
  let cleaned = text;
  for (const [corrupt, correct] of Object.entries(CHAR_MAP)) {
    cleaned = cleaned.split(corrupt).join(correct);
  }
  return cleaned;
}

/**
 * Normalizes text for fuzzy search comparison:
 * 1. Cleans corrupted encoding
 * 2. Decomposes Unicode (NFD) and strips diacritics
 * 3. Lowercases
 * 4. Collapses whitespace and trims
 *
 * @example
 * normalizeForSearch('María José García') // → 'maria jose garcia'
 * normalizeForSearch('MARTÍNEZ PEÑA')     // → 'martinez pena'
 */
export function normalizeForSearch(text: string): string {
  if (!text) return '';
  const cleaned = cleanCorruptedEncoding(text);
  return cleaned
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
