import { createRequire } from 'module';
import { readFileSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

const filePath = './data/private/RTD-24-01-06-0021-4-Asistencia.xlsx';
const lines = [];
function log(msg) { lines.push(String(msg)); }

const buffer = readFileSync(filePath);
const workbook = XLSX.read(buffer, { type: 'buffer' });

const sheet = workbook.Sheets['Lista'];

// Check merges
log('=== MERGED CELLS ===');
log(JSON.stringify(sheet['!merges'] || 'none'));

// Check sheet range
log('\n=== SHEET RANGE ===');
log(sheet['!ref']);

// Directly read cells for rows that have the 4 missing students
// Row indices in the sheet (0-based): 6 (Eugenio), 9 (Giovanni), 14 (Johanna), 24 (Nayaret)
const checkRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 24, 28, 29];
log('\n=== CELL-LEVEL INSPECTION ===');
for (const row of checkRows) {
  log(`\nRow ${row}:`);
  for (let col = 0; col <= 5; col++) {
    const ref = XLSX.utils.encode_cell({ r: row, c: col });
    const cell = sheet[ref];
    if (cell) {
      log(`  ${ref}: type=${cell.t} v="${cell.v}" w="${cell.w || ''}" f="${cell.f || ''}"`);
    } else {
      log(`  ${ref}: <empty>`);
    }
  }
}

// Also check if there's row hiding
log('\n=== ROW INFO (hidden rows) ===');
const rowInfo = sheet['!rows'];
if (rowInfo) {
  for (let i = 0; i < Math.min(30, rowInfo.length); i++) {
    if (rowInfo[i]) {
      log(`Row ${i}: ${JSON.stringify(rowInfo[i])}`);
    }
  }
} else {
  log('No row info (no hidden rows)');
}

// Check column info
log('\n=== COLUMN INFO ===');
const colInfo = sheet['!cols'];
if (colInfo) {
  for (let i = 0; i < colInfo.length; i++) {
    if (colInfo[i]) {
      log(`Col ${i}: ${JSON.stringify(colInfo[i])}`);
    }
  }
} else {
  log('No column info');
}

writeFileSync('/tmp/xlsx-inspect-output2.txt', lines.join('\n'), 'utf8');
