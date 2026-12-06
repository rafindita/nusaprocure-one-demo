/**
 * NusaProcure One v6.0 — Public Demo API
 * PostgreSQL-backed demo deployment. Never use with production data.
 */
'use strict';

const express = require('express');
const { Pool } = require('pg');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const app = express();
const PORT = Number(process.env.PORT || 3000);
// In Netlify Server, bundled code lives under netlify/server while runtime
// assets are included at the project root. Locally, both live in the repo root.
const APP_ROOT = fs.existsSync(path.join(__dirname, 'index.html'))
  ? __dirname
  : path.resolve(__dirname, '../..');
const DATABASE_URL = process.env.DATABASE_URL;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_TOKEN_SECRET = process.env.ADMIN_TOKEN_SECRET;
const DEMO_RESET_ENABLED = process.env.DEMO_RESET_ENABLED === 'true';

if (!DATABASE_URL) throw new Error('DATABASE_URL wajib diatur.');
if (!ADMIN_USERNAME || !ADMIN_PASSWORD || !ADMIN_TOKEN_SECRET || ADMIN_TOKEN_SECRET.length < 32) {
  throw new Error('ADMIN_USERNAME, ADMIN_PASSWORD, dan ADMIN_TOKEN_SECRET (minimal 32 karakter) wajib diatur.');
}
if (ADMIN_PASSWORD.length < 16) throw new Error('ADMIN_PASSWORD minimal 16 karakter.');

const sslConfig = (() => {
  if (process.env.PGSSLMODE === 'disable') return false;

  const certPath = process.env.PGSSLROOTCERT;

  if (!certPath) {
    throw new Error('PGSSLROOTCERT wajib diatur untuk koneksi PostgreSQL yang aman.');
  }

  const absoluteCertPath = path.resolve(APP_ROOT, certPath);

  if (!fs.existsSync(absoluteCertPath)) {
    throw new Error(`Sertifikat SSL tidak ditemukan: ${absoluteCertPath}`);
  }

  return {
    ca: fs.readFileSync(absoluteCertPath, 'utf8'),
    rejectUnauthorized: true
  };
})();

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: sslConfig,
  max: Number(process.env.PG_POOL_MAX || 5),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  statement_timeout: 15000,
  query_timeout: 20000
});
pool.on('error', err => console.error('[postgres] idle client error:', err.message));

const TABLES = {
  katalog: { sql:'katalog', pk:'id', cols:['id','nama','kategori','harga_beli','harga_jual','stok','satuan','vendor','status','keterangan'], required:['id','nama'] },
  vendor: { sql:'vendor', pk:'id', cols:['id','nama','kontak','email','alamat','kategori','status','rekening','npwp'], publicCols:['id','nama','kontak','email','alamat','kategori','status'], required:['id','nama'] },
  penawaran: { sql:'penawaran', pk:'id', cols:['id','klien','deskripsi','nilai','tgl_buat','status_kanban'], required:['id','klien'] },
  po: { sql:'po', pk:'no_po', cols:['no_po','no_inv','tgl_po','tgl_tagihan','klien','nilai_po','nilai_tagihan','nilai_pembayaran','nilai_order','selisih','tgl_pembayaran','tgl_byr_order','no_inv_order','status','platform'], required:['no_po','klien'] },
  ops: { sql:'operasional', pk:'id', cols:['id','no_po_ref','operasional','admin_bank','tgl_byr_order','keterangan','status'], required:[] },
  sj: { sql:'surat_jalan', pk:'no_do', cols:['no_do','no_po_ref','tgl_kirim','ekspedisi','pengirim','penerima','kondisi','foto','status'], required:['no_do'] },
  uang: { sql:'keuangan_margin', pk:'id', cols:['id','no_inv_ref','no_po_ref','tgl_pembayaran','nilai_pembayaran','selisih_gross','operasional','admin_bank','pph','margin_bersih','pct_margin'], required:[] },
  pajak: { sql:'pajak', pk:'id', cols:['id','no_po_ref','tgl_transaksi','ppn_keluar','ppn_masuk','ppn_bayar','pph','jenis_tagihan','tgl_byr_pajak','status'], required:[] }
};
const NUMERIC_FIELDS = new Set(['harga_beli','harga_jual','stok','nilai','nilai_po','nilai_tagihan','nilai_pembayaran','nilai_order','selisih','operasional','admin_bank','selisih_gross','pph','margin_bersih','pct_margin','ppn_keluar','ppn_masuk','ppn_bayar']);
const DATE_FIELDS = new Set(['tgl_buat','tgl_po','tgl_tagihan','tgl_pembayaran','tgl_byr_order','tgl_kirim','tgl_transaksi','tgl_byr_pajak']);
const ENUMS = {
  status: new Set(['Aktif','Tidak Aktif','Approved','Pending','Selesai','Batal','Delivered','Dikirim','Lunas','Completed','Lengkap']),
  status_kanban: new Set(['Draft Penawaran','Terkirim ke Klien','Negosiasi Harga','PO Masuk / Diterima']),
  platform: new Set(['E-Katalog','Inaproc','Langsung'])
};

