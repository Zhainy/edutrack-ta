import { createRequire } from 'module';
import { readFileSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

const filePath = './data/private/RTD-24-01-06-0021-4-Asistencia.xlsx';
const output = [];

function log(msg) {
  output.push(msg);
  process.stdout.write(msg + '\n');
}

log(`\n=== Inspecting: ${filePath} ===\n`);

const buffer = readFileSync(filePath);
const workbook = XLSX.read(buffer, { type: 'buffer' });

log('Sheet names: ' + JSON.stringify(workbook.SheetNames));
log('');

// Use the same logic as findStudentSheetName
function normalizeSheetName(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function findStudentSheetName(sheetNames) {
  const exact = sheetNames.find(n => normalizeSheetName(n) === 'lista');
  if (exact) return exact;

  const loose = sheetNames.find(n =>
    ['lista', 'listado', 'nomina', 'alumno', 'estudiant'].some(k =>
      normalizeSheetName(n).includes(k)
    )
  );
  if (loose) return loose;

  return sheetNames[0];
}

const selectedSheet = findStudentSheetName(workbook.SheetNames);
log(`Selected sheet: "${selectedSheet}"`);
log('');

// Read the selected sheet
const sheet = workbook.Sheets[selectedSheet];
const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });

log(`Total rows in "${selectedSheet}": ${rawRows.length}`);
log('');

// Print ALL rows with their index
log('=== ALL ROWS ===');
for (let i = 0; i < rawRows.length; i++) {
  const row = rawRows[i];
  log(`Row ${i}: ${JSON.stringify(row)}`);
}

log('\n\n=== SEARCHING FOR MISSING STUDENTS ===');
const searchNames = ['Giovanni', 'Nayaret', 'Johanna', 'Eugenio'];

for (const sheetName of workbook.SheetNames) {
  const sh = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sh, { header: 1, defval: '', raw: false });
  
  for (const name of searchNames) {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      for (let col = 0; col < row.length; col++) {
        const cellValue = String(row[col] || '');
        if (cellValue.toLowerCase().includes(name.toLowerCase())) {
          log(`FOUND "${name}" in sheet "${sheetName}", row ${i}, col ${col}: "${cellValue}"`);
          log(`  Full row: ${JSON.stringify(row)}`);
        }
      }
    }
  }
}

log('\n=== DONE ===');

// Also write output to a file for inspection
writeFileSync('./scripts/inspect-output.txt', output.join('\n'));
log('Output also written to scripts/inspect-output.txt');
