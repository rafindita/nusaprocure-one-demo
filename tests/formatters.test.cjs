const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const prefix = source.slice(0, source.indexOf('const API_CONFIG'));
const context = {};
vm.runInNewContext(`${prefix}\nglobalThis.__helpers = { fmt, escapeHTML, num, sumBy, calcNetMargin };`, context);
const { fmt, escapeHTML, num, sumBy, calcNetMargin } = context.__helpers;

test('format PostgreSQL numeric string as Indonesian Rupiah without losing decimal scale', () => {
  assert.equal(fmt.money('95106000.00'), 'Rp 95.106.000');
  assert.equal(fmt.money('25000000.00'), 'Rp 25.000.000');
});

test('parse Indonesian formatted currency for table sorting', () => {
  assert.equal(fmt.rawMoney('Rp 1.234.567'), 1234567);
  assert.equal(fmt.rawMoney('Rp 1.234.567,89'), 1234567.89);
});

test('sum numeric database strings rather than concatenating them', () => {
  assert.equal(sumBy([{v:'10.25'},{v:'20.50'},{v:null}], 'v'), 30.75);
  assert.equal(num('4.5'), 4.5);
});

test('escape user-controlled text before inserting into HTML templates', () => {
  assert.equal(escapeHTML('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(escapeHTML('R&D "Demo"'), 'R&amp;D &quot;Demo&quot;');
});

test('calculate net margin and margin percentage from gross margin and deductions', () => {
  const result = calcNetMargin({ selisih_gross:1000000, operasional:100000, admin_bank:5000, pph:50000, nilai_pembayaran:5000000 });
  assert.equal(result.margin_bersih, 845000);
  assert.equal(result.pct_margin, 0.169);
});
