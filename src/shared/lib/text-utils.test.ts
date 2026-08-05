import { describe, it, expect } from 'vitest';
import { cleanCorruptedEncoding, normalizeForSearch } from './text-utils';

describe('cleanCorruptedEncoding', () => {
  it('replaces common corrupted characters with correct accented equivalents', () => {
    expect(cleanCorruptedEncoding('Mart\uff8dnez')).toBe('Martínez');
    expect(cleanCorruptedEncoding('Pe\uff91a')).toBe('Peña');
    expect(cleanCorruptedEncoding('G\uff93mez')).toBe('Gómez');
    expect(cleanCorruptedEncoding('L\uff93pez')).toBe('López');
  });

  it('handles multiple corrupted characters in one string', () => {
    // ﾁ → á, ﾑ → ñ, ﾓ → ó
    expect(cleanCorruptedEncoding('\uff81\uff91\uff93')).toBe('áñó');
  });

  it('handles uppercase corrupted characters', () => {
    expect(cleanCorruptedEncoding('\uff7b')).toBe('Á'); // ｻ → Á
    expect(cleanCorruptedEncoding('\uff85')).toBe('Ñ'); // ﾅ → Ñ
    expect(cleanCorruptedEncoding('\uff75')).toBe('Ó'); // ｵ → Ó
  });

  it('returns empty/falsy values unchanged', () => {
    expect(cleanCorruptedEncoding('')).toBe('');
  });

  it('does not alter strings without corrupted characters', () => {
    expect(cleanCorruptedEncoding('Hello World')).toBe('Hello World');
    expect(cleanCorruptedEncoding('García López')).toBe('García López');
  });

  it('handles real student names from data files', () => {
    // ﾉ → é, ﾑ → ñ (lowercase mappings — reflects actual CHAR_MAP)
    expect(cleanCorruptedEncoding('H\uff89CTOR MU\uff91OZ')).toBe('HéCTOR MUñOZ');
  });
});

describe('normalizeForSearch', () => {
  it('lowercases text', () => {
    expect(normalizeForSearch('HELLO')).toBe('hello');
  });

  it('strips diacritics/accents', () => {
    expect(normalizeForSearch('María José García')).toBe('maria jose garcia');
    expect(normalizeForSearch('MARTÍNEZ PEÑA')).toBe('martinez pena');
  });

  it('cleans corrupted encoding before normalizing', () => {
    // ﾍ → í → stripped to i
    expect(normalizeForSearch('Mart\uff8dnez')).toBe('martinez');
    // ﾑ → ñ → stripped to n
    expect(normalizeForSearch('Mu\uff91oz')).toBe('munoz');
  });

  it('collapses multiple whitespace to single space', () => {
    expect(normalizeForSearch('  hello   world  ')).toBe('hello world');
  });

  it('returns empty string for empty/falsy input', () => {
    expect(normalizeForSearch('')).toBe('');
  });

  it('handles combined scenarios', () => {
    expect(normalizeForSearch('  MARÍA  \uff81NGELA  LÓPEZ  ')).toBe('maria angela lopez');
  });
});