app.disable('x-powered-by');
// Render terminates TLS and forwards one trusted proxy hop.
app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com'],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com', 'data:'],
      imgSrc: ["'self'", 'data:'], connectSrc: ["'self'"], objectSrc: ["'none'"],
      baseUri: ["'self'"], frameAncestors: ["'none'"], upgradeInsecureRequests: []
    }
  },
  crossOriginEmbedderPolicy: false
}));
app.use(express.json({ limit: '64kb', strict: true }));

const apiLimiter = rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false });
const writeLimiter = rateLimit({ windowMs: 10 * 60_000, limit: 90, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Batas aktivitas perubahan data demo tercapai. Coba kembali beberapa menit lagi.' } });
const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan login. Coba kembali 15 menit lagi.' } });
app.use('/api/', apiLimiter);
app.use('/api/admin/login', loginLimiter);

function safeEqual(a, b) {
  const aa = Buffer.from(String(a ?? ''));
  const bb = Buffer.from(String(b ?? ''));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', ADMIN_TOKEN_SECRET).update(body).digest('base64url');
  return `${body}.${signature}`;
}
function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token || token.length > 4096 || !token.includes('.')) return res.status(401).json({ error:'Autentikasi administrator diperlukan.' });
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra) return res.status(401).json({ error:'Token tidak valid.' });
  const expected = crypto.createHmac('sha256', ADMIN_TOKEN_SECRET).update(body).digest('base64url');
  if (!safeEqual(signature, expected)) return res.status(401).json({ error:'Token tidak valid.' });
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.role !== 'admin' || payload.username !== ADMIN_USERNAME || !Number.isFinite(payload.exp) || payload.exp <= Date.now()) {
      return res.status(401).json({ error:'Sesi administrator kedaluwarsa.' });
    }
    req.admin = payload;
    next();
  } catch { return res.status(401).json({ error:'Token tidak valid.' }); }
}
function cleanRecord(body, allowed, cfg, creating) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Format data tidak valid.');
  const entries = Object.entries(body);
  if (!entries.length) throw new Error('Tidak ada data yang dikirim.');
  const pk = cfg.pk;
  for (const [key] of entries) {
    if (!allowed.includes(key) || (!creating && key === pk)) throw new Error(`Kolom ${key} tidak diizinkan.`);
  }
  const out = {};
  for (const [key, raw] of entries) {
    if (raw === undefined) continue;
    if (raw === null || raw === '') { out[key] = null; continue; }
    if (NUMERIC_FIELDS.has(key)) {
      const n = typeof raw === 'number' ? raw : Number(String(raw).replace(/,/g, ''));
      if (!Number.isFinite(n) || Math.abs(n) > 1e15) throw new Error(`Nilai ${key} harus berupa angka yang valid.`);
      if (key === 'stok' && !Number.isInteger(n)) throw new Error('Stok harus berupa bilangan bulat.');
      out[key] = n;
      continue;
    }
    if (DATE_FIELDS.has(key)) {
      if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(Date.parse(`${raw}T00:00:00Z`)) || new Date(`${raw}T00:00:00Z`).toISOString().slice(0,10) !== raw) {
        throw new Error(`Format tanggal ${key} tidak valid.`);
      }
      out[key] = raw;
      continue;
    }
    if (typeof raw !== 'string' && typeof raw !== 'boolean') throw new Error(`Tipe data ${key} tidak valid.`);
    const value = String(raw).trim();
    if (key === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error('Format email tidak valid.');
    if (value.length > (key === 'deskripsi' || key === 'keterangan' || key === 'alamat' ? 3000 : 255)) throw new Error(`Panjang ${key} melebihi batas.`);
    if (ENUMS[key] && !ENUMS[key].has(value)) throw new Error(`Pilihan ${key} tidak valid.`);
    out[key] = value;
  }
  for (const field of cfg.required) {
    if ((creating || Object.prototype.hasOwnProperty.call(out, field)) && !String(out[field] ?? '').trim()) {
      throw new Error(`${field} wajib diisi.`);
    }
  }
  return out;
}
function deriveMargin(record) {
  const gross = Number(record.selisih_gross || 0);
  const operating = Number(record.operasional || 0);
  const bank = Number(record.admin_bank || 0);
  const pph = Number(record.pph || 0);
  const payment = Number(record.nilai_pembayaran || 0);
  const margin = Math.round((gross - operating - bank - pph) * 100) / 100;
  return { ...record, margin_bersih: margin, pct_margin: payment ? Number((margin / payment).toFixed(6)) : 0 };
}
function clientIpHash(req) {
  const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
  return crypto.createHash('sha256').update(ip + ADMIN_TOKEN_SECRET).digest('hex');
}
async function audit(db, action, tableName, recordRef, req, actor='public-demo') {
  await db.query(
    'INSERT INTO demo_activity(action, table_name, record_ref, actor, ip_hash) VALUES($1,$2,$3,$4,$5)',
    [action, tableName || null, recordRef || null, actor, clientIpHash(req)]
  );
}
async function transaction(work) {
  const client = await pool.connect();
  try { await client.query('BEGIN'); const value = await work(client); await client.query('COMMIT'); return value; }
  catch (err) { await client.query('ROLLBACK').catch(()=>{}); throw err; }
  finally { client.release(); }
}
function errorMessage(err, fallback='Permintaan tidak dapat diproses.') {
  if (err.code === '23505') return 'ID atau nomor dokumen sudah digunakan.';
  if (err.code === '23503') return 'Referensi data tidak ditemukan atau masih digunakan.';
  if (err.code === '23514') return 'Data tidak memenuhi aturan validasi.';
  return err.message && !err.code ? err.message : fallback;
}

