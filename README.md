# NusaProcure One v6.0 — Procurement & Supply Operations Demo

Versi ini disiapkan untuk demonstrasi publik dengan database bersama. Seluruh data harus fiktif dan tidak boleh digunakan untuk transaksi nyata.

## Yang ditingkatkan
- Perbaikan parsing angka PostgreSQL, agregasi keuangan, dan perhitungan margin bersih otomatis di frontend serta backend.
- Sinkronisasi data bersama setiap 30 detik; sinkronisasi ditunda saat formulir atau panel detail sedang dibuka dan hanya me-render ulang halaman jika data benar-benar berubah.
- CRUD mengambil ulang data otoritatif dari server setelah perubahan.
- Validasi tipe angka/tanggal, batas panjang input, allowlist tabel/kolom, dan rate limit penulisan.
- Mutasi database dan audit log berjalan dalam satu transaksi.
- Kredensial admin wajib kuat; token admin bertenggat 4 jam.
- File sumber, SQL, dan konfigurasi deployment tidak disajikan sebagai aset publik.
- Indeks PostgreSQL untuk query status, referensi PO, tanggal, dan audit.
- PDF diberi penanda simulasi dan tidak menggunakan detail kontak/tanda tangan yang belum diverifikasi.
- UI diperhalus, lebih responsif, memiliki focus state dan reduced-motion support.

## Identitas produk
- Nama perusahaan demo: **NusaProcure Solutions** (identitas fiktif untuk demonstrasi).
- Nama aplikasi: **NusaProcure One**.
- Fokus: pengelolaan master produk dan vendor, penawaran, purchase order, pengiriman, tagihan, keuangan, pajak, dan pelaporan.
- Brand ini merupakan nama kerja; lakukan pemeriksaan merek dagang dan domain sebelum penggunaan komersial.

## Modul yang dipertahankan
Katalog, Vendor, Penawaran, Purchase Order, Surat Jalan, Keuangan/Margin, Operasional, Pajak, Tagihan, dan Rekap.

## Local run
1. Gunakan Node.js 20 atau lebih baru.
2. Jalankan `npm install`.
3. Salin `.env.example` menjadi `.env`, lalu isi connection string PostgreSQL dan kredensial admin yang kuat.
4. Jalankan `schema.sql` satu kali pada database demo baru.
5. Jalankan `seed.sql` satu kali untuk mengisi data simulasi.
6. Jalankan `npm start` dan buka `http://localhost:3000`.
7. Panel admin: `http://localhost:3000/admin`.

## Pengalaman demonstrasi
- Dashboard awal berisi pengantar, ringkasan KPI, peta alur, istilah penting, dan akses cepat ke modul.
- Tombol Panduan Demo menyediakan alur presentasi 5–7 menit beserta penjelasan output tiap modul.
- Setiap modul memiliki konteks fungsi, output, tips demonstrasi, dan tautan ke modul terkait.
- Laporan menyediakan keluaran PDF dan CSV dengan ringkasan finansial per PO; CSV memuat komponen biaya dan pajak terkait.

- Margin bersih dihitung dari margin kotor dikurangi biaya operasional, biaya administrasi bank, dan PPh; persentase margin dihitung terhadap nilai pembayaran.

## Public demo behavior
- Pengunjung tidak perlu login.
- Pengunjung dapat membuat dan mengubah data bersama.
- Penghapusan data publik dinonaktifkan.
- Reset hanya tersedia untuk admin, harus diaktifkan eksplisit, dan membutuhkan konfirmasi `RESET DEMO`.
- API membatasi 300 request per menit, 90 penulisan per 10 menit per IP, dan maksimum 1.000 rekaman per modul. Ini mengurangi penyalahgunaan tetapi bukan pengganti WAF/anti-bot untuk skala besar.

## Deployment
Baca `DEPLOYMENT_ID.md`. Gunakan database demo terpisah. Jangan aktifkan reset sebelum schema dan seed diuji. Jangan commit `.env`, credential, atau data perusahaan.

## Catatan operasional
Render Free dapat sleep/cold-start. Supabase Free memiliki kuota dan project dapat dijeda sesuai kebijakan paket. Paket ini belum memiliki backup terjadwal otomatis. Untuk demo publik, siapkan ekspor/backup database sebelum reset besar atau perubahan skema.

## Validasi
`npm run check` memeriksa sintaks JavaScript dan `npm test` menjalankan 19 unit/static integrity tests. Uji integrasi PostgreSQL, multi-user, PDF di browser, dan deployment harus dilakukan pada environment yang terhubung; pemeriksaan lokal tidak membuktikan seluruh alur berjalan.
