import { describe, it, expect } from 'vitest';
import { toCSV } from './csv';

describe('toCSV', () => {
  it('prepends a UTF-8 BOM so Excel reads UTF-8 correctly', () => {
    const csv = toCSV(['a'], [['b']]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
  });

  it('joins headers and rows with commas and newlines', () => {
    const csv = toCSV(['Nombre', 'Email'], [['Ana', 'ana@mail.cl'], ['Luis', 'luis@mail.cl']]);
    expect(csv).toContain('Nombre,Email\nAna,ana@mail.cl\nLuis,luis@mail.cl');
  });

  it('quotes fields containing commas', () => {
    const csv = toCSV(['Nombre'], [['Perez, Juan']]);
    expect(csv).toContain('"Perez, Juan"');
  });

  it('doubles embedded quotes', () => {
    const csv = toCSV(['Nota'], [[`Dijo "hola"`]]);
    expect(csv).toContain(`"Dijo ""hola"""`);
  });

  it('leaves plain values unquoted', () => {
    const csv = toCSV(['a'], [['simple']]);
    expect(csv).toContain('simple');
    expect(csv).not.toContain('"simple"');
  });
});