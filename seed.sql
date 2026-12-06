-- 2. Insert Data (DML)
-- ----------------------------------------------------------------

-- DATA KATALOG
INSERT INTO katalog VALUES 
('PRD-001', 'Kertas HVS A4 80g/rim', 'ATK', 45000, 55000, 500, 'Rim', 'Vendor ATK Demo', 'Aktif', 'Contoh produk katalog elektronik'),
('PRD-002', 'Toner Printer HP LaserJet', 'IT', 285000, 350000, 80, 'Pcs', 'Vendor Teknologi Demo', 'Aktif', 'Original cartridge'),
('PRD-003', 'Laptop Dinas Lenovo IdeaPad', 'IT', 7200000, 8500000, 24, 'Unit', 'Vendor Komputer Demo', 'Aktif', 'Spesifikasi simulasi: prosesor kelas menengah, RAM 8 GB'),
('PRD-004', 'Meja Kerja Standar Biro', 'Furnitur', 1100000, 1450000, 15, 'Unit', 'Vendor Furnitur Demo', 'Aktif', 'Kayu MDF, finishing HPL'),
('PRD-005', 'Printer Laser A4 Monochrome', 'IT', 1800000, 2200000, 12, 'Unit', 'Vendor Teknologi Demo', 'Aktif', 'Speed 30 ppm, duplex auto'),
('PRD-006', 'Kursi Kerja Ergonomis', 'Furnitur', 850000, 1100000, 30, 'Unit', 'Vendor Furnitur Demo', 'Aktif', 'Sandaran punggung jaring'),
('PRD-007', 'UPS 1200VA Online', 'IT', 1350000, 1700000, 20, 'Unit', 'Vendor Teknologi Demo', 'Aktif', 'Backup time 30 menit'),
('PRD-008', 'AC Split 1 PK', 'Elektronik', 2950000, 3500000, 10, 'Unit', 'Vendor Elektronik A', 'Tidak Aktif', 'Inverter, freon R32'),
('PRD-009', 'Tinta Epson 003 Black', 'IT', 75000, 110000, 150, 'Botol', 'Vendor Teknologi Demo', 'Aktif', 'Original tinta botol 65ml'),
('PRD-010', 'Proyektor Epson EB-X51', 'Elektronik', 5200000, 6100000, 5, 'Unit', 'Vendor Elektronik B', 'Aktif', 'XGA 3800 Lumens'),
('PRD-011', 'Lemari Arsip Besi 2 Pintu', 'Furnitur', 1800000, 2400000, 8, 'Unit', 'Vendor Furnitur Demo', 'Aktif', 'Plat besi tebal 0.7mm'),
('PRD-012', 'Kalkulator Casio 14 Digit', 'ATK', 120000, 175000, 45, 'Pcs', 'Vendor ATK Demo', 'Aktif', 'Solar power & battery'),
('PRD-013', 'Router WiFi 6 AX1500', 'IT', 650000, 850000, 18, 'Unit', 'Vendor Jaringan Demo', 'Aktif', 'Dual band Gigabit'),
('PRD-014', 'CCTV Dome Indoor 2MP', 'Elektronik', 350000, 550000, 25, 'Unit', 'Vendor Elektronik B', 'Aktif', 'Infrared night vision');

-- DATA VENDOR
INSERT INTO vendor VALUES 
('VND-001', 'Vendor ATK Demo', '080000000001', 'vendor01@example.invalid', 'Alamat Vendor Demo 01', 'ATK', 'Aktif', 'DATA DEMO - TIDAK DIGUNAKAN', '00.000.000.0-000.000'),
('VND-002', 'Vendor Teknologi Demo', '080000000002', 'vendor02@example.invalid', 'Alamat Vendor Demo 02', 'IT', 'Aktif', 'DATA DEMO - TIDAK DIGUNAKAN', '00.000.000.0-000.000'),
('VND-003', 'Vendor Furnitur Demo', '080000000003', 'vendor03@example.invalid', 'Alamat Vendor Demo 03', 'Furnitur', 'Aktif', 'DATA DEMO - TIDAK DIGUNAKAN', '00.000.000.0-000.000'),
('VND-004', 'Vendor Elektronik A', '080000000004', 'vendor04@example.invalid', 'Alamat Vendor Demo 04', 'Elektronik', 'Aktif', 'DATA DEMO - TIDAK DIGUNAKAN', '00.000.000.0-000.000'),
('VND-005', 'Vendor Elektronik B', '080000000005', 'vendor05@example.invalid', 'Alamat Vendor Demo 05', 'Elektronik', 'Aktif', 'DATA DEMO - TIDAK DIGUNAKAN', '00.000.000.0-000.000'),
('VND-006', 'Vendor Komputer Demo', '080000000006', 'vendor06@example.invalid', 'Alamat Vendor Demo 06', 'IT', 'Aktif', 'DATA DEMO - TIDAK DIGUNAKAN', '00.000.000.0-000.000'),
('VND-007', 'Vendor Jaringan Demo', '080000000007', 'vendor07@example.invalid', 'Alamat Vendor Demo 07', 'IT', 'Aktif', 'DATA DEMO - TIDAK DIGUNAKAN', '00.000.000.0-000.000');