// Do not expose source, database scripts, deployment notes, or environment templates.
app.use((req, res, next) => {
  const blocked = new Set(['/server.js','/schema.sql','/seed.sql','/.env.example','/package.json','/render.yaml','/README.md','/DEPLOYMENT_ID.md']);
  if (blocked.has(req.path) || req.path.startsWith('/tests/') || req.path.toLowerCase().endsWith('.md') || req.path.toLowerCase().endsWith('.sql')) return res.status(404).send('Not found');
  next();
});
app.use(express.static(APP_ROOT, {
  index:'index.html', dotfiles:'deny', etag:true, maxAge:0,
  setHeaders(res, filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.html') res.setHeader('Cache-Control', 'no-store');
    else if (['.js','.css'].includes(ext)) res.setHeader('Cache-Control', 'public, max-age=300');
  }
}));

app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.set('Cache-Control','no-store').json({ status:'ok', database:'connected' }); }
  catch { res.status(503).json({ status:'error', database:'unavailable' }); }
});
app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!safeEqual(username || '', ADMIN_USERNAME) || !safeEqual(password || '', ADMIN_PASSWORD)) {
    await audit(pool, 'login_failed', null, null, req, 'unknown').catch(()=>{});
    return res.status(401).json({ error:'Username atau password salah.' });
  }
  const token = sign({ role:'admin', username:ADMIN_USERNAME, exp:Date.now() + 4 * 60 * 60 * 1000 });
  await audit(pool, 'admin_login', null, null, req, 'admin').catch(err => console.error('[audit] login:', err.message));
  res.json({ token, expiresIn:14400, username:ADMIN_USERNAME });
});
app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    const entries = await Promise.all(Object.entries(TABLES).map(async ([key,cfg]) => {
      const result = await pool.query(`SELECT COUNT(*)::int AS count FROM ${cfg.sql}`);
      return [key, result.rows[0].count];
    }));
    const activity = await pool.query('SELECT id, action, table_name, record_ref, actor, created_at FROM demo_activity ORDER BY created_at DESC LIMIT 100');
    res.set('Cache-Control','no-store').json({ counts:Object.fromEntries(entries), activity:activity.rows, resetEnabled:DEMO_RESET_ENABLED });
  } catch { res.status(503).json({ error:'Data monitoring belum tersedia.' }); }
});
app.get('/api/admin/activities', requireAdmin, async (_req, res) => {
  try {
    const result = await pool.query('SELECT id, action, table_name, record_ref, actor, created_at FROM demo_activity ORDER BY created_at DESC LIMIT 250');
    res.set('Cache-Control','no-store').json({ activity:result.rows });
  } catch { res.status(503).json({ error:'Log aktivitas belum tersedia.' }); }
});
app.post('/api/admin/reset-demo', requireAdmin, async (req, res) => {
  if (!DEMO_RESET_ENABLED) return res.status(403).json({ error:'Reset demo belum diaktifkan.' });
  if (req.body?.confirm !== 'RESET DEMO') return res.status(400).json({ error:'Konfirmasi reset tidak sesuai.' });
  try {
    await transaction(async client => {
      await client.query('TRUNCATE TABLE katalog, vendor, penawaran, po, operasional, surat_jalan, keuangan_margin, pajak RESTART IDENTITY CASCADE');
      const seed = fs.readFileSync(path.join(APP_ROOT, 'seed.sql'), 'utf8');
      await client.query(seed);
      await audit(client, 'demo_reset', null, null, req, 'admin');
    });
    res.json({ success:true, message:'Database demo berhasil dikembalikan ke data awal.' });
  } catch (err) { console.error('[reset]', err.message); res.status(500).json({ error:'Reset gagal. Data demo tidak diubah jika transaksi gagal.' }); }
});

