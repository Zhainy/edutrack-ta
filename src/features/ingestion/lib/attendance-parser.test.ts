import { describe, it, expect, beforeEach } from 'vitest';
import * as XLSX from 'xlsx';
import { parseStudentsFromAttendanceFile } from './attendance-parser';

const HEADERS = ['Rut', 'Nombre', 'Contacto', 'Correo', 'Teléfono', 'Observaciones'];

function buildSheetRows() {
  return [
    ['RTD-24-01-06-0021-4', 'PROGRAMA DE ESTUDIO'],
    HEADERS,
    ['12.345.678-9', 'JUAN PEREZ', '', 'juan@mail.cl', '99999999', ''],
    ['98.765.432-1', 'MARIA DIAZ', 'no contesta', 'maria@mail.cl', '88888888', 'DESERTOR'],
  ];
}

async function buildFile(sheetName: string): Promise<File> {
  const ws = XLSX.utils.aoa_to_sheet(buildSheetRows());
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  const bytes = new Uint8Array(buf);
  const file = new File([bytes], `${sheetName}.xlsx`);
  const f = file as unknown as File & { arrayBuffer: () => Promise<ArrayBuffer> };
  f.arrayBuffer = () => Promise.resolve(bytes.buffer);
  return f;
}

describe('parseStudentsFromAttendanceFile', () => {
  beforeEach(() => {});

  it('parses students from an exact "Lista" sheet', async () => {
    const file = await buildFile('Lista');
    const result = await parseStudentsFromAttendanceFile(file, 'coh-test');
    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
    expect(result.data[0].fullName).toBe('JUAN PEREZ');
    expect(result.data[0].cohortId).toBe('coh-test');
  });

  it('parses students from an accented "Nómina" sheet', async () => {
    const file = await buildFile('Nómina');
    const result = await parseStudentsFromAttendanceFile(file, 'coh-test');
    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
    expect(result.data[0].email).toBe('juan@mail.cl');
  });

  it('maps status/tags from observations', async () => {
    const file = await buildFile('Lista');
    const result = await parseStudentsFromAttendanceFile(file, 'coh-test');
    const maria = result.data.find(s => s.email === 'maria@mail.cl');
    expect(maria?.status).toBe('dropout');
    expect(maria?.tags).toEqual(expect.arrayContaining(['Desertor']));
    expect(maria?.tags).toEqual(expect.arrayContaining(['No contesta']));
  });

  it('marks REEMPLAZO students as replacement status', async () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ['RTD-x', 'PROG'],
      HEADERS,
      ['12.345.678-9', 'JUAN PEREZ', '', 'juan@mail.cl', '99999999', 'REEMPLAZO 29/05'],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Lista');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    const bytes = new Uint8Array(buf);
    const file = new File([bytes], 'Lista.xlsx');
    const f = file as unknown as File & { arrayBuffer: () => Promise<ArrayBuffer> };
    f.arrayBuffer = () => Promise.resolve(bytes.buffer);

    const result = await parseStudentsFromAttendanceFile(f, 'coh-test');
    expect(result.data[0].status).toBe('replacement');
    expect(result.data[0].tags).toEqual(expect.arrayContaining(['Reemplazo']));
  });
});