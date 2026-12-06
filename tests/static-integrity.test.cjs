const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

test('all eight business modules remain mapped to database tables', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  for (const name of ['katalog','vendor','penawaran','po','ops','sj','uang','pajak']) {
    assert.match(server, new RegExp(`\\b${name}: \\{`));
  }
});

test('public API keeps write protections and admin-only reset', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  assert.match(server, /writeLimiter/);
  assert.match(server, /Batas 1.000 data per modul/);
  assert.match(server, /requireAdmin/);
  assert.match(server, /DEMO_RESET_ENABLED/);
  assert.match(server, /Penghapusan dinonaktifkan pada mode demo publik/);
});

test('schema contains the activity table and query indexes', () => {
  const schema = fs.readFileSync(path.join(root, 'schema.sql'), 'utf8');
  assert.match(schema, /CREATE TABLE IF NOT EXISTS demo_activity/i);
  assert.match(schema, /idx_po_status/);
  assert.match(schema, /idx_demo_activity_created/);
});

test('deployment secrets are excluded from git', () => {
  const ignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
  assert.match(ignore, /^\.env$/m);
  assert.match(ignore, /node_modules/);
});


test('public vendor create/update responses are restricted to public columns', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  assert.match(server, /const returnCols = req\.params\.table === 'vendor' \? cfg\.publicCols : cfg\.cols/);
  assert.match(server, /RETURNING \$\{returnCols\.map/);
});

test('NusaProcure demo includes guided public presentation experience', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const guide = fs.readFileSync(path.join(root, 'experience.js'), 'utf8');
  assert.match(html, /NusaProcure One/);
  assert.match(html, /experience\.css/);
  assert.match(guide, /Panduan demonstrasi/);
  assert.match(guide, /Lingkungan demonstrasi bersama/);
  assert.match(guide, /Invoice &amp; Tagihan/);
});

test('generated reporting includes PDF and spreadsheet-friendly CSV output', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /exportRekapCSV\(\)/);
  assert.match(app, /NusaProcure_Rekap_Pengadaan_/);
  assert.match(app, /NUSAPROCURE SOLUTIONS/);
});


test('shared-data editing uses stable record identity and guards auto-sync re-render', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /async update\(key, index, row, recordId = null\)/);
  assert.match(app, /State\.editRecordId = editData\.id/);
  assert.match(app, /if \(!editingNow && !detailNow && this\.pendingRender && State\.activeModule\)/);
  assert.match(app, /lastRefreshChanged/);
});

test('server hides markdown and SQL documentation from static serving', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  assert.match(server, /endsWith\('\.md'\)/);
  assert.match(server, /endsWith\('\.sql'\)/);
});
