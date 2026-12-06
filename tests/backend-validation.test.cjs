const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const numeric = source.match(/const NUMERIC_FIELDS = new Set\([\s\S]*?\);/)[0];
const dates = source.match(/const DATE_FIELDS = new Set\([\s\S]*?\);/)[0];
const enums = source.match(/const ENUMS = \{[\s\S]*?\n\};/)[0];
const start = source.indexOf('function cleanRecord');
const end = source.indexOf('function clientIpHash');
const context = {};
vm.runInNewContext(`${numeric}\n${dates}\n${enums}\n${source.slice(start, end)}\nglobalThis.validateRecord = cleanRecord;\nglobalThis.deriveMarginTest = deriveMargin;`, context);
const validateRecord = context.validateRecord;
const deriveMargin = context.deriveMarginTest;
const cfg = { pk:'id', required:['id','nama'] };

test('server validator requires primary business fields on create', () => {
  assert.throws(() => validateRecord({ id:'PRD-1' }, ['id','nama'], cfg, true), /nama wajib diisi/);
});

test('server validator normalizes numeric strings and preserves ordinary text', () => {
  const result = validateRecord({ id:'PRD-1', nama:'R&D <Demo>', harga_beli:'1250000.00', stok:'12' }, ['id','nama','harga_beli','stok'], cfg, true);
  assert.equal(result.harga_beli, 1250000);
  assert.equal(result.stok, 12);
  assert.equal(result.nama, 'R&D <Demo>');
});

test('server validator rejects invalid dates, fractional stock, and unknown columns', () => {
  assert.throws(() => validateRecord({ id:'PRD-1', nama:'Demo', tgl_buat:'2026-02-31' }, ['id','nama','tgl_buat'], cfg, true), /Format tanggal/);
  assert.throws(() => validateRecord({ id:'PRD-1', nama:'Demo', stok:'1.5' }, ['id','nama','stok'], cfg, true), /bilangan bulat/);
  assert.throws(() => validateRecord({ id:'PRD-1', nama:'Demo', admin:true }, ['id','nama'], cfg, true), /tidak diizinkan/);
});

test('backend derives margin fields instead of trusting public input', () => {
  const result = deriveMargin({ selisih_gross:1000000, operasional:100000, admin_bank:5000, pph:50000, nilai_pembayaran:5000000, margin_bersih:1, pct_margin:1 });
  assert.equal(result.margin_bersih, 845000);
  assert.equal(result.pct_margin, 0.169);
});

test('server validator rejects malformed email addresses', () => {
  assert.throws(() => validateRecord({ id:'VND-1', nama:'Vendor Demo', email:'not-an-email' }, ['id','nama','email'], cfg, true), /Format email/);
});
