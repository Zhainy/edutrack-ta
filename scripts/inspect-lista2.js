const { createRequire } = await import('module');
const { readFileSync, writeFileSync } = await import('fs');
const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

const filePath = './data/private/RTD-24-01-06-0021-4-Asistencia.xlsx';
const lines = [];

function log(msg) {
  lines.push(String(msg));
}

try {
  log(`Inspecting: ${filePath}`);

  const buffer = readFileSync(filePath);
  const workbook = XLSX.read(buffer, { type: 'buffer' });

  log('Sheet names: ' + JSON.stringify(workbook.SheetNames));

  // Use the same logic as findStudentSheetName
  function normalizeSheetName(name) {
    return name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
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

  const sheet = workbook.Sheets[selectedSheet];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });

  log(`Total rows in "${selectedSheet}": ${rawRows.length}`);
  log('');
  log('=== ALL ROWS ===');
  for (let i = 0; i < rawRows.length; i++) {
    log(`Row ${i}: ${JSON.stringify(rawRows[i])}`);
  }

  log('');
  log('=== SEARCHING FOR MISSING STUDENTS ===');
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

  log('=== DONE ===');
} catch (err) {
  log('ERROR: ' + err.message);
  log(err.stack);
}

writeFileSync('/tmp/xlsx-inspect-output.txt', lines.join('\n'), 'utf8');