-- DATA PENAWARAN (Pipeline)
INSERT INTO penawaran VALUES 
('SPH-2026-015', 'Instansi Demo A', 'Pengadaan PC All-in-One Ruang Pelayanan', 150000000, '2026-02-10', 'Draft Penawaran'),
('SPH-2026-014', 'Instansi Demo B', 'Pemasangan Jaringan & Router WiFi', 45000000, '2026-02-05', 'Draft Penawaran'),
('SPH-2026-013', 'Instansi Demo C', 'Lisensi Software Pemetaan GIS', 85000000, '2026-01-20', 'Terkirim ke Klien'),
('SPH-2026-012', 'Instansi Demo D', 'Pengadaan laptop dan printer kantor', 85000000, '2026-01-15', 'Terkirim ke Klien'),
('SPH-2026-011', 'Instansi Demo E', 'Proyektor & Layar Lab Komputer', 65000000, '2026-01-10', 'Negosiasi Harga'),
('SPH-2026-010', 'Instansi Demo F', 'Paket ATK + furnitur kantor', 120000000, '2026-01-08', 'Negosiasi Harga'),
('SPH-2026-009', 'Instansi Demo G', 'Perangkat IT dan UPS', 210000000, '2026-01-05', 'PO Masuk / Diterima'),
('SPH-2026-007', 'Instansi Demo H', 'Kursi dan meja kantor (60 unit)', 95000000, '2025-12-28', 'PO Masuk / Diterima'),
('SPH-2026-006', 'Instansi Demo I', 'Pengadaan AC ruang kuliah', 175000000, '2025-12-20', 'PO Masuk / Diterima');

-- DATA PO
INSERT INTO po VALUES 
('FDD 2514', '4', '2024-10-31', '2024-11-04', 'Instansi Demo J', 95106000, 95106000, 95106000, 88902814, 6203186, '2025-01-10', '2025-01-11', '102611', 'Approved', 'E-Katalog'),
('FDS 2653', '5', '2024-10-27', '2024-11-04', 'Instansi Demo K', 296100000, 24750000, 24750000, 20574000, 4176000, '2025-01-10', '2025-01-11', 'INV-ORG-02', 'Approved', 'Inaproc'),
('FDS 2591', '3', '2024-10-26', '2024-11-07', 'Instansi Demo L', 188810000, 188810000, 188810000, 171682500, 17127500, '2025-01-30', '2025-01-30', '102508', 'Approved', 'E-Katalog'),
('FDS 2858-1', '6', '2024-11-17', '2024-11-25', 'Instansi Demo M', 194870000, 177390000, 177390000, 156915000, 20475000, '2025-01-10', '2025-01-11', '155106', 'Approved', 'E-Katalog'),
('PO-26-001', 'INV-26-01', '2026-01-10', '2026-01-15', 'Instansi Demo G', 210000000, 210000000, 210000000, 185000000, 25000000, '2026-02-15', '2026-02-16', 'INV-IT-026', 'Approved', 'E-Katalog'),
('PO-26-002', 'INV-26-02', '2026-01-05', '2026-01-10', 'Instansi Demo H', 95000000, 95000000, 95000000, 78000000, 17000000, '2026-02-20', '2026-02-21', 'INV-MBL-026', 'Approved', 'E-Katalog'),
('PO-26-003', 'INV-26-03', '2025-12-25', '2025-12-30', 'Instansi Demo I', 175000000, 175000000, 0, 145000000, 30000000, NULL, NULL, NULL, 'Pending', 'Inaproc'),
('PO-26-004', 'INV-26-04', '2026-02-01', '2026-02-05', 'Instansi Demo N', 125000000, 125000000, 0, 105000000, 20000000, NULL, NULL, NULL, 'Pending', 'Langsung'),
('PO-26-005', 'INV-26-05', '2026-02-10', '2026-02-12', 'Instansi Demo O', 85000000, 85000000, 0, 70000000, 15000000, NULL, NULL, NULL, 'Batal', 'E-Katalog');

