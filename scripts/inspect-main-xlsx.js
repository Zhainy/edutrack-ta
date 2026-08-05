import { createRequire } from 'module';
import { readFileSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

const filePath = './data/private/RTD-24-01-06-0021-4.xlsx';
const lines = [];
function log(msg) { lines.push(String(msg)); }

log(`=== Inspecting: ${filePath} ===`);
const buffer = readFileSync(filePath);
const workbook = XLSX.read(buffer, { type: 'buffer' });

log('Sheet names: ' + JSON.stringify(workbook.SheetNames));

for (const sheetName of workbook.SheetNames) {
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });
  log(`\n=== Sheet "${sheetName}" (${rows.length} rows) ===`);
  // Print first 30 rows
  for (let i = 0; i < Math.min(35, rows.length); i++) {
    log(`Row ${i}: ${JSON.stringify(rows[i])}`);
  }
}

// Search for missing students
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
        }
      }
    }
  }
}

writeFileSync('/tmp/xlsx-inspect-main.txt', lines.join('\n'), 'utf8');
