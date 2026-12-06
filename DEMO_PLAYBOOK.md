# NusaProcure One — Demo Playbook

## Identitas
- Perusahaan demonstrasi: NusaProcure Solutions (fiktif).
- Aplikasi: NusaProcure One.
- Posisi produk: workspace untuk pengelolaan proses pengadaan dan pemenuhan order, dari master produk/vendor sampai pelaporan.
- Seluruh data, nama organisasi, nilai transaksi, dan dokumen pada environment ini adalah simulasi.

## Alur presentasi 5–7 menit

| Durasi | Modul | Narasi yang disarankan |
|---|---|---|
| 45 detik | Dashboard | Perkenalkan satu workspace dan ringkasan indikator pengadaan, keuangan, serta pengiriman. |
| 45 detik | Katalog & Vendor | Tunjukkan master barang, harga, stok, kategori, dan direktori pemasok. |
| 60 detik | Pipeline Penawaran | Jelaskan status peluang dari draft hingga diterima menjadi order. |
| 60 detik | Purchase Orders | Tunjukkan referensi order, nilai PO, nilai tagihan, nilai order pemasok, dan status. |
| 45 detik | Pengiriman & Tagihan | Jelaskan pencatatan DO dan bahwa invoice overview saat ini diturunkan dari data PO. |
| 60 detik | Keuangan & Pajak | Tunjukkan pencatatan penerimaan, biaya, margin, dan komponen pajak simulasi. |
| 45 detik | Laporan | Unduh PDF untuk dokumen presentasi dan CSV untuk analisis spreadsheet. |

## Skenario yang bisa dicoba
1. Buka Katalog Produk dan lihat detail satu item.
2. Tambahkan satu produk fiktif dengan ID unik, misalnya `PRD-DEMO-001`.
3. Buka Vendor & Supplier dan tambahkan pemasok fiktif dengan email `example.invalid`.
4. Buka Pipeline Penawaran, buat penawaran baru, lalu ubah statusnya.
5. Buka Purchase Orders dan buat PO dengan nilai simulasi yang konsisten.
6. Buka Laporan & Analitik, lalu unduh PDF dan CSV.

## Keluaran sistem
- PDF individual: ringkasan satu rekaman dengan identitas NusaProcure Solutions dan penanda simulasi.
- PDF laporan: ringkasan Purchase Order, nilai tagihan, nilai order, pembayaran, margin bersih, dan kartu KPI.
- Margin bersih pada pencatatan penerimaan dihitung otomatis: margin kotor dikurangi biaya operasional, biaya administrasi bank, dan PPh; persentase margin dibagi nilai pembayaran.
- CSV laporan: baris per PO dengan kolom nilai PO, tagihan, order, selisih, pembayaran, margin, dan status.
- Dashboard administrator: jumlah rekaman per modul dan log aktivitas demo.

## Batasan yang perlu dijelaskan secara jujur
- Data publik digunakan bersama; perubahan pengunjung dapat terlihat oleh pengunjung lain. Jika dua orang mengubah rekaman yang sama, perubahan terakhir yang tersimpan dapat menimpa nilai sebelumnya.
- Penghapusan publik diblokir. Reset hanya dapat dilakukan administrator jika diaktifkan melalui konfigurasi server.
- Halaman Invoice & Tagihan saat ini merupakan view turunan dari PO, bukan entitas invoice independen.
- Sistem ini merupakan prototype demonstrasi, belum untuk transaksi riil, pembukuan resmi, kepatuhan pajak, atau penyimpanan data sensitif.
- Sebelum komersialisasi, validasi kebutuhan bisnis, kontrol akses per pengguna, audit trail, backup, dan keamanan perlu ditingkatkan.
