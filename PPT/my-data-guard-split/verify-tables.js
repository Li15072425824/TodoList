const fs = require('fs');
const path = require('path');

// Load DGTable
const dgTableCode = fs.readFileSync('/Users/lixing/WorkRep/TodoList/PPT/my-data-guard-split/extras/js/dg-table.js', 'utf8');

// Create a mock window and global
global.window = {};
global.document = {};
eval(dgTableCode);
const DGTable = global.DGTable;

// Test all JSON files in src/jstables
const jsTablesDir = '/Users/lixing/WorkRep/TodoList/PPT/my-data-guard-split/src/jstables';
const files = fs.readdirSync(jsTablesDir).filter(f => f.endsWith('.json'));

console.log('Verifying table specs...\n');

const results = [];

for (const file of files) {
  const filePath = path.join(jsTablesDir, file);
  try {
    const spec = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const html = DGTable.head(spec);
    results.push({ file, status: 'OK', outputLength: html.length });
    console.log(`✓ ${file}: Success (${html.length} chars)`);
  } catch (error) {
    results.push({ file, status: 'FAILED', error: error.message });
    console.log(`✗ ${file}: Failed - ${error.message}`);
  }
}

console.log('\n=== Summary ===');
const ok = results.filter(r => r.status === 'OK').length;
const failed = results.length - ok;
console.log(`Total: ${results.length}, Passed: ${ok}, Failed: ${failed}`);

// Save results to file
fs.writeFileSync('/Users/lixing/WorkRep/TodoList/PPT/my-data-guard-split/verify-results.json', JSON.stringify(results, null, 2));
