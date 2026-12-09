const fs = require('fs');
const path = require('path');

// Load DGTable
const dgTableCode = fs.readFileSync('/Users/lixing/WorkRep/TodoList/PPT/my-data-guard-split/extras/js/dg-table.js', 'utf8');

// Create a context
const context = {
  module: {},
  exports: {},
  window: {},
  document: {}
};

// Run the DGTable code
const code = dgTableCode.replace('(global)', '(window)');
eval(code);

// Extract DGTable from window
const DGTable = window.DGTable;

// Test all JSON files in src/jstables
const jsTablesDir = '/Users/lixing/WorkRep/TodoList/PPT/my-data-guard-split/src/jstables';
const files = fs.readdirSync(jsTablesDir).filter(f => f.endsWith('.json'));

console.log('Verifying table specs with DGTable.head()...\n');

const results = [];

for (const file of files) {
  const filePath = path.join(jsTablesDir, file);
  try {
    const spec = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const html = DGTable.head(spec);
    results.push({ file, status: 'PASS', output: html.substring(0, 100) + '...' });
    console.log(`✓ ${file}`);
  } catch (error) {
    results.push({ file, status: 'FAIL', error: error.message });
    console.log(`✗ ${file}: ${error.message}`);
  }
}

console.log('\n=== Results Summary ===');
console.log(`Total files: ${results.length}`);
console.log(`Passed: ${results.filter(r => r.status === 'PASS').length}`);
console.log(`Failed: ${results.filter(r => r.status === 'FAIL').length}`);

// List all file paths
console.log('\n=== Generated Files ===');
files.forEach(f => {
  console.log(`- src/jstables/${f}`);
});
