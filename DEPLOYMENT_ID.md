# Panduan Deployment NusaProcure One v6.0

## Identitas dan ruang lingkup
- Perusahaan demo fiktif: **NusaProcure Solutions**.
- Aplikasi: **NusaProcure One**.
- Cakupan: katalog, vendor, pipeline penawaran, purchase order, pengiriman, invoice overview, keuangan/margin, operasional, pajak, dan pelaporan.
- Brand merupakan nama kerja dan belum dianggap sebagai nama badan hukum atau merek terdaftar.

## Arsitektur
- Frontend + API: Node.js/Express pada Render Web Service.
- Database: PostgreSQL pada project Supabase khusus demo.
- Source control: GitHub repository.
- Mode akses: publik tanpa login, database demo bersama, panel admin terpisah di `/admin`.

## 1. Siapkan Supabase
1. Buat project baru khusus demo. Jangan gunakan database produksi.
2. Pilih region terdekat yang tersedia (Singapore dapat dipilih bila tersedia).
3. Buka SQL Editor.
4. Jalankan seluruh `schema.sql` satu kali.
5. Jalankan seluruh `seed.sql` satu kali.
6. Verifikasi delapan tabel utama dan `demo_activity` telah terbentuk serta berisi data simulasi.
7. Ambil PostgreSQL connection string dari Project Settings / Database. Simpan sebagai secret; jangan kirim ke chat atau commit ke Git.

## 2. Siapkan GitHub
1. Buat repository baru. Private disarankan selama tahap konfigurasi.
2. Upload isi folder `nusaprocure-one`.
3. Jangan upload `.env`, `node_modules`, database SQLite, backup, atau data asli.
4. Pastikan `.gitignore` tetap aktif.

## 3. Deploy Render
1. Buat Web Service dan hubungkan repository.
2. Build command: `npm install`.
3. Start command: `npm start`.
4. Tambahkan environment variables berikut:
   - `DATABASE_URL` = connection string Supabase
   - `PGSSLMODE` = `require`
   - `ADMIN_USERNAME` = username admin unik
   - `ADMIN_PASSWORD` = password acak minimal 16 karakter
   - `ADMIN_TOKEN_SECRET` = secret acak minimal 32 karakter (gunakan `openssl rand -base64 48`)
   - `DEMO_RESET_ENABLED` = `false`
   - `PG_POOL_MAX` = `5` (opsional)
5. Deploy dan tunggu status Live.

## 4. Smoke test setelah deploy
1. Buka `https://DOMAIN-RENDER/`.
2. Buka `https://DOMAIN-RENDER/api/health`; hasil yang diharapkan: `status=ok`, `database=connected`.
3. Buka `/admin`, login menggunakan credential yang disimpan di Render.
4. Coba tambah satu data dummy dari halaman publik.
5. Buka halaman yang sama di browser lain dan pastikan data baru muncul setelah sinkronisasi (maksimal sekitar 30 detik atau setelah refresh).
6. Coba edit data, refresh, dan pastikan perubahan tetap ada.
7. Pastikan penghapusan publik ditolak.
8. Uji PDF dan semua modul pada desktop serta mobile.

## 5. Reset database demo
- Default `DEMO_RESET_ENABLED=false`; jangan aktifkan sebelum seed dan skema diverifikasi.
- Untuk mengaktifkan reset, ubah environment variable menjadi `true` di Render.
- Login admin, pilih reset, lalu ketik `RESET DEMO` pada prompt konfirmasi.
- Reset menghapus perubahan publik dan mengisi ulang seed. Tindakan ini tidak dapat dibatalkan.
- Matikan kembali reset setelah digunakan dengan mengatur `DEMO_RESET_ENABLED=false`.

## Keamanan dan batasan
- Semua data adalah simulasi. Jangan masukkan nama, nomor rekening, NPWP, kontak, invoice, atau transaksi asli.
- Pengunjung dapat membaca, menambah, dan mengubah data bersama. Penghapusan publik diblokir; perubahan pengunjung lain tetap terlihat.
- API umum dibatasi 300 request per menit; penulisan publik dibatasi 90 request per 10 menit per IP; login admin dibatasi 8 percobaan per 15 menit; setiap modul maksimal 1.000 rekaman.
- Admin token berlaku 4 jam dan disimpan di sessionStorage browser admin.
- Field rekening dan NPWP vendor tidak dikirim ke endpoint publik.
- Akses file source code, SQL, konfigurasi, dan catatan deployment diblokir dari static server.
- Paket ini tidak menyediakan backup otomatis. Lakukan ekspor/backup database sebelum reset atau perubahan skema.
- Render Free dapat mengalami sleep/cold start. Supabase Free memiliki kuota dan kebijakan jeda project.
- Rate limiting dasar bukan perlindungan anti-bot penuh. Untuk publikasi luas, pertimbangkan WAF, monitoring, backup otomatis, dan paket hosting/database berbayar.
- Prototype ini bukan sistem produksi dan tidak boleh dipakai untuk transaksi atau penyimpanan data pribadi.

## Validasi yang wajib dilakukan pemilik
Pemeriksaan sintaks dan struktur ZIP bukan pengganti uji integrasi. PostgreSQL nyata, semua operasi CRUD, concurrency dua hingga lima browser, PDF, browser mobile, reset, dan deployment harus diuji sebelum link dipromosikan.
