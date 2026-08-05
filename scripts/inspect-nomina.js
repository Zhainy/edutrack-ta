import { createRequire } from 'module';
import { readFileSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

const filePath = 'data/private/Nómina RTD-24-01-06-0021-4.xlsx';
const outputPath = '/tmp/nomina-inspect.txt';

const workbook = XLSX.readFile(filePath);
let output = '';

output += `=== File: ${filePath} ===\n`;
output += `Sheet names: ${JSON.stringify(workbook.SheetNames)}\n\n`;

for (const sheetName of workbook.SheetNames) {
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  output += `--- Sheet: "${sheetName}" ---\n`;
  output += `Total rows: ${rows.length}\n\n`;

  const maxRows = Math.min(rows.length, 35);
  for (let i = 0; i < maxRows; i++) {
    output += `Row ${i}: ${JSON.stringify(rows[i])}\n`;
  }
  output += '\n';
}

writeFileSync(outputPath, output, 'utf-8');
console.log(`Output written to ${outputPath}`);
