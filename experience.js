/* NusaProcure One v6.0 — guided demo experience and module context */
(() => {
  'use strict';

  const MODULES = {
    katalog: {
      eyebrow: '01 · MASTER DATA', title: 'Katalog Produk',
      purpose: 'Menjadi sumber data barang, kategori, satuan, harga, stok, dan status produk yang digunakan dalam proses penawaran maupun pemenuhan order.',
      output: 'Daftar produk terstandar yang siap dipilih saat menyiapkan penawaran.',
      tip: 'Mulai dengan membuka satu produk untuk melihat detail, lalu coba tambahkan produk simulasi baru.',
      links: ['vendor', 'penawaran']
    },
    vendor: {
      eyebrow: '02 · SUPPLIER MANAGEMENT', title: 'Vendor & Supplier',
      purpose: 'Menyimpan direktori mitra pemasok, kategori barang, informasi kontak demo, dan status kemitraan.',
      output: 'Daftar vendor yang dapat menjadi referensi sourcing dan pemenuhan kebutuhan.',
      tip: 'Gunakan data kontak fiktif. Informasi rekening dan NPWP tidak ditampilkan pada area publik.',
      links: ['katalog', 'penawaran', 'po']
    },
    penawaran: {
      eyebrow: '03 · SALES & SOURCING PIPELINE', title: 'Pipeline Penawaran',
      purpose: 'Memantau peluang dan dokumen penawaran berdasarkan tahapan draft, dikirim, negosiasi, hingga diterima menjadi order.',
      output: 'Pipeline peluang yang menunjukkan posisi setiap penawaran dan nilai indikatifnya.',
      tip: 'Buka kartu penawaran untuk melihat detail atau menghasilkan PDF simulasi. Status pipeline dapat diperbarui melalui formulir.',
      links: ['katalog', 'vendor', 'po']
    },
    po: {
      eyebrow: '04 · ORDER MANAGEMENT', title: 'Purchase Orders',
      purpose: 'Mencatat order yang diterima, tanggal, nilai PO, nilai tagihan, nilai order ke pemasok, referensi invoice, dan status pemrosesan.',
      output: 'Catatan order sebagai referensi utama bagi pengiriman, penagihan, pencatatan pembayaran, dan pajak.',
      tip: 'Periksa kesesuaian nilai PO, nilai tagihan, dan nilai order. Selisih dihitung dari nilai tagihan dikurangi nilai order.',
      links: ['sj', 'tagihan', 'uang', 'ops', 'pajak']
    },
    sj: {
      eyebrow: '05 · FULFILLMENT & LOGISTICS', title: 'Pengiriman & Surat Jalan',
      purpose: 'Mencatat dokumen delivery order, referensi PO, tanggal pengiriman, ekspedisi, pengirim, penerima, kondisi, dan status penerimaan.',
      output: 'Riwayat pengiriman yang dapat ditelusuri kembali ke order terkait.',
      tip: 'Pilih nomor PO yang sesuai dan perbarui status setelah proses pengiriman pada skenario demo.',
      links: ['po', 'tagihan']
    },
    tagihan: {
      eyebrow: '06 · BILLING OVERVIEW', title: 'Invoice & Tagihan',
      purpose: 'Menampilkan daftar tagihan yang diturunkan dari data Purchase Order yang memenuhi kriteria penagihan.',
      output: 'Ringkasan nomor invoice, referensi PO, tanggal tagihan, nilai tagihan, dan status order.',
      tip: 'Catatan penting: halaman ini merupakan tampilan turunan dari data PO, bukan tabel invoice terpisah. Perubahan dilakukan melalui detail PO.',
      links: ['po', 'uang', 'pajak']
    },
    uang: {
      eyebrow: '07 · FINANCE & MARGIN', title: 'Penerimaan & Margin',
      purpose: 'Mencatat penerimaan pembayaran dan komponen perhitungan margin seperti selisih bruto, biaya operasional, biaya bank, serta PPh.',
      output: 'Riwayat pencairan dan margin bersih per referensi transaksi.',
      tip: 'Pastikan seluruh komponen biaya dan pajak sudah dimasukkan sebelum menilai margin bersih.',
      links: ['po', 'ops', 'pajak', 'rekap']
    },
    ops: {
      eyebrow: '08 · COST CONTROL', title: 'Biaya Operasional',
      purpose: 'Mencatat biaya yang timbul selama pemenuhan order, termasuk biaya pengiriman, instalasi, administrasi bank, dan pengeluaran terkait.',
      output: 'Rincian biaya operasional yang dapat ditautkan ke nomor PO.',
      tip: 'Masukkan nilai biaya sebagai angka tanpa pemisah ribuan. Gunakan keterangan yang spesifik agar mudah ditelusuri.',
      links: ['po', 'uang', 'rekap']
    },
    pajak: {
      eyebrow: '09 · TAX RECORDS', title: 'Administrasi Pajak',
      purpose: 'Menyimpan catatan komponen PPN dan PPh, jenis tagihan, tanggal transaksi, tanggal pembayaran, dan status administrasi pajak.',
      output: 'Ringkasan catatan pajak yang terkait dengan transaksi pengadaan.',
      tip: 'Angka pada modul ini adalah catatan simulasi, bukan kalkulasi atau rekomendasi perpajakan resmi.',
      links: ['po', 'uang', 'rekap']
    },
    rekap: {
      eyebrow: '10 · MANAGEMENT REPORTING', title: 'Laporan & Analitik',
      purpose: 'Menggabungkan ringkasan Purchase Order dan data pencairan untuk membantu membaca volume order, nilai transaksi, dan margin bersih.',
      output: 'Laporan PDF untuk presentasi dan file CSV untuk analisis lanjutan.',
      tip: 'Gunakan Export PDF untuk dokumen ringkasan dan Export CSV jika ingin mengolah data lebih lanjut di spreadsheet.',
      links: ['po', 'uang', 'ops', 'pajak']
    }
  };

  const FLOW = [
    ['katalog', 'Katalog', 'Master produk'],
    ['vendor', 'Vendor', 'Mitra pemasok'],
    ['penawaran', 'Penawaran', 'Peluang & negosiasi'],
    ['po', 'Purchase Order', 'Order diterima'],
    ['sj', 'Pengiriman', 'Serah terima'],
    ['tagihan', 'Tagihan', 'Invoice dari PO'],
    ['uang', 'Pembayaran', 'Penerimaan & margin'],
    ['rekap', 'Pelaporan', 'Insight & ekspor']
  ];

  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

  function injectDashboard() {
    const root = document.getElementById('appRoot');
    if (!root) return;
    const hero = root.querySelector('.dash-welcome');
    if (hero) {
      hero.classList.add('demo-hero');
      hero.innerHTML = `
        <div class="demo-hero-copy">
          <div class="demo-hero-kicker"><span class="demo-live-dot"></span> PROCUREMENT &amp; SUPPLY OPERATIONS</div>
          <h1>NusaProcure One</h1>
          <p class="demo-hero-lead">Satu ruang kerja untuk mengelola proses pengadaan, vendor, order, pengiriman, keuangan, hingga pelaporan.</p>
          <div class="demo-hero-meta"><span><i class="fa-solid fa-circle-check"></i> Data simulasi siap dijelajahi</span><span><i class="fa-solid fa-arrows-rotate"></i> Sinkronisasi database bersama</span><span><i class="fa-solid fa-mobile-screen-button"></i> Desktop &amp; mobile ready</span></div>
          <div class="demo-hero-actions"><button type="button" class="demo-btn-primary" onclick="App.openDemoGuide()"><i class="fa-regular fa-compass"></i> Mulai guided demo</button><button type="button" class="demo-btn-secondary" onclick="App.navigateTo('katalog')">Jelajahi modul <i class="fa-solid fa-arrow-right"></i></button></div>
        </div>
        <div class="demo-hero-aside"><div class="demo-orbit"><div class="demo-orbit-core"><i class="fa-solid fa-diagram-project"></i></div><span class="orbit-node orbit-one"><i class="fa-solid fa-box"></i></span><span class="orbit-node orbit-two"><i class="fa-solid fa-truck"></i></span><span class="orbit-node orbit-three"><i class="fa-solid fa-chart-line"></i></span><span class="orbit-node orbit-four"><i class="fa-solid fa-file-invoice-dollar"></i></span></div><div class="demo-hero-aside-label">CONNECTED WORKFLOW<br><strong>Source to Settlement</strong></div></div>`;
    }

    const wrap = root.querySelector('.fade-in-up');
    if (!wrap) return;
    if (window.Database?.connectionError && !wrap.querySelector('.demo-connection-alert')) {
      const alert = document.createElement('div'); alert.className='demo-connection-alert';
      alert.innerHTML='<i class="fa-solid fa-plug-circle-exclamation"></i><div><strong>Database demo belum terhubung</strong><span>Dashboard dapat dibuka, tetapi data belum dapat dimuat atau disimpan. Periksa konfigurasi database lalu coba sambungkan kembali.</span></div><button type="button" onclick="App.retryDatabase()"><i class="fa-solid fa-rotate"></i> Coba lagi</button>';
      wrap.insertBefore(alert, wrap.children[1] || null);
    }
    if (root.querySelector('.demo-home-extras')) return;
    const extras = document.createElement('section');
    extras.className = 'demo-home-extras';
    extras.innerHTML = `
      <div class="demo-section-heading"><div><span class="demo-eyebrow">EXPLORE THE WORKSPACE</span><h2>Jelajahi proses pengadaan</h2><p>Pilih area yang ingin dilihat. Setiap modul dilengkapi penjelasan fungsi dan contoh aktivitas.</p></div><button type="button" class="demo-text-btn" onclick="App.openDemoGuide()">Lihat panduan demo <i class="fa-solid fa-arrow-right"></i></button></div>
      <div class="demo-module-grid">
        <button class="demo-module-card" onclick="App.navigateTo('katalog')"><span class="demo-module-icon icon-blue"><i class="fa-solid fa-boxes-stacked"></i></span><span class="demo-module-title">Master Produk &amp; Vendor</span><span class="demo-module-desc">Kelola katalog barang, harga, stok, kategori, dan data pemasok.</span><span class="demo-module-link">Buka master data <i class="fa-solid fa-arrow-right"></i></span></button>
        <button class="demo-module-card" onclick="App.navigateTo('penawaran')"><span class="demo-module-icon icon-violet"><i class="fa-solid fa-file-signature"></i></span><span class="demo-module-title">Pipeline Penawaran</span><span class="demo-module-desc">Pantau tahapan draft, penawaran terkirim, negosiasi, dan order diterima.</span><span class="demo-module-link">Lihat pipeline <i class="fa-solid fa-arrow-right"></i></span></button>
        <button class="demo-module-card" onclick="App.navigateTo('po')"><span class="demo-module-icon icon-teal"><i class="fa-solid fa-cart-shopping"></i></span><span class="demo-module-title">Order &amp; Fulfillment</span><span class="demo-module-desc">Telusuri Purchase Order, pengiriman, surat jalan, dan tagihan.</span><span class="demo-module-link">Telusuri order <i class="fa-solid fa-arrow-right"></i></span></button>
        <button class="demo-module-card" onclick="App.navigateTo('uang')"><span class="demo-module-icon icon-green"><i class="fa-solid fa-chart-line"></i></span><span class="demo-module-title">Finance &amp; Tax</span><span class="demo-module-desc">Pahami pencairan, biaya operasional, margin, dan catatan pajak.</span><span class="demo-module-link">Lihat keuangan <i class="fa-solid fa-arrow-right"></i></span></button>
      </div>
      <div class="demo-lower-grid">
        <section class="demo-workflow-card"><div class="demo-section-heading compact"><div><span class="demo-eyebrow">END-TO-END PROCESS</span><h2>Alur kerja dalam satu sistem</h2><p>Ikuti urutan berikut untuk memahami keterkaitan antar-modul.</p></div></div><div class="demo-flow">${FLOW.map((item,index)=>`<button class="demo-flow-step" onclick="App.navigateTo('${item[0]}')"><span class="demo-flow-number">${String(index+1).padStart(2,'0')}</span><strong>${item[1]}</strong><small>${item[2]}</small></button>${index<FLOW.length-1?'<span class="demo-flow-arrow"><i class="fa-solid fa-chevron-right"></i></span>':''}`).join('')}</div></section>
        <aside class="demo-presenter-card"><div class="demo-presenter-icon"><i class="fa-solid fa-person-chalkboard"></i></div><span class="demo-eyebrow">PRESENTATION MODE</span><h3>Siap untuk demo 5–7 menit?</h3><p>Gunakan panduan singkat agar audiens memahami alur, fungsi, dan output yang dihasilkan.</p><button type="button" class="demo-presenter-btn" onclick="App.openDemoGuide()">Buka panduan presentasi <i class="fa-solid fa-arrow-right"></i></button></aside>
      </div>
      <section class="demo-glossary"><div class="demo-section-heading compact"><div><span class="demo-eyebrow">QUICK REFERENCE</span><h2>Istilah penting dalam sistem</h2><p>Penjelasan singkat agar informasi pada dashboard dan laporan lebih mudah dibaca.</p></div></div><div class="demo-glossary-grid"><div><strong>PO · Purchase Order</strong><span>Dokumen pemesanan yang menjadi referensi utama proses pemenuhan order.</span></div><div><strong>DO · Delivery Order</strong><span>Catatan pengiriman barang dan informasi serah terima kepada penerima.</span></div><div><strong>Margin bruto</strong><span>Selisih awal sebelum biaya operasional dan komponen potongan lainnya.</span></div><div><strong>Margin bersih</strong><span>Nilai margin setelah dikurangi komponen biaya yang dicatat pada sistem.</span></div></div></section>
      <div class="demo-shared-notice"><i class="fa-solid fa-circle-info"></i><div><strong>Lingkungan demonstrasi bersama</strong><span>Data yang ditambahkan atau diubah dapat terlihat oleh pengunjung lain. Gunakan data simulasi saja dan jangan memasukkan informasi pribadi, rekening, NPWP, atau transaksi sebenarnya.</span></div></div>`;
    wrap.appendChild(extras);
  }

  function injectModuleContext(moduleId) {
    if (moduleId === 'dashboard') return;
    const cfg = MODULES[moduleId];
    const root = document.getElementById('appRoot');
    const wrap = root?.firstElementChild;
    if (!cfg || !wrap || wrap.querySelector('.module-context')) return;
    const links = cfg.links.map(id => `<button type="button" class="module-context-link" onclick="App.navigateTo('${id}')">${escape(MODULES[id]?.title || id)} <i class="fa-solid fa-arrow-up-right-from-square"></i></button>`).join('');
    const box = document.createElement('section');
    box.className = 'module-context';
    box.innerHTML = `<div class="module-context-main"><span class="demo-eyebrow">${cfg.eyebrow} · FUNGSI MODUL</span><p>${cfg.purpose}</p><div class="module-context-output"><i class="fa-solid fa-bullseye"></i><span><strong>Output modul</strong>${cfg.output}</span></div></div><aside class="module-context-side"><div class="module-tip-title"><i class="fa-regular fa-lightbulb"></i> Tips saat demo</div><p>${cfg.tip}</p><div class="module-context-links"><span>Terhubung dengan</span>${links}</div></aside>`;
    wrap.prepend(box);
  }

  function ensureGuideDialog() {
    if (document.getElementById('demoGuideDialog')) return;
    const dialog = document.createElement('div');
    dialog.id = 'demoGuideDialog';
    dialog.className = 'demo-guide-backdrop';
    dialog.hidden = true;
    dialog.innerHTML = `<section class="demo-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="demoGuideTitle"><header class="demo-guide-header"><div><span class="demo-eyebrow">NUSAPROCURE ONE · DEMO PLAYBOOK</span><h2 id="demoGuideTitle">Panduan demonstrasi</h2><p>Alur singkat untuk mengenal sistem dan menunjukkan nilai setiap modul.</p></div><button type="button" class="demo-guide-close" aria-label="Tutup panduan" onclick="App.closeDemoGuide()"><i class="fa-solid fa-xmark"></i></button></header><div class="demo-guide-body"><section class="demo-guide-intro"><div class="demo-guide-intro-icon"><i class="fa-solid fa-route"></i></div><div><strong>Rekomendasi alur presentasi · 5–7 menit</strong><p>Mulai dari master data, lanjutkan ke penawaran dan order, kemudian tunjukkan pengiriman, pencatatan keuangan, dan laporan.</p></div></section><div class="demo-guide-steps">${FLOW.map((item,index)=>`<button type="button" class="demo-guide-step" onclick="App.goDemoStep('${item[0]}')"><span>${String(index+1).padStart(2,'0')}</span><div><strong>${item[1]}</strong><small>${item[2]}</small></div><i class="fa-solid fa-arrow-up-right-from-square"></i></button>`).join('')}</div><section class="demo-guide-notes"><h3>Hal yang perlu disampaikan</h3><ul><li>Data di dalam sistem merupakan data simulasi, bukan data operasional perusahaan.</li><li>Semua pengunjung memakai ruang demo bersama; perubahan dapat terlihat oleh pengguna lain.</li><li>Halaman Invoice &amp; Tagihan saat ini merupakan tampilan turunan dari Purchase Order.</li><li>PDF dan CSV merupakan contoh keluaran sistem, bukan dokumen transaksi resmi.</li></ul></section></div><footer class="demo-guide-footer"><span><i class="fa-solid fa-circle-info"></i> Gunakan data fiktif saat mencoba.</span><button type="button" class="demo-btn-primary" onclick="App.goDemoStep('katalog')">Mulai dari katalog <i class="fa-solid fa-arrow-right"></i></button></footer></section>`;
    dialog.addEventListener('click', event => { if (event.target === dialog) window.App?.closeDemoGuide(); });
    document.body.appendChild(dialog);
  }

  function addSidebarScrim() {
    if (document.querySelector('.sidebar-scrim')) return;
    const scrim = document.createElement('button');
    scrim.type = 'button'; scrim.className = 'sidebar-scrim'; scrim.setAttribute('aria-label','Tutup menu navigasi');
    scrim.addEventListener('click', () => document.getElementById('mainSidebar')?.classList.remove('mobile-open'));
    document.body.appendChild(scrim);
  }

  function install() {
    if (!window.App || window.App.__nusaExperienceInstalled) return;
    const originalNavigate = App.navigateTo.bind(App);
    App.navigateTo = function(moduleId) {
      const result = originalNavigate(moduleId);
      document.querySelector('.sidebar-scrim')?.classList.remove('visible');
      if (moduleId === 'dashboard') injectDashboard();
      else injectModuleContext(moduleId);
      return result;
    };
    const originalToggle = App.toggleSidebar.bind(App);
    App.toggleSidebar = function() {
      originalToggle();
      const sidebar = document.getElementById('mainSidebar');
      document.querySelector('.sidebar-scrim')?.classList.toggle('visible', !!sidebar?.classList.contains('mobile-open'));
    };
    App.retryDatabase = async function() { const ok = await window.Database.init(); if (ok) { App.toast('Database demo berhasil terhubung.', 'success'); App.navigateTo(window.AppState.activeModule || 'dashboard'); } };
    App.openDemoGuide = function() { ensureGuideDialog(); const dialog=document.getElementById('demoGuideDialog'); dialog.hidden=false; document.body.classList.add('demo-dialog-open'); dialog.querySelector('.demo-guide-close')?.focus(); };
    App.closeDemoGuide = function() { const dialog=document.getElementById('demoGuideDialog'); if(dialog){dialog.hidden=true;document.body.classList.remove('demo-dialog-open');document.querySelector('.btn-demo-guide')?.focus();} };
    App.goDemoStep = function(moduleId) { this.closeDemoGuide(); this.navigateTo(moduleId); document.getElementById('appRoot')?.scrollTo({top:0,behavior:'smooth'}); };
    App.__nusaExperienceInstalled = true;
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        App.closeDemoGuide?.();
        document.getElementById('mainSidebar')?.classList.remove('mobile-open');
        document.querySelector('.sidebar-scrim')?.classList.remove('visible');
      }
    });
    addSidebarScrim();
    ensureGuideDialog();
  }

  if (window.App) install();
  else document.addEventListener('DOMContentLoaded', install, { once:true });
})();