-- DATA OPERASIONAL
INSERT INTO operasional (no_po_ref, operasional, admin_bank, tgl_byr_order, keterangan, status) VALUES 
('FDD 2514', 460000, 0, '2025-01-11', 'BBM Pengiriman dan Tol', 'Lunas'),
('FDS 2653', 300000, 5000, '2025-01-11', 'Uang makan driver dan kuli angkut', 'Lunas'),
('FDS 2591', 975000, 10000, '2025-01-30', 'Sewa mobil pickup dan biaya inap', 'Lunas'),
('FDS 2858-1', 550000, 0, '2025-01-11', 'Tol Rute pengiriman demo dan bensin', 'Lunas'),
('PO-26-001', 1200000, 15000, '2026-02-16', 'Biaya instalasi server dan teknisi', 'Lunas'),
('PO-26-002', 800000, 5000, '2026-02-21', 'Sewa truk box untuk 60 unit meja kursi', 'Lunas'),
('PO-26-003', 450000, 0, NULL, 'Survei lokasi Lokasi Demo 07', 'Pending'),
('PO-26-004', 150000, 0, NULL, 'Kirim dokumen invoice', 'Pending');

-- DATA SURAT JALAN (Logistik)
INSERT INTO surat_jalan VALUES 
('DO-24-11-001', 'FDD 2514', '2024-11-02', 'Armada Demo', 'Gudang Pusat', 'Instansi Demo J (Penerima Demo)', 'Lengkap', 'do_1.jpg', 'Delivered'),
('DO-24-11-002', 'FDS 2653', '2024-11-01', 'Armada Demo', 'Gudang Pusat', 'Instansi Demo K (Penerima Demo)', 'Lengkap', 'do_2.jpg', 'Delivered'),
('DO-24-11-003', 'FDS 2591', '2024-11-03', 'Ekspedisi Demo B', 'Gudang Vendor IT', 'Instansi Demo L', 'Lengkap', 'do_3.jpg', 'Delivered'),
('DO-24-11-004', 'FDS 2858-1', '2024-11-20', 'Armada Demo', 'Gudang Pusat', 'Instansi Demo M', 'Lengkap', 'do_4.jpg', 'Delivered'),
('DO-26-01-001', 'PO-26-001', '2026-01-12', 'Ekspedisi Demo A', 'Vendor Teknologi Demo', 'Instansi Demo G Lantai 3', 'Lengkap', 'do_5.jpg', 'Delivered'),
('DO-26-01-002', 'PO-26-002', '2026-01-08', 'Armada Demo', 'Vendor Furnitur Demo', 'Instansi Demo N', 'Lengkap', 'do_6.jpg', 'Delivered'),
('DO-26-02-001', 'PO-26-003', '2026-02-15', 'Armada Demo', 'Gudang Pusat', 'Instansi Demo I', 'Menunggu', NULL, 'Pending');

-- DATA KEUANGAN & MARGIN
INSERT INTO keuangan_margin (no_inv_ref, no_po_ref, tgl_pembayaran, nilai_pembayaran, selisih_gross, operasional, admin_bank, pph, margin_bersih, pct_margin) VALUES 
('4', 'FDD 2514', '2025-01-10', 95106000, 6203186, 460000, 0, 475530, 5267656, 0.0553),
('5', 'FDS 2653', '2025-01-10', 24750000, 4176000, 300000, 5000, 123750, 3747250, 0.1514),
('3', 'FDS 2591', '2025-01-30', 188810000, 17127500, 975000, 10000, 944050, 15198450, 0.0804),
('6', 'FDS 2858-1', '2025-01-10', 177390000, 20475000, 550000, 0, 886950, 19038050, 0.1073),
('INV-26-01', 'PO-26-001', '2026-02-15', 210000000, 25000000, 1200000, 15000, 1050000, 22735000, 0.1082),
('INV-26-02', 'PO-26-002', '2026-02-20', 95000000, 17000000, 800000, 5000, 475000, 15720000, 0.1654);

-- DATA PAJAK
INSERT INTO pajak (no_po_ref, tgl_transaksi, ppn_keluar, ppn_masuk, ppn_bayar, pph, jenis_tagihan, tgl_byr_pajak, status) VALUES 
('FDD 2514', '2024-11-04', 0, 0, 0, 475530, 'PPh Tercatat (Simulasi)', '2025-01-10', 'Completed'),
('FDS 2653', '2024-11-04', 0, 0, 0, 123750, 'PPh Tercatat (Simulasi)', '2025-01-10', 'Completed'),
('FDS 2591', '2024-11-07', 0, 0, 0, 944050, 'PPh Tercatat (Simulasi)', '2025-01-30', 'Completed'),
('FDS 2858-1', '2024-11-25', 0, 0, 0, 886950, 'PPh Tercatat (Simulasi)', '2025-01-10', 'Completed'),
('PO-26-001', '2026-01-15', 23100000, 20350000, 2750000, 1050000, 'PPN Instansi Membayarkan', '2026-02-15', 'Completed'),
('PO-26-002', '2026-01-10', 0, 0, 0, 475000, 'PPh Tercatat (Simulasi)', '2026-02-20', 'Completed');