app.get('/api/erp/sync-all', async (_req, res) => {
  try {
    const data = {};
    for (const [key,cfg] of Object.entries(TABLES)) {
      const cols = key === 'vendor' ? cfg.publicCols : cfg.cols;
      const result = await pool.query(`SELECT ${cols.map(c=>`"${c}"`).join(',')} FROM ${cfg.sql} ORDER BY "${cfg.pk}" DESC LIMIT 1000`);
      data[key] = result.rows;
    }
    res.set('Cache-Control','no-store').json({ data, syncedAt:new Date().toISOString() });
  } catch (err) { console.error('[sync]', err.message); res.status(503).json({ error:'Database demo belum siap atau sedang tidak tersedia.' }); }
});
app.post('/api/erp/:table/create', writeLimiter, async (req, res) => {
  const cfg = TABLES[req.params.table];
  if (!cfg) return res.status(404).json({ error:'Modul tidak ditemukan.' });
  try {
    const publicCols = req.params.table === 'vendor' ? cfg.publicCols : cfg.cols;
    const allowed = publicCols.filter(col => !(col === cfg.pk && ['ops','uang','pajak'].includes(req.params.table)));
    let row = cleanRecord(req.body, allowed, cfg, true);
    if (req.params.table === 'uang') row = deriveMargin(row);
    const keys = Object.keys(row);
    const inserted = await transaction(async client => {
      const countResult = await client.query(`SELECT COUNT(*)::int AS count FROM ${cfg.sql}`);
      if (countResult.rows[0].count >= 1000) throw new Error('Batas 1.000 data per modul pada lingkungan demo telah tercapai.');
      const returnCols = req.params.table === 'vendor' ? cfg.publicCols : cfg.cols;
      const sql = `INSERT INTO ${cfg.sql} (${keys.map(k=>`"${k}"`).join(',')}) VALUES (${keys.map((_,i)=>`$${i+1}`).join(',')}) RETURNING ${returnCols.map(c=>`"${c}"`).join(',')}`;
      const result = await client.query(sql, Object.values(row));
      const record = result.rows[0];
      await audit(client, 'create', cfg.sql, String(record[cfg.pk]), req);
      return record;
    });
    res.status(201).json({ success:true, data:inserted, message:'Data berhasil disimpan.' });
  } catch (err) { res.status(err.code ? 400 : 422).json({ error:errorMessage(err, 'Data gagal disimpan.') }); }
});
app.put('/api/erp/:table/update/:id', writeLimiter, async (req, res) => {
  const cfg = TABLES[req.params.table];
  if (!cfg) return res.status(404).json({ error:'Modul tidak ditemukan.' });
  try {
    const publicCols = req.params.table === 'vendor' ? cfg.publicCols : cfg.cols;
    const allowed = publicCols.filter(col => col !== cfg.pk);
    const inputRow = cleanRecord(req.body, allowed, cfg, false);
    if (!Object.keys(inputRow).length) return res.status(400).json({ error:'Tidak ada kolom untuk diperbarui.' });
    const updated = await transaction(async client => {
      let row = inputRow;
      if (req.params.table === 'uang') {
        const currentResult = await client.query(`SELECT ${cfg.cols.map(c=>`\"${c}\"`).join(',')} FROM ${cfg.sql} WHERE \"${cfg.pk}\"=$1 FOR UPDATE`, [req.params.id]);
        if (!currentResult.rowCount) { const e = new Error('Data tidak ditemukan.'); e.status = 404; throw e; }
        const merged = { ...currentResult.rows[0], ...inputRow };
        const calculated = deriveMargin(merged);
        row = { ...inputRow, margin_bersih:calculated.margin_bersih, pct_margin:calculated.pct_margin };
      }
      const keys = Object.keys(row);
      const values = [...Object.values(row), req.params.id];
      const returnCols = req.params.table === 'vendor' ? cfg.publicCols : cfg.cols;
      const sql = `UPDATE ${cfg.sql} SET ${keys.map((k,i)=>`\"${k}\"=$${i+1}`).join(',')} WHERE \"${cfg.pk}\"=$${values.length} RETURNING ${returnCols.map(c=>`\"${c}\"`).join(',')}`;
      const result = await client.query(sql, values);
      if (!result.rowCount) { const e = new Error('Data tidak ditemukan.'); e.status = 404; throw e; }
      await audit(client, 'update', cfg.sql, String(req.params.id), req);
      return result.rows[0];
    });
    res.json({ success:true, data:updated, message:'Data berhasil diperbarui.' });
  } catch (err) { res.status(err.status || (err.code ? 400 : 422)).json({ error:errorMessage(err, 'Data gagal diperbarui.') }); }
});
app.delete('/api/erp/:table/delete/:id', (_req, res) => res.status(403).json({ error:'Penghapusan dinonaktifkan pada mode demo publik.' }));
app.delete('/api/admin/erp/:table/delete/:id', requireAdmin, writeLimiter, async (req, res) => {
  const cfg = TABLES[req.params.table];
  if (!cfg) return res.status(404).json({ error:'Modul tidak ditemukan.' });
  try {
    await transaction(async client => {
      const result = await client.query(`DELETE FROM ${cfg.sql} WHERE "${cfg.pk}"=$1 RETURNING "${cfg.pk}"`, [req.params.id]);
      if (!result.rowCount) { const e = new Error('Data tidak ditemukan.'); e.status = 404; throw e; }
      await audit(client, 'delete', cfg.sql, String(req.params.id), req, 'admin');
    });
    res.json({ success:true });
  } catch (err) { res.status(err.status || 500).json({ error:errorMessage(err, 'Data gagal dihapus.') }); }
});

app.get('/admin', (_req, res) => { res.set('Cache-Control','no-store'); res.sendFile(path.join(APP_ROOT, 'admin.html')); });
app.get(/.*/, (req, res) => req.path.startsWith('/api/') ? res.status(404).json({ error:'API route tidak ditemukan.' }) : res.sendFile(path.join(__dirname, 'index.html')));
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error:'Ukuran data melebihi batas 64 KB.' });
  if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({ error:'Format JSON tidak valid.' });
  console.error('[server]', err.message);
  res.status(500).json({ error:'Terjadi kesalahan pada server.' });
});

module.exports = app;

// Local development uses a standalone Express listener. Netlify imports the
// exported app and starts it through its own server runtime.
if (require.main === module) {
  const server = app.listen(PORT, () => console.log(`NusaProcure public demo berjalan pada port ${PORT}`));
  function shutdown(signal) {
    console.log(`[server] ${signal}: shutting down`);
    server.close(() => pool.end().finally(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10000).unref();
  }
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
