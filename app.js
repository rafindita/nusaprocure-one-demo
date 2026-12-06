/**
 * ================================================================
 * NusaProcure ENTERPRISE ERP v6.0 — PUBLIC DEMO RELEASE
 * NusaProcure Solutions | Sistem Manajemen Terpadu
 * Modules: Katalog, Penawaran, PO, Logistik, Tagihan, Keuangan, Pajak
 * ================================================================
 */

// ================================================================
// 1. HELPERS & FORMATTERS
// ================================================================
const fmt = {
    money: (v) => { const n = fmt.rawMoney(v); return 'Rp ' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n); },
    rawMoney: (str) => {
        if (typeof str === 'number') return Number.isFinite(str) ? str : 0;
        let value = String(str ?? '0').trim().replace(/[^\d,.-]/g, '');
        if (value.includes(',') && value.includes('.')) value = value.lastIndexOf(',') > value.lastIndexOf('.') ? value.replace(/\./g, '').replace(',', '.') : value.replace(/,/g, '');
        else if (value.includes(',')) value = value.replace(',', '.');
        else if ((value.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(value)) value = value.replace(/\./g, '');
        const n = Number(value); return Number.isFinite(n) ? n : 0;
    },
    date: (d) => { if(!d) return '-'; try { return new Date(d).toLocaleDateString('id-ID', {day:'2-digit',month:'short',year:'numeric'}); } catch(e) { return d; } },
    pct: (v) => (parseFloat(v)*100).toFixed(2) + '%',
    badge: (status) => {
        const map = {
            'Aktif':'success', 'Approved':'success', 'Lunas':'success', 'Delivered':'success', 'Completed':'success', 'Lengkap':'success', 'Selesai':'success',
            'Pending':'warning', 'Menunggu':'warning', 'Draft Penawaran':'warning', 'Dikirim':'warning',
            'Batal':'danger', 'Tidak Aktif':'danger',
            'Terkirim ke Klien':'info', 'Negosiasi Harga':'purple', 'PO Masuk / Diterima':'blue'
        };
        const labels = { 'Approved':'Disetujui', 'Pending':'Menunggu', 'Delivered':'Terkirim', 'Completed':'Selesai', 'Dikirim':'Dalam Pengiriman', 'Batal':'Dibatalkan', 'Tidak Aktif':'Tidak Aktif', 'PO Masuk / Diterima':'Order Diterima' };
        return `<span class="badge ${Object.prototype.hasOwnProperty.call(map, status) ? map[status] : 'gray'}">${escapeHTML(labels[status] || status || '-')}</span>`;
    },
    uid: (prefix = 'NPR') => `${prefix}-${Date.now().toString(36).toUpperCase().slice(-6)}`
};

const escapeHTML = (value) => String(value ?? '').replace(/[&<>\"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[ch]));
const num = (value) => { const n = Number(value); return Number.isFinite(n) ? n : 0; };
const sumBy = (rows, key) => rows.reduce((sum, row) => sum + num(row[key]), 0);
const calcNetMargin = ({ selisih_gross=0, operasional=0, admin_bank=0, pph=0, nilai_pembayaran=0 } = {}) => {
    const net = Math.round((num(selisih_gross) - num(operasional) - num(admin_bank) - num(pph)) * 100) / 100;
    const payment = num(nilai_pembayaran);
    return { margin_bersih: net, pct_margin: payment ? Number((net / payment).toFixed(6)) : 0 };
};

const API_CONFIG = { baseUrl: '/api/erp' };
const API_TABLE = { katalog:'katalog', vendor:'vendor', penawaran:'penawaran', po:'po', ops:'ops', sj:'sj', uang:'uang', pajak:'pajak' };

// ================================================================
// 2. DATABASE ENGINE
// ================================================================
const Database = {
    data: { katalog: [], vendor: [], penawaran: [], po: [], ops: [], sj: [], uang: [], pajak: [] },
    
    lastSyncedAt: null,
    connectionError: null,
    lastRefreshChanged: false,
    pendingRender: false,
    syncTimer: null,
    async refresh({ silent = false } = {}) {
        const response = await fetch(`${API_CONFIG.baseUrl}/sync-all`, { headers: { 'Accept':'application/json' }, cache:'no-store' });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Database demo tidak dapat diakses.');
        const incoming = result.data || {};
        this.lastRefreshChanged = Object.entries(incoming).some(([key, rows]) => JSON.stringify(this.data[key] || []) !== JSON.stringify(rows || []));
        this.data = { ...this.data, ...incoming };
        this.connectionError = null;
        this.lastSyncedAt = result.syncedAt || new Date().toISOString();
        const syncEl = document.getElementById('syncStatus');
        if (syncEl) { syncEl.textContent = 'Live · ' + new Date(this.lastSyncedAt).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}); syncEl.dataset.state='ok'; }
        App.checkNotifications();
        if (!silent && State.activeModule) App.navigateTo(State.activeModule);
        return this.data;
    },
    async init() {
        try { await this.refresh({ silent:true }); return true; }
        catch (e) { this.connectionError = e.message; const syncEl=document.getElementById('syncStatus'); if(syncEl){syncEl.textContent='Tidak terhubung';syncEl.dataset.state='error';} console.error('Gagal memuat database demo:', e); App.toast('Database demo tidak tersedia. Coba sambungkan kembali atau muat ulang beberapa saat lagi.', 'error'); return false; }
    },
    startAutoSync() {
        if (this.syncTimer) clearInterval(this.syncTimer);
        this.syncTimer = setInterval(async () => {
            if (document.hidden) return;
            const modalOpen = document.getElementById('modalData')?.classList.contains('open');
            const detailOpen = document.getElementById('panelDetail')?.classList.contains('open');
            if (modalOpen || detailOpen) return; // Do not interrupt an active form or detail review.
            try {
                await this.refresh({ silent:true });
                if (this.lastRefreshChanged) this.pendingRender = true;
                const editingNow = document.getElementById('modalData')?.classList.contains('open');
                const detailNow = document.getElementById('panelDetail')?.classList.contains('open');
                if (!editingNow && !detailNow && this.pendingRender && State.activeModule) {
                    const root = document.getElementById('appRoot'); const scrollTop = root?.scrollTop || 0;
                    this.pendingRender = false; App.navigateTo(State.activeModule);
                    if (root) root.scrollTop = scrollTop;
                }
            } catch (e) {
                this.connectionError = e.message;
                const syncEl = document.getElementById('syncStatus');
                if (syncEl) { syncEl.textContent = 'Koneksi tertunda'; syncEl.dataset.state='error'; }
                console.warn('Auto-sync tertunda:', e.message);
            }
        }, 30000);
    },
    get(key) { return this.data[key] || []; },
    getMap(key) {
        if(key === 'penawaran') {
            const map = { 'Draft Penawaran': [], 'Terkirim ke Klien': [], 'Negosiasi Harga': [], 'PO Masuk / Diterima': [] };
            (this.data.penawaran || []).forEach((p, idx) => {
                p._rawIndex = idx;
                const col = p.status_kanban || 'Draft Penawaran';
                if(map[col]) map[col].push(p);
            });
            return map;
        }
        return {};
    },
    async insert(key, row) {
        const response = await fetch(`${API_CONFIG.baseUrl}/${API_TABLE[key]}/create`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(row) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Gagal menyimpan data.');
        try { await this.refresh({ silent:true }); }
        catch (syncError) { console.warn('Data tersimpan, refresh tertunda:', syncError.message); if (result.data) this.data[key].unshift(result.data); }
    },
    async update(key, index, row, recordId = null) {
        const current = recordId !== null && recordId !== undefined
            ? this.data[key].find(item => String(item.id ?? item.no_po ?? item.no_do) === String(recordId))
            : this.data[key][index];
        if (!current) throw new Error('Data yang akan diperbarui tidak lagi tersedia. Muat ulang modul dan coba kembali.');
        const id = current.id ?? current.no_po ?? current.no_do;
        const response = await fetch(`${API_CONFIG.baseUrl}/${API_TABLE[key]}/update/${encodeURIComponent(id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(row) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Gagal memperbarui data.');
        try { await this.refresh({ silent:true }); }
        catch (syncError) {
            console.warn('Perubahan tersimpan, refresh tertunda:', syncError.message);
            const target = this.data[key].find(item => String(item.id ?? item.no_po ?? item.no_do) === String(id));
            if (target) Object.assign(target, result.data || row);
        }
    },
    async delete(key, index) {
        const current = this.data[key][index];
        const id = current.id || current.no_po || current.no_do;
        const response = await fetch(`${API_CONFIG.baseUrl}/${API_TABLE[key]}/delete/${encodeURIComponent(id)}`, { method: 'DELETE' });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Penghapusan tidak diizinkan.');
        await this.refresh({ silent:true });
    }
};

let State = { activeModule: null, activeProcess: null, editMode: false, editIndex: -1, editRecordId: null, deleteKey: null, deleteIndex: -1, chartInstances: {} };

// ================================================================
// 3. APP CORE & UTILS (Menghidupkan Notifikasi & Sortir)
// ================================================================
const App = {
    async init() {
        this.renderSidebar();
        this.startClock();
        let savedTheme = 'light';
        try { savedTheme = localStorage.getItem('nusaprocure-theme') || 'light'; } catch (_) {}
        if (savedTheme === 'dark') { document.body.setAttribute('data-theme','dark'); const themeIcon=document.getElementById('themeIcon'); if(themeIcon) themeIcon.className='fa-solid fa-sun'; }
        await Database.init();
        Database.startAutoSync();
        this.navigateTo('dashboard');
        setTimeout(() => document.getElementById('globalLoader')?.classList.add('hidden'), 800);
    },
    toggleSidebar() { const sidebar = document.getElementById('mainSidebar'); if (window.matchMedia('(max-width: 800px)').matches) sidebar.classList.toggle('mobile-open'); else sidebar.classList.toggle('collapsed'); },
    toggleTheme() {
        const body = document.body, icon = document.getElementById('themeIcon');
        if(body.getAttribute('data-theme') === 'dark') {
            body.removeAttribute('data-theme'); icon.className = 'fa-solid fa-moon'; try { localStorage.setItem('nusaprocure-theme','light'); } catch (_) {}
        } else {
            body.setAttribute('data-theme','dark'); icon.className = 'fa-solid fa-sun'; try { localStorage.setItem('nusaprocure-theme','dark'); } catch (_) {}
        }
    },
    startClock() {
        const tick = () => {
            const now = new Date();
            const el = document.getElementById('topbarClock');
            if(el) el.innerHTML = `<div class="topbar-clock"><i class="fa-regular fa-calendar"></i>${now.toLocaleDateString('id-ID',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})} &nbsp;|&nbsp; <i class="fa-regular fa-clock"></i>${now.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</div>`;
        };
        tick(); setInterval(tick, 1000);
    },
    toast(msg, type='info') {
        const c = document.getElementById('toast-container');
        const d = document.createElement('div');
        d.className = `toast ${['success','error','warning','info'].includes(type) ? type : 'info'}`;
        const icon = document.createElement('i'); icon.className = 'fa-solid fa-circle-info';
        const text = document.createElement('span'); text.textContent = String(msg ?? '');
        d.append(icon, text);
        c.appendChild(d); setTimeout(() => d.classList.add('show'), 10);
        setTimeout(() => { d.classList.remove('show'); setTimeout(() => d.remove(), 400); }, 3500);
    },
    
    // Fitur Notifikasi Pintar
    checkNotifications() {
        const poPending = Database.get('po').filter(p => p.status === 'Pending').length;
        const sjPending = Database.get('sj').filter(s => s.status === 'Pending').length;
        const total = poPending + sjPending;
        const dot = document.getElementById('notifDot');
        if(dot) dot.style.display = total > 0 ? 'block' : 'none';
    },
    showNotifications() {
        const panel = document.getElementById('notifPanel');
        const overlay = document.getElementById('notifOverlay');
        panel.classList.add('open'); overlay.classList.add('open');
        document.getElementById('notifDot').style.display = 'none';

        const po = Database.get('po').filter(p => p.status === 'Pending');
        const sj = Database.get('sj').filter(s => s.status === 'Pending');
        let html = '';
        
        if(po.length > 0) html += `<div class="notif-item warning" onclick="App.navigateTo('po'); App.closeNotifPanel()"><div class="notif-title"><i class="fa-solid fa-cart-shopping" style="color:var(--warning)"></i> Terdapat ${po.length} PO Pending</div><div class="notif-desc">Ada dokumen Purchase Order yang menunggu proses verifikasi dan approval.</div></div>`;
        if(sj.length > 0) html += `<div class="notif-item urgent" onclick="App.navigateTo('sj'); App.closeNotifPanel()"><div class="notif-title"><i class="fa-solid fa-truck-fast" style="color:var(--danger)"></i> ${sj.length} Surat Jalan Tertunda</div><div class="notif-desc">Segera proses pengiriman logistik untuk dokumen yang belum Delivered.</div></div>`;
        
        if(html === '') html = `<div class="empty-state" style="padding:40px 20px"><i class="fa-regular fa-bell-slash" style="font-size:32px;margin-bottom:10px;"></i><p>Sistem Aman</p><span>Belum ada notifikasi atau tugas tertunda.</span></div>`;
        
        document.getElementById('notifPanelBody').innerHTML = html;
    },
    closeNotifPanel() {
        document.getElementById('notifPanel').classList.remove('open');
        document.getElementById('notifOverlay').classList.remove('open');
    },

    // Fitur Sortir Tabel Canggih
    sortTable(tableId, colIndex, isNumber = false) {
        const table = document.getElementById(tableId);
        const tbody = table.querySelector('tbody');
        const rows = Array.from(tbody.querySelectorAll('tr:not(.tr-empty)'));
        const ths = table.querySelectorAll('th');
        const th = ths[colIndex];
        const isAsc = !th.classList.contains('sort-asc');

        ths.forEach(t => {
            t.classList.remove('sort-asc', 'sort-desc');
            const icon = t.querySelector('i');
            if(icon && t !== th) icon.className = 'fa-solid fa-sort';
        });

        th.classList.toggle('sort-asc', isAsc);
        th.classList.toggle('sort-desc', !isAsc);
        const thIcon = th.querySelector('i');
        if(thIcon) thIcon.className = isAsc ? 'fa-solid fa-sort-up' : 'fa-solid fa-sort-down';

        rows.sort((a, b) => {
            let valA = a.cells[colIndex].innerText.trim();
            let valB = b.cells[colIndex].innerText.trim();

            if (isNumber || valA.includes('Rp')) {
                valA = fmt.rawMoney(valA); valB = fmt.rawMoney(valB);
                return isAsc ? valA - valB : valB - valA;
            } else {
                return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
            }
        });
        rows.forEach(row => tbody.appendChild(row));
    },

    searchTable(inputId, tableId) {
        const filter = document.getElementById(inputId).value.toLowerCase();
        const rows = document.getElementById(tableId).getElementsByTagName('tbody')[0].getElementsByTagName('tr');
        for (let i = 0; i < rows.length; i++) {
            if(rows[i].classList.contains('tr-empty')) continue; 
            rows[i].style.display = rows[i].textContent.toLowerCase().includes(filter) ? "" : "none";
        }
    },

    renderSidebar() {
        const menu = document.getElementById('sidebarMenu');
        const NAV = [
            { section: null, items: [{ id:'dashboard', icon:'fa-chart-pie', label:'Dashboard' }] },
            { section: 'MASTER DATA & SOURCING', items: [{ id:'katalog', icon:'fa-boxes-stacked', label:'Katalog Produk' }, { id:'vendor', icon:'fa-handshake', label:'Vendor & Supplier' }, { id:'penawaran', icon:'fa-file-signature', label:'Pipeline Penawaran' }] },
            { section: 'ORDER FULFILLMENT', items: [{ id:'po', icon:'fa-cart-shopping', label:'Purchase Orders' }, { id:'sj', icon:'fa-truck-fast', label:'Pengiriman & DO' }] },
            { section: 'FINANCE & COST CONTROL', items: [{ id:'tagihan', icon:'fa-file-invoice', label:'Invoice & Tagihan' }, { id:'uang', icon:'fa-money-bill-transfer', label:'Penerimaan & Margin' }, { id:'ops', icon:'fa-receipt', label:'Biaya Operasional' }] },
            { section: 'TAX & REPORTING', items: [{ id:'pajak', icon:'fa-building-columns', label:'Administrasi Pajak' }, { id:'rekap', icon:'fa-chart-bar', label:'Laporan & Analitik' }] }
        ];
        let html = '';
        NAV.forEach(g => {
            if(g.section) html += `<div class="nav-category">${g.section}</div>`;
            g.items.forEach(i => { html += `<button type="button" class="nav-item" id="nav-${i.id}" onclick="App.navigateTo('${i.id}')" aria-label="Buka ${i.label}"><i class="fa-solid ${i.icon}" aria-hidden="true"></i><span class="nav-text">${i.label}</span></button>`; });
        });
        menu.innerHTML = html;
    },
    setActive(id) { document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active')); document.getElementById(`nav-${id}`)?.classList.add('active'); },
    
    navigateTo(modId) {
        Object.values(State.chartInstances).forEach(c => { try { c.destroy(); } catch(e){} }); State.chartInstances = {};
        State.activeModule = modId; this.setActive(modId); document.getElementById('mainSidebar')?.classList.remove('mobile-open');
        const titles = { dashboard:'Dashboard', katalog:'Katalog Produk', vendor:'Vendor & Supplier', penawaran:'Pipeline Penawaran', po:'Purchase Orders', sj:'Pengiriman & Surat Jalan', tagihan:'Invoice & Tagihan', uang:'Penerimaan & Margin', ops:'Biaya Operasional', pajak:'Administrasi Pajak', rekap:'Laporan & Analitik' };
        const breadcrumb = document.getElementById('breadcrumbs'); if (breadcrumb) breadcrumb.textContent = titles[modId] || 'NusaProcure One';
        const root = document.getElementById('appRoot');
        
        switch(modId) {
            case 'dashboard': this.renderDashboard(root); break;
            case 'katalog': this.renderKatalog(root); break;
            case 'vendor': this.renderVendor(root); break;
            case 'penawaran': this.renderPenawaran(root); break;
            case 'po': this.renderPO(root); break;
            case 'sj': this.renderSJ(root); break;
            case 'uang': this.renderUang(root); break;
            case 'ops': this.renderOps(root); break;
            case 'pajak': this.renderPajak(root); break;
            case 'tagihan': this.renderTagihan(root); break;
            case 'rekap': this.renderRekap(root); break;
            default: root.innerHTML = `<p>Modul belum tersedia.</p>`;
        }
    },

    // Helper: Header Tabel Sortable
    _th(label, index, isNum=false) {
        return `<th style="cursor:pointer; user-select:none;" onclick="App.sortTable(this.closest('table').id, ${index}, ${isNum})">${label} <i class="fa-solid fa-sort" style="opacity:0.3; margin-left:4px; font-size:10px;"></i></th>`;
    },
    _emptyState(colSpan, icon, title, desc) {
        return `<tr class="tr-empty"><td colspan="${colSpan}"><div class="empty-state"><i class="fa-solid ${icon}"></i><p>${title}</p><span>${desc}</span></div></td></tr>`;
    },

    // ================================================================
    // 4. RENDERS (SORTABLE, CLICKABLE ROWS & ACTIONS)
    // ================================================================
    renderDashboard(root) {
        const po = Database.get('po'), uang = Database.get('uang'), sj = Database.get('sj');
        const tPencairan = sumBy(uang, 'nilai_pembayaran');
        const tMargin = sumBy(uang, 'margin_bersih');
        const avgMargin = uang.length ? sumBy(uang, 'pct_margin') / uang.length : 0;
        const recentUang = [...uang].sort((a,b) => new Date(b.tgl_pembayaran) - new Date(a.tgl_pembayaran)).slice(0, 5);

        root.innerHTML = `
        <div class="fade-in-up">
          <div class="dash-welcome">
            <div class="dash-welcome-title">Selamat Datang di NusaProcure One 👋</div>
            <div class="dash-welcome-sub">Jelajahi alur procurement, operasional, dan keuangan dalam lingkungan demonstrasi bersama.</div>
          </div>

          <div class="stats-grid stagger" style="margin-bottom: 24px;">
            <div class="stat-card"><div class="sc-header"><div class="sc-icon blue"><i class="fa-solid fa-money-bill-wave"></i></div></div><div class="sc-label">Total Pencairan</div><div class="sc-value money-blue">${fmt.money(tPencairan)}</div><div class="sc-sub">Dari ${uang.length} catatan pembayaran</div></div>
            <div class="stat-card"><div class="sc-header"><div class="sc-icon green"><i class="fa-solid fa-chart-line"></i></div></div><div class="sc-label">Margin Bersih</div><div class="sc-value money-green">${fmt.money(tMargin)}</div><div class="sc-sub">Rata-rata ${(avgMargin*100).toFixed(1)}% margin</div></div>
            <div class="stat-card"><div class="sc-header"><div class="sc-icon orange"><i class="fa-solid fa-cart-shopping"></i></div></div><div class="sc-label">Total Purchase Order</div><div class="sc-value">${po.length} Dokumen</div><div class="sc-sub">${po.filter(p=>p.status==='Pending').length} menunggu persetujuan</div></div>
            <div class="stat-card"><div class="sc-header"><div class="sc-icon teal"><i class="fa-solid fa-truck-fast"></i></div></div><div class="sc-label">Logistik & Pengiriman</div><div class="sc-value">${sj.length} Surat Jalan</div><div class="sc-sub">${sj.filter(s=>s.status==='Delivered').length} terkirim selesai</div></div>
          </div>

          <div class="dash-grid" style="grid-template-columns: 2fr 1fr;">
            <div class="card fade-in">
              <div class="card-header"><div class="card-title"><i class="fa-solid fa-chart-simple"></i> Analitik Pencairan & Margin</div></div>
              <div class="card-body">
                ${uang.length ? `<div class="chart-container" style="height:280px"><canvas id="chartPencairan"></canvas></div>` : `<div class="empty-state" style="padding: 40px 0;"><i class="fa-solid fa-chart-line" style="font-size:36px;color:#cbd5e1;margin-bottom:10px;"></i><p style="color:#64748b;font-weight:600;">Belum ada grafik pencairan</p><span style="font-size:12px;color:#94a3b8;">Input data uang masuk untuk melihat grafik.</span></div>`}
              </div>
            </div>
            
            <div class="card fade-in">
              <div class="card-header"><div class="card-title"><i class="fa-solid fa-bolt"></i> Riwayat Pencairan</div></div>
              <div class="card-body" style="padding: 0;">
                ${recentUang.length ? `
                <div class="recent-list" style="padding: 0 20px;">
                  ${recentUang.map(r => `
                    <div class="recent-item" onclick="App.navigateTo('uang')">
                      <div class="ri-icon" style="background: rgba(5,150,105,0.1); color: var(--success);"><i class="fa-solid fa-check-double"></i></div>
                      <div class="ri-info">
                        <div class="ri-title">${String(r.no_inv_ref || '').startsWith('INV-') ? escapeHTML(r.no_inv_ref) : `INV-${escapeHTML(r.no_inv_ref)}`}</div>
                        <div class="ri-sub">PO: ${escapeHTML(r.no_po_ref)} • ${fmt.date(r.tgl_pembayaran)}</div>
                      </div>
                      <div class="ri-value money money-green" style="font-size:12px;">+ ${fmt.money(r.margin_bersih)}</div>
                    </div>
                  `).join('')}
                </div>` : `<div class="empty-state" style="padding: 40px 0;"><i class="fa-solid fa-clock-rotate-left" style="font-size:36px;color:#cbd5e1;margin-bottom:10px;"></i><p style="color:#64748b;font-weight:600;">Belum ada riwayat</p></div>`}
              </div>
            </div>
          </div>
        </div>`;
        setTimeout(() => this._initDashCharts(), 150);
    },
    
    _initDashCharts() {
        const ctx = document.getElementById('chartPencairan');
        if(ctx) {
            if (typeof Chart === 'undefined') { this.toast('Library grafik belum termuat. Muat ulang halaman untuk mencoba kembali.', 'warning'); return; }
            const data = Database.get('uang').slice(0, 8).reverse();
            State.chartInstances.c1 = new Chart(ctx, {
                type: 'bar',
                data: { labels: data.map(r => r.no_po_ref ? r.no_po_ref.substring(0,8)+'...' : `INV-${escapeHTML(r.no_inv_ref)}`), datasets: [ { label: 'Pencairan (Rp)', data: data.map(r => num(r.nilai_pembayaran)), backgroundColor: '#3b82f6', borderRadius: 4 }, { label: 'Margin Bersih (Rp)', data: data.map(r => num(r.margin_bersih)), backgroundColor: '#10b981', borderRadius: 4 } ] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true, grid: { borderDash: [2, 4], color: '#e2e8f0' } }, x: { grid: { display: false } } } }
            });
        }
    },

    renderKatalog(root) {
        const data = Database.get('katalog');
        root.innerHTML = `
        <div class="fade-in-up">
          <div class="page-header"><div><div class="page-title">Katalog Produk</div><div class="page-desc">Master data produk untuk penawaran (Klik baris untuk detail)</div></div><button class="btn-primary" onclick="App.openAddForm('katalog')"><i class="fa-solid fa-plus"></i> Tambah Produk</button></div>
          <div class="table-card">
            <div class="table-toolbar">
              <div class="table-title"><i class="fa-solid fa-boxes-stacked" style="color:var(--primary-light)"></i> Daftar Produk &nbsp;<span class="table-count">${data.length} Item</span></div>
              <div class="table-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="searchKatalog" placeholder="Cari nama produk..." onkeyup="App.searchTable('searchKatalog', 'tblKatalog')"></div>
            </div>
            <div class="table-wrapper">
              <table id="tblKatalog"><thead><tr>${this._th('ID',0)}${this._th('Nama Produk',1)}${this._th('Kategori',2)}${this._th('Harga Beli',3,true)}${this._th('Harga Jual',4,true)}${this._th('Stok',5,true)}${this._th('Status',6)}<th class="col-actions">Aksi</th></tr></thead>
              <tbody>
                ${data.length === 0 ? this._emptyState(8, 'fa-box-open', 'Katalog Masih Kosong', 'Silakan klik Tambah Produk untuk memulai.') : 
                data.map((r,i) => `<tr onclick="App.openDetail('katalog', ${i})"><td><code>${escapeHTML(r.id)}</code></td><td><strong>${escapeHTML(r.nama)}</strong></td><td><span class="badge blue">${escapeHTML(r.kategori)}</span></td><td class="money">${fmt.money(r.harga_beli)}</td><td class="money money-blue">${fmt.money(r.harga_jual)}</td><td>${r.stok} ${escapeHTML(r.satuan)}</td><td>${fmt.badge(r.status)}</td><td class="col-actions"><div class="action-group">
                <button class="btn-icon edit" title="Edit Data" onclick="event.stopPropagation(); App.openEditForm('katalog',${i})"><i class="fa-solid fa-pen"></i></button>
                </div></td></tr>`).join('')}
              </tbody></table>
            </div>
          </div>
        </div>`;
    },

    renderVendor(root) {
        const data = Database.get('vendor');
        root.innerHTML = `
        <div class="fade-in-up">
          <div class="page-header"><div><div class="page-title">Data Vendor / Supplier</div></div><button class="btn-primary" onclick="App.openAddForm('vendor')"><i class="fa-solid fa-plus"></i> Tambah Vendor</button></div>
          <div class="table-card">
            <div class="table-toolbar">
              <div class="table-title"><i class="fa-solid fa-handshake" style="color:var(--primary-light)"></i> Daftar Rekanan &nbsp;<span class="table-count">${data.length} Mitra</span></div>
              <div class="table-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="searchVendor" placeholder="Cari nama vendor..." onkeyup="App.searchTable('searchVendor', 'tblVendor')"></div>
            </div>
            <div class="table-wrapper">
            <table id="tblVendor"><thead><tr>${this._th('ID',0)}${this._th('Nama Vendor',1)}${this._th('Kontak',2)}${this._th('Kategori',3)}${this._th('Status',4)}<th class="col-actions">Aksi</th></tr></thead>
            <tbody>
              ${data.length === 0 ? this._emptyState(6, 'fa-address-book', 'Data Vendor Kosong', 'Database kemitraan belum memiliki data.') : 
              data.map((r,i) => `<tr onclick="App.openDetail('vendor', ${i})"><td><code>${escapeHTML(r.id)}</code></td><td><strong>${escapeHTML(r.nama)}</strong></td><td>${escapeHTML(r.kontak)}</td><td><span class="badge blue">${escapeHTML(r.kategori)}</span></td><td>${fmt.badge(r.status)}</td><td class="col-actions"><div class="action-group">
              <button class="btn-icon edit" title="Edit Data" onclick="event.stopPropagation(); App.openEditForm('vendor',${i})"><i class="fa-solid fa-pen"></i></button>
              </div></td></tr>`).join('')}
            </tbody></table>
          </div></div>
        </div>`;
    },

    renderPenawaran(root) {
        const kanban = Database.getMap('penawaran');
        const COL_COLORS = { 'Draft Penawaran':'orange', 'Terkirim ke Klien':'info', 'Negosiasi Harga':'purple', 'PO Masuk / Diterima':'success' };
        let html = `<div class="fade-in-up"><div class="page-header"><div><div class="page-title">Pipeline Surat Penawaran</div></div><button class="btn-primary" onclick="App.openAddForm('penawaran')"><i class="fa-solid fa-plus"></i> Buat Penawaran Baru</button></div><div class="kanban-board">`;
        Object.keys(COL_COLORS).forEach(col => {
            const cards = kanban[col] || [];
            html += `<div class="kanban-col"><div class="kanban-col-header"><span class="kanban-col-title"><span class="badge ${COL_COLORS[col]}">&bull;</span> ${col}</span><span class="kanban-col-count">${cards.length}</span></div>`;
            if (cards.length === 0) {
                html += `<div style="text-align:center;padding:30px 10px;color:var(--text-light);font-size:12px;font-weight:600;background:rgba(255,255,255,0.4);border-radius:8px;border:1px dashed var(--border);">Tidak ada item</div>`;
            } else {
                html += cards.map(c => `
                    <div class="kanban-card" onclick="App.openDetail('penawaran', ${c._rawIndex})">
                      <div class="kc-id">${escapeHTML(c.id)}</div><div class="kc-title">${escapeHTML(c.klien)}</div>
                      <div class="kc-meta"><span class="badge blue">${fmt.money(c.nilai)}</span></div>
                      <div class="kc-actions" style="margin-top:12px; justify-content: flex-end;">
                        <button class="btn-icon pdf" title="Cetak Surat Penawaran PDF" onclick="event.stopPropagation(); App.generateItemPDF('penawaran',${c._rawIndex});"><i class="fa-solid fa-file-pdf"></i></button>
                        <button class="btn-icon edit" title="Edit Penawaran" onclick="event.stopPropagation(); App.openEditForm('penawaran',${c._rawIndex});"><i class="fa-solid fa-pen"></i></button>
                      </div>
                    </div>`).join('');
            }
            html += `</div>`;
        });
        root.innerHTML = html + `</div></div>`;
    },

    renderPO(root) {
        const data = Database.get('po');
        root.innerHTML = `
        <div class="fade-in-up">
          <div class="page-header"><div><div class="page-title">Data Purchase Order (PO)</div></div><button class="btn-primary" onclick="App.openAddForm('po')"><i class="fa-solid fa-plus"></i> Input PO Baru</button></div>
          <div class="table-card">
            <div class="table-toolbar">
              <div class="table-title"><i class="fa-solid fa-cart-shopping" style="color:var(--primary-light)"></i> Daftar Order Masuk &nbsp;<span class="table-count">${data.length} PO</span></div>
              <div class="table-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="searchPO" placeholder="Cari No PO / Klien..." onkeyup="App.searchTable('searchPO', 'tblPO')"></div>
            </div>
            <div class="table-wrapper">
            <table id="tblPO"><thead><tr>${this._th('No PO',0)}${this._th('Klien / Instansi',1)}${this._th('Tgl PO',2)}${this._th('Nilai PO',3,true)}${this._th('Nilai Tagihan',4,true)}${this._th('Margin Bruto',5,true)}${this._th('Status',6)}<th class="col-actions">Aksi</th></tr></thead>
            <tbody>
              ${data.length === 0 ? this._emptyState(8, 'fa-file-invoice-dollar', 'Belum Ada PO Masuk', 'Database PO kosong. Silakan input dari klien.') : 
              data.map((r,i) => `<tr onclick="App.openDetail('po', ${i})"><td><strong>${escapeHTML(r.no_po)}</strong></td><td>${escapeHTML(r.klien)}</td><td>${fmt.date(r.tgl_po)}</td><td class="money">${fmt.money(r.nilai_po)}</td><td class="money money-blue">${fmt.money(r.nilai_tagihan)}</td><td class="money money-green">${fmt.money(r.selisih)}</td><td>${fmt.badge(r.status)}</td><td class="col-actions"><div class="action-group">
              <button class="btn-icon edit" title="Edit PO" onclick="event.stopPropagation(); App.openEditForm('po',${i})"><i class="fa-solid fa-pen"></i></button>
              </div></td></tr>`).join('')}
            </tbody></table>
          </div></div>
        </div>`;
    },

    renderSJ(root) {
        const data = Database.get('sj');
        root.innerHTML = `
        <div class="fade-in-up">
          <div class="page-header"><div><div class="page-title">Surat Jalan & DO</div></div><button class="btn-primary" onclick="App.openAddForm('sj')"><i class="fa-solid fa-plus"></i> Buat Surat Jalan</button></div>
          <div class="table-card">
            <div class="table-toolbar">
              <div class="table-title"><i class="fa-solid fa-truck-fast" style="color:var(--primary-light)"></i> Logistik Distribusi &nbsp;<span class="table-count">${data.length} Dokumen</span></div>
              <div class="table-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="searchSJ" placeholder="Cari No DO / PO..." onkeyup="App.searchTable('searchSJ', 'tblSJ')"></div>
            </div>
            <div class="table-wrapper">
            <table id="tblSJ"><thead><tr>${this._th('No DO',0)}${this._th('No PO Ref',1)}${this._th('Tgl Kirim',2)}${this._th('Ekspedisi',3)}${this._th('Penerima',4)}${this._th('Status',5)}<th class="col-actions">Aksi</th></tr></thead>
            <tbody>
              ${data.length === 0 ? this._emptyState(7, 'fa-truck-ramp-box', 'Belum Ada Surat Jalan', 'Tidak ada data pengiriman atau DO yang tercatat.') :
              data.map((r,i) => `<tr onclick="App.openDetail('sj', ${i})"><td><strong>${escapeHTML(r.no_do)}</strong></td><td><code>${escapeHTML(r.no_po_ref)}</code></td><td>${fmt.date(r.tgl_kirim)}</td><td>${escapeHTML(r.ekspedisi)}</td><td>${escapeHTML(r.penerima)}</td><td>${fmt.badge(r.status)}</td><td class="col-actions"><div class="action-group">
              <button class="btn-icon edit" title="Edit Surat Jalan" onclick="event.stopPropagation(); App.openEditForm('sj',${i})"><i class="fa-solid fa-pen"></i></button>
              </div></td></tr>`).join('')}
            </tbody></table>
          </div></div>
        </div>`;
    },

    renderTagihan(root) {
        const data = Database.get('po').filter(r => r.status === 'Approved' || r.status === 'Completed' || r.nilai_tagihan > 0);
        root.innerHTML = `
        <div class="fade-in-up">
          <div class="page-header"><div><div class="page-title">Penerbitan Tagihan / Invoice</div></div></div>
          <div class="table-card">
            <div class="table-toolbar">
              <div class="table-title"><i class="fa-solid fa-file-invoice" style="color:var(--primary-light)"></i> Daftar PO Yang Dapat Ditagih</div>
              <div class="table-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="searchInv" placeholder="Cari Klien / Invoice..." onkeyup="App.searchTable('searchInv', 'tblInv')"></div>
            </div>
            <div class="table-wrapper">
            <table id="tblInv"><thead><tr>${this._th('No Invoice',0)}${this._th('Ref PO',1)}${this._th('Klien Tujuan',2)}${this._th('Tgl Tagihan',3)}${this._th('Nilai Tagihan',4,true)}${this._th('Status PO',5)}<th class="col-actions">Aksi</th></tr></thead>
            <tbody>
              ${data.length === 0 ? this._emptyState(7, 'fa-receipt', 'Tidak Ada Tagihan Aktif', 'Belum ada PO yang masuk fase Approved/Tagihan.') :
              data.map((r,i) => {
                const realIdx = Database.get('po').findIndex(p => p.no_po === r.no_po);
                return `<tr onclick="App.openDetail('po', ${realIdx})"><td><strong>${escapeHTML(r.no_inv || '-')}</strong></td><td><code>${escapeHTML(r.no_po)}</code></td><td>${escapeHTML(r.klien)}</td><td>${fmt.date(r.tgl_tagihan)}</td><td class="money money-blue">${fmt.money(r.nilai_tagihan)}</td><td>${fmt.badge(r.status)}</td><td class="col-actions"><div class="action-group">
                <button class="btn-icon edit" title="Edit Invoice" onclick="event.stopPropagation(); App.openEditForm('po',${realIdx})"><i class="fa-solid fa-pen"></i></button>
                </div></td></tr>`;
            }).join('')}
            </tbody></table>
          </div></div>
        </div>`;
    },

    renderUang(root) {
        const data = Database.get('uang');
        root.innerHTML = `
        <div class="fade-in-up">
          <div class="page-header"><div><div class="page-title">Uang Masuk & Rekap Margin</div></div><button class="btn-primary" onclick="App.openAddForm('uang')"><i class="fa-solid fa-plus"></i> Input Pencairan</button></div>
          <div class="table-card">
            <div class="table-toolbar">
              <div class="table-title"><i class="fa-solid fa-money-bill-transfer" style="color:var(--primary-light)"></i> Riwayat Pencairan Dana &nbsp;<span class="table-count">${data.length} Transaksi</span></div>
              <div class="table-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="searchUang" placeholder="Cari No INV / PO..." onkeyup="App.searchTable('searchUang', 'tblUang')"></div>
            </div>
            <div class="table-wrapper">
            <table id="tblUang"><thead><tr>${this._th('No INV',0)}${this._th('No PO Ref',1)}${this._th('Tgl Bayar',2)}${this._th('Nilai Pembayaran',3,true)}${this._th('Ops Total',4,true)}${this._th('PPh Final',5,true)}${this._th('Margin Bersih',6,true)}<th class="col-actions">Aksi</th></tr></thead>
            <tbody>
              ${data.length === 0 ? this._emptyState(8, 'fa-vault', 'Belum Ada Transaksi Pencairan', 'Silakan input pencairan dana dari klien.') :
              data.map((r,i) => `<tr onclick="App.openDetail('uang', ${i})"><td><strong>${String(r.no_inv_ref || '').startsWith('INV-') ? escapeHTML(r.no_inv_ref) : `INV-${escapeHTML(r.no_inv_ref)}`}</strong></td><td><code>${escapeHTML(r.no_po_ref)}</code></td><td>${fmt.date(r.tgl_pembayaran)}</td><td class="money money-blue">${fmt.money(r.nilai_pembayaran)}</td><td class="money money-orange">${fmt.money(r.operasional)}</td><td class="money money-red">${fmt.money(r.pph)}</td><td class="money money-green">${fmt.money(r.margin_bersih)}</td><td class="col-actions"><div class="action-group">
              <button class="btn-icon edit" onclick="event.stopPropagation(); App.openEditForm('uang',${i})"><i class="fa-solid fa-pen"></i></button>
              </div></td></tr>`).join('')}
            </tbody></table>
          </div></div>
        </div>`;
    },

    renderOps(root) {
        const data = Database.get('ops');
        root.innerHTML = `
        <div class="fade-in-up">
          <div class="page-header"><div><div class="page-title">Biaya Operasional Lapangan</div></div><button class="btn-primary" onclick="App.openAddForm('ops')"><i class="fa-solid fa-plus"></i> Input Pengeluaran</button></div>
          <div class="table-card">
            <div class="table-toolbar">
              <div class="table-title"><i class="fa-solid fa-receipt" style="color:var(--primary-light)"></i> Daftar Pengeluaran Operasional &nbsp;<span class="table-count">${data.length} Catatan</span></div>
              <div class="table-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="searchOps" placeholder="Cari keterangan / PO..." onkeyup="App.searchTable('searchOps', 'tblOps')"></div>
            </div>
            <div class="table-wrapper">
            <table id="tblOps"><thead><tr>${this._th('ID',0)}${this._th('No PO Ref',1)}${this._th('Tgl Keluar',2)}${this._th('Keterangan',3)}${this._th('Biaya Ops',4,true)}${this._th('Admin Bank',5,true)}${this._th('Status',6)}<th class="col-actions">Aksi</th></tr></thead>
            <tbody>
              ${data.length === 0 ? this._emptyState(8, 'fa-wallet', 'Log Operasional Kosong', 'Tidak ada data biaya operasional yang tercatat.') :
              data.map((r,i) => `<tr onclick="App.openDetail('ops', ${i})"><td><code>#${escapeHTML(r.id)}</code></td><td><strong>${escapeHTML(r.no_po_ref)}</strong></td><td>${fmt.date(r.tgl_byr_order)}</td><td>${escapeHTML(r.keterangan)}</td><td class="money money-orange">${fmt.money(r.operasional)}</td><td class="money">${fmt.money(r.admin_bank)}</td><td>${fmt.badge(r.status)}</td><td class="col-actions"><div class="action-group">
              <button class="btn-icon edit" onclick="event.stopPropagation(); App.openEditForm('ops',${i})"><i class="fa-solid fa-pen"></i></button>
              </div></td></tr>`).join('')}
            </tbody></table>
          </div></div>
        </div>`;
    },

    renderPajak(root) {
        const data = Database.get('pajak');
        root.innerHTML = `
        <div class="fade-in-up">
          <div class="page-header"><div><div class="page-title">Manajemen Laporan Pajak</div></div><button class="btn-primary" onclick="App.openAddForm('pajak')"><i class="fa-solid fa-plus"></i> Input Data Pajak</button></div>
          <div class="table-card">
            <div class="table-toolbar">
              <div class="table-title"><i class="fa-solid fa-building-columns" style="color:var(--primary-light)"></i> Daftar Rekapitulasi Pajak &nbsp;<span class="table-count">${data.length} Bukti</span></div>
              <div class="table-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="searchPajak" placeholder="Cari No PO / Status..." onkeyup="App.searchTable('searchPajak', 'tblPajak')"></div>
            </div>
            <div class="table-wrapper">
            <table id="tblPajak"><thead><tr>${this._th('No PO Ref',0)}${this._th('Jenis Tagihan',1)}${this._th('Tgl Setor',2)}${this._th('PPN Masuk',3,true)}${this._th('PPN Keluar',4,true)}${this._th('PPh Dibayar',5,true)}${this._th('Status',6)}<th class="col-actions">Aksi</th></tr></thead>
            <tbody>
              ${data.length === 0 ? this._emptyState(8, 'fa-file-invoice', 'Belum Ada Arsip Pajak', 'Data pajak perusahaan belum tersedia.') :
              data.map((r,i) => `<tr onclick="App.openDetail('pajak', ${i})"><td><strong>${escapeHTML(r.no_po_ref)}</strong></td><td>${escapeHTML(r.jenis_tagihan)}</td><td>${fmt.date(r.tgl_byr_pajak)}</td><td class="money">${fmt.money(r.ppn_masuk)}</td><td class="money">${fmt.money(r.ppn_keluar)}</td><td class="money money-red">${fmt.money(r.pph)}</td><td>${fmt.badge(r.status)}</td><td class="col-actions"><div class="action-group">
              <button class="btn-icon edit" onclick="event.stopPropagation(); App.openEditForm('pajak',${i})"><i class="fa-solid fa-pen"></i></button>
              </div></td></tr>`).join('')}
            </tbody></table>
          </div></div>
        </div>`;
    },

    renderRekap(root) {
        const po = Database.get('po'), uang = Database.get('uang');
        root.innerHTML = `
        <div class="fade-in-up">
          <div class="page-header"><div><div class="page-title">Ringkasan & Analitik Pengadaan</div></div><div class="page-header-actions"><button class="btn-secondary" onclick="App.exportRekapCSV()"><i class="fa-solid fa-file-csv"></i> Export CSV</button><button class="btn-primary" onclick="App.generateRekapPDF()"><i class="fa-solid fa-file-pdf"></i> Export Laporan PDF</button></div></div>
          <div class="dash-grid"><div class="card fade-in" style="grid-column: 1 / -1;"><div class="card-header"><div class="card-title">Ringkasan Kinerja Keuangan NusaProcure</div></div>
            <div class="card-body" style="display:flex;flex-wrap:wrap;gap:15px;">
              ${[{ label:'Total Purchase Order', val: po.length + ' PO Dokumen', color:'blue' }, { label:'Total Kumulatif Pencairan', val: fmt.money(sumBy(uang, 'nilai_pembayaran')), color:'blue' }, { label:'Total Profit Margin Bersih', val: fmt.money(sumBy(uang, 'margin_bersih')), color:'green' }].map(item => `
                <div style="flex:1;padding:20px;background:var(--bg-muted);border:1px solid var(--border);border-radius:8px;box-shadow:inset 0 2px 4px rgba(0,0,0,0.02)"><span style="font-size:12px;color:var(--text-muted);display:block;margin-bottom:8px;font-weight:600">${item.label}</span><span class="money badge ${item.color}" style="font-size:18px;padding:6px 12px;">${item.val}</span></div>`).join('')}
            </div>
          </div></div>
        </div>`;
    },

    // ================================================================
    // 5. FORM CONFIGURATION & CRUD LOGIC
    // ================================================================
    _getFormConfig(dbKey, editData) {
        const v = (field) => editData ? (editData[field] !== undefined ? editData[field] : '') : '';
        const FORMS = {
            katalog: { title: editData ? 'Edit Produk' : 'Tambah Produk Baru', fields: [{ name:'id', label:'ID Item', type:'text', req:true, val:v('id') }, { name:'nama', label:'Nama Produk', type:'text', req:true, val:v('nama'), full:true }, { name:'kategori', label:'Kategori', type:'text', val:v('kategori') }, { name:'satuan', label:'Satuan', type:'text', val:v('satuan') }, { name:'harga_beli', label:'Harga Beli (Rp)', type:'number', val:v('harga_beli') }, { name:'harga_jual', label:'Harga Jual (Rp)', type:'number', val:v('harga_jual') }, { name:'stok', label:'Stok', type:'number', val:v('stok') }, { name:'vendor', label:'Nama Vendor', type:'text', val:v('vendor') }, { name:'status', label:'Status', type:'select', options:['Aktif','Tidak Aktif'], val:v('status') }] },
            vendor: { title: editData ? 'Edit Vendor' : 'Tambah Vendor Baru', fields: [{ name:'id', label:'ID Vendor', type:'text', req:true, val:v('id') }, { name:'nama', label:'Nama Vendor Perusahaan', type:'text', req:true, val:v('nama'), full:true }, { name:'kontak', label:'Nomor Kontak', type:'text', val:v('kontak') }, { name:'email', label:'Alamat Email', type:'email', val:v('email') }, { name:'alamat', label:'Alamat Lengkap', type:'textarea', val:v('alamat'), full:true }, { name:'kategori', label:'Kategori Bisnis', type:'text', val:v('kategori') }, { name:'status', label:'Status Kemitraan', type:'select', options:['Aktif','Tidak Aktif'], val:v('status') }] },
            penawaran: { title: 'Formulir Surat Penawaran', fields: [{ name:'id', label:'Nomor SPH (Auto)', type:'text', val:v('id') }, { name:'klien', label:'Nama Klien / Instansi', type:'text', req:true, val:v('klien'), full:true }, { name:'deskripsi', label:'Deskripsi Pengadaan', type:'textarea', val:v('deskripsi'), full:true }, { name:'nilai', label:'Estimasi Nilai (Rp)', type:'number', val:v('nilai') }, { name:'tgl_buat', label:'Tanggal Penawaran', type:'date', val:v('tgl_buat') }, { name:'status_kanban', label:'Status Pipeline', type:'select', options:['Draft Penawaran','Terkirim ke Klien','Negosiasi Harga','PO Masuk / Diterima'], val:v('status_kanban') || 'Draft Penawaran' }] },
            po: { title: 'Dokumen Purchase Order (PO)', fields: [{ name:'no_po', label:'Nomor Purchase Order', type:'text', req:true, val:v('no_po') }, { name:'no_inv', label:'Nomor Invoice / Tagihan', type:'text', val:v('no_inv') }, { name:'klien', label:'Organisasi / Pemesan', type:'text', req:true, val:v('klien'), full:true }, { name:'tgl_po', label:'Tanggal Terbit PO', type:'date', val:v('tgl_po') }, { name:'tgl_tagihan', label:'Tanggal Tagihan', type:'date', val:v('tgl_tagihan') }, { name:'nilai_po', label:'Nilai Keseluruhan PO (Rp)', type:'number', val:v('nilai_po') }, { name:'nilai_tagihan', label:'Nilai Ditagihkan (Rp)', type:'number', val:v('nilai_tagihan') }, { name:'nilai_order', label:'Nilai Order Ke Vendor (Rp)', type:'number', val:v('nilai_order') }, { name:'platform', label:'Platform Pembelian', type:'select', options:['E-Katalog','Inaproc','Langsung'], val:v('platform') }, { name:'status', label:'Status PO', type:'select', options:['Approved','Pending','Selesai','Batal'], val:v('status') || 'Pending' }] },
            sj: { title: 'Formulir Surat Jalan & DO', fields: [{ name:'no_do', label:'Nomor DO/SJ', type:'text', req:true, val:v('no_do') }, { name:'no_po_ref', label:'Referensi No PO', type:'text', val:v('no_po_ref') }, { name:'pengirim', label:'Gudang Pengirim', type:'text', val:v('pengirim') }, { name:'penerima', label:'Nama Klien / Penerima', type:'text', val:v('penerima'), full:true }, { name:'ekspedisi', label:'Jasa Ekspedisi / Driver', type:'text', val:v('ekspedisi') }, { name:'tgl_kirim', label:'Tanggal Pengiriman', type:'date', val:v('tgl_kirim') }, { name:'kondisi', label:'Kondisi Barang', type:'text', val:v('kondisi') || 'Lengkap' }, { name:'status', label:'Status Pengiriman', type:'select', options:['Delivered','Pending','Dikirim'], val:v('status') }] },
            uang: { title: 'Laporan Pencairan & Margin', fields: [{ name:'no_inv_ref', label:'Referensi No Invoice', type:'text', req:true, val:v('no_inv_ref') }, { name:'no_po_ref', label:'Referensi No PO', type:'text', val:v('no_po_ref') }, { name:'tgl_pembayaran', label:'Tanggal Dana Cair', type:'date', val:v('tgl_pembayaran') }, { name:'nilai_pembayaran', label:'Total Dana Cair (Rp)', type:'number', val:v('nilai_pembayaran') }, { name:'selisih_gross', label:'Margin Kotor/Selisih (Rp)', type:'number', val:v('selisih_gross') }, { name:'operasional', label:'Total Biaya Operasional (Rp)', type:'number', val:v('operasional') }, { name:'admin_bank', label:'Biaya Administrasi Bank (Rp)', type:'number', val:v('admin_bank') }, { name:'pph', label:'PPh Tercatat (Rp)', type:'number', val:v('pph') }, { name:'margin_bersih', label:'Margin Bersih (Dihitung Otomatis)', type:'number', val:v('margin_bersih'), readonly:true, allowNegative:true }, { name:'pct_margin', label:'Persentase Margin (Dihitung Otomatis)', type:'number', val:v('pct_margin'), readonly:true, allowNegative:true } ] },
            ops: { title: 'Pencatatan Biaya Operasional', fields: [{ name:'no_po_ref', label:'Referensi No PO Terkait', type:'text', val:v('no_po_ref') }, { name:'tgl_byr_order', label:'Tanggal Pengeluaran', type:'date', val:v('tgl_byr_order') }, { name:'operasional', label:'Nilai Operasional (Rp)', type:'number', val:v('operasional') }, { name:'admin_bank', label:'Biaya Admin Bank (Rp)', type:'number', val:v('admin_bank') }, { name:'keterangan', label:'Keterangan Detail Keperluan', type:'textarea', val:v('keterangan'), full:true }, { name:'status', label:'Status Pembayaran', type:'select', options:['Lunas','Pending'], val:v('status') }] },
            pajak: { title: 'Manajemen Data Pajak', fields: [{ name:'no_po_ref', label:'Referensi No PO', type:'text', val:v('no_po_ref') }, { name:'tgl_transaksi', label:'Tanggal Transaksi', type:'date', val:v('tgl_transaksi') }, { name:'jenis_tagihan', label:'Jenis Skema Pajak', type:'text', val:v('jenis_tagihan'), full:true }, { name:'ppn_masuk', label:'PPN Masukan (Rp)', type:'number', val:v('ppn_masuk') }, { name:'ppn_keluar', label:'PPN Keluaran (Rp)', type:'number', val:v('ppn_keluar') }, { name:'ppn_bayar', label:'PPN Kurang Bayar (Rp)', type:'number', val:v('ppn_bayar') }, { name:'pph', label:'PPh Tercatat (Rp)', type:'number', val:v('pph') }, { name:'tgl_byr_pajak', label:'Tanggal Setor Pajak', type:'date', val:v('tgl_byr_pajak') }, { name:'status', label:'Status Setor', type:'select', options:['Completed','Pending'], val:v('status') }] },
        };
        return FORMS[dbKey] || FORMS['po']; 
    },

    _buildFormHTML(fields) {
        return `<div class="form-grid">${fields.map(f => {
            const name = escapeHTML(f.name), label = escapeHTML(f.label), value = escapeHTML(f.val ?? '');
            const required = f.req ? 'required' : '';
            const inputAttrs = f.type === 'number' ? `${f.allowNegative ? '' : 'min="0"'} ${f.name === 'pct_margin' ? 'step="0.000001"' : 'step="0.01"'} inputmode="decimal"` : '';
            const readOnlyAttr = f.readonly || (State.editMode && ['id','no_po','no_do'].includes(f.name)) ? 'readonly' : '';
            const control = f.type === 'select'
                ? `<select class="form-select" name="${name}" ${required}>${f.options.map(o => `<option value="${escapeHTML(o)}" ${f.val == o ? 'selected' : ''}>${escapeHTML(o)}</option>`).join('')}</select>`
                : f.type === 'textarea'
                    ? `<textarea class="form-textarea" name="${name}" ${required} maxlength="3000">${value}</textarea>`
                    : `<input type="${escapeHTML(f.type || 'text')}" class="form-input" name="${name}" value="${value}" ${required} ${readOnlyAttr} ${inputAttrs} maxlength="255" />`;
            return `<div class="form-group ${f.full ? 'full-width' : ''}"><label class="form-label">${label} ${f.req ? '<span class="req">*</span>' : ''}</label>${control}</div>`;
        }).join('')}</div>`;
    },

    // Aksi Klik Row (Side Panel Detail) - FUNGSI BARU MAKSIMAL
    openDetail(dbKey, index) {
        let row;
        if(dbKey === 'penawaran') {
            row = Database.get('penawaran').find(p => p._rawIndex === index);
        } else {
            row = Database.get(dbKey)[index];
        }
        
        if(!row) return;

        const config = this._getFormConfig(dbKey, row);
        document.getElementById('detailTitle').textContent = config.title.replace('Formulir ', 'Detail ').replace('Edit ', 'Info ');
        document.getElementById('detailSubtitle').textContent = "Ringkasan Informasi Data Database";

        let html = `<div class="detail-section"><div class="detail-grid">`;
        
        config.fields.forEach(f => {
            let val = row[f.name];
            if (val === undefined || val === null || val === '') val = '-';
            
            // Format ulang untuk UI Panel
            if (f.name === 'pct_margin') { val = `${(num(val) * 100).toFixed(2)}%`; }
            else if ((f.type === 'number' || f.name.includes('harga') || f.name.includes('nilai') || f.name.includes('margin') || f.name.includes('pph') || f.name.includes('ppn') || f.name.includes('operasional')) && !f.name.includes('stok')) {
                 val = `<span class="money money-blue" style="font-size:14px;">${fmt.money(val)}</span>`;
            } else if (f.type === 'date' && val !== '-') {
                 val = fmt.date(val);
            } else if (f.name === 'status' || f.name === 'status_kanban') {
                 val = fmt.badge(val);
            }

            if (!(typeof val === 'string' && (val.startsWith('<span class="money') || val.startsWith('<span class="badge')))) val = escapeHTML(val);
            html += `<div class="detail-item ${f.full ? 'full' : ''}">
                        <label>${f.label}</label>
                        <div class="val">${val}</div>
                     </div>`;
        });
        
        html += `</div></div>`;

        // Menambahkan Area Aksi Cepat di Panel
        html += `
            <div class="pdf-action-area">
                <div class="pdf-action-title"><i class="fa-solid fa-bolt"></i> Aksi Cepat Dokumen</div>
                <div class="pdf-buttons" style="display:flex; gap:8px;">
                    <button class="btn-primary" style="flex:1; justify-content:center;" onclick="App.generateItemPDF('${dbKey}', ${index})"><i class="fa-solid fa-file-pdf"></i> Cetak PDF</button>
                    <button class="btn-warning" style="flex:1; justify-content:center;" onclick="App.openEditForm('${dbKey}', ${index})"><i class="fa-solid fa-pen"></i> Edit Data</button>
                </div>
            </div>
        `;

        document.getElementById('detailContent').innerHTML = html;
        document.getElementById('panelDetail').classList.add('open');
        document.getElementById('panelOverlay').classList.add('open');
    },

    openAddForm(dbKey) {
        State.editMode = false; State.editIndex = -1; State.editRecordId = null; State.activeProcess = dbKey;
        const cfg = this._getFormConfig(dbKey, null);
        document.getElementById('modalTitle').textContent = cfg.title;
        document.getElementById('modalFormContainer').innerHTML = this._buildFormHTML(cfg.fields);
        document.getElementById('modalData').classList.add('open');
        if (dbKey === 'uang') this.attachFinancialPreview();
    },

    openEditForm(dbKey, index) {
        this.closeDetailPanel(); // Tutup panel detail dulu kalau lagi kebuka
        let editData = Database.get(dbKey)[index];
        if(dbKey === 'penawaran') {
            const flat = Database.get('penawaran');
            editData = flat.find(p => p._rawIndex === index);
        }
        if(!editData) return;
        State.editMode = true; State.editIndex = dbKey === 'penawaran' ? editData._rawIndex : index; State.editRecordId = editData.id ?? editData.no_po ?? editData.no_do ?? null; State.activeProcess = dbKey;
        const cfg = this._getFormConfig(dbKey, editData);
        document.getElementById('modalTitle').textContent = cfg.title;
        document.getElementById('modalFormContainer').innerHTML = this._buildFormHTML(cfg.fields);
        document.getElementById('modalData').classList.add('open');
        if (dbKey === 'uang') this.attachFinancialPreview();
    },

    attachFinancialPreview() {
        const container = document.getElementById('modalFormContainer');
        if (!container) return;
        const get = name => container.querySelector(`[name="${name}"]`);
        const recalc = () => {
            const values = Object.fromEntries(['selisih_gross','operasional','admin_bank','pph','nilai_pembayaran'].map(name => [name, get(name)?.value || 0]));
            const calculated = calcNetMargin(values);
            const net = get('margin_bersih'), pct = get('pct_margin');
            if (net) net.value = calculated.margin_bersih.toFixed(2);
            if (pct) pct.value = calculated.pct_margin.toFixed(6);
        };
        ['selisih_gross','operasional','admin_bank','pph','nilai_pembayaran'].forEach(name => get(name)?.addEventListener('input', recalc));
        const note = document.createElement('div');
        note.className = 'form-helper-note';
        note.innerHTML = '<i class="fa-solid fa-calculator"></i><span><strong>Perhitungan otomatis</strong>Margin bersih = margin kotor − biaya operasional − biaya admin bank − PPh. Persentase margin = margin bersih ÷ nilai pembayaran.</span>';
        container.prepend(note);
        recalc();
    },

    async submitForm() {
        const dbKey = State.activeProcess;
        if(!dbKey) return;
        const inputs = document.querySelectorAll('#modalFormContainer input, #modalFormContainer select, #modalFormContainer textarea');
        const requiredInvalid = [...inputs].find(el => !el.checkValidity());
        if (requiredInvalid) { requiredInvalid.reportValidity(); return; }
        const submitButton = document.getElementById('btnSubmitForm');
        if (submitButton?.disabled) return;
        if (submitButton) submitButton.disabled = true;
        const row = {};
        inputs.forEach(el => { if(el.name && !(State.editMode && ['id','no_po','no_do'].includes(el.name))) row[el.name] = el.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value; });
        if (dbKey === 'uang') Object.assign(row, calcNetMargin(row));

        if(dbKey === 'po') row.selisih = (row.nilai_tagihan || 0) - (row.nilai_order || 0);
        if(dbKey === 'penawaran' && !row.id) row.id = fmt.uid('SPH');

        try {
            if(State.editMode) await Database.update(dbKey, State.editIndex, row, State.editRecordId);
            else await Database.insert(dbKey, row);
            this.toast('Data berhasil disimpan ke database demo bersama.', 'success');
            App.closeModal('modalData'); App.navigateTo(State.activeModule);
        } catch (e) { this.toast(e.message || 'Gagal memproses ke database.', 'error'); }
        finally { if (submitButton) submitButton.disabled = false; }
    },

    confirmDelete(dbKey, index, label) {
        this.closeDetailPanel();
        State.deleteKey = dbKey; State.deleteIndex = index;
        document.getElementById('deleteConfirmText').textContent = `Data rekaman "${label}" akan dihapus. Penghapusan dinonaktifkan pada mode demo publik.`;
        document.getElementById('btnConfirmDelete').onclick = () => App.executeDelete();
        document.getElementById('modalDelete').classList.add('open');
    },

    async executeDelete() {
        try { await Database.delete(State.deleteKey, State.deleteIndex); this.closeModal('modalDelete'); this.toast('Data berhasil dihapus.', 'success'); this.navigateTo(State.activeModule); } catch (e) { this.toast(e.message || 'Penghapusan tidak diizinkan.', 'error'); }
    },

    closeModal(id) { document.getElementById(id)?.classList.remove('open'); },
    closeDetailPanel() { document.getElementById('panelDetail')?.classList.remove('open'); document.getElementById('panelOverlay')?.classList.remove('open'); },

    // ================================================================
    // 6. GENERATE INDIVIDUAL PDF (PROFESSIONAL TEMPLATE)
    // ================================================================
    generateItemPDF(dbKey, index) {
        let row;
        if(dbKey === 'penawaran') {
            row = Database.get('penawaran').find(p => p._rawIndex === index);
        } else {
            row = Database.get(dbKey)[index];
        }
        
        if(!row) return this.toast('Data tidak ditemukan', 'error');

        const config = this._getFormConfig(dbKey, row);
        const docTitle = config.title.replace('Formulir ', 'Dokumen ').replace('Edit ', 'Laporan ').toUpperCase();
        const refId = row.id || row.no_po || row.no_do || row.no_inv_ref || ('REF-'+Date.now());

        if (!window.jspdf?.jsPDF) return this.toast('Library PDF belum termuat. Periksa koneksi lalu coba kembali.', 'error');
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        if (typeof doc.autoTable !== 'function') return this.toast('Plugin tabel PDF belum termuat.', 'error');

        // Kop Surat Profesional
        doc.setFillColor(15, 23, 42); 
        doc.rect(0, 0, 210, 42, 'F');
        doc.setFillColor(59, 130, 246); 
        doc.rect(0, 42, 210, 2, 'F');

        doc.setFontSize(22); doc.setFont('helvetica','bold'); doc.setTextColor(255,255,255);
        doc.text('NUSAPROCURE SOLUTIONS', 14, 20);
        
        doc.setFontSize(10); doc.setFont('helvetica','normal'); doc.setTextColor(148,163,184);
        doc.text('NusaProcure One | Procurement & Supply Operations', 14, 27);
        doc.text('DOKUMEN SIMULASI · TIDAK BERLAKU UNTUK TRANSAKSI RESMI', 14, 33);

        doc.setTextColor(15,23,42); doc.setFontSize(14); doc.setFont('helvetica','bold');
        doc.text(`DOKUMEN: ${docTitle}`, 14, 58);
        
        doc.setFontSize(10); doc.setFont('helvetica','normal'); doc.setTextColor(100,116,139);
        doc.text(`No. Referensi Sistem: ${refId}`, 14, 65);
        doc.text(`Tanggal Cetak: ${fmt.date(new Date())}`, 14, 71);

        const tableData = config.fields.map(f => {
            let val = row[f.name];
            if (val === undefined || val === null || val === '') val = '-';
            if (f.name === 'pct_margin') { val = `${(num(val) * 100).toFixed(2)}%`; }
            else if ((f.type === 'number' || f.name.includes('harga') || f.name.includes('nilai') || f.name.includes('margin') || f.name.includes('pph') || f.name.includes('ppn') || f.name.includes('operasional')) && !f.name.includes('stok')) {
                 val = fmt.money(val);
            }
            if (f.type === 'date' && val !== '-') val = fmt.date(val);
            return [f.label, String(val)];
        });

        doc.autoTable({
            startY: 78,
            head: [['Deskripsi Field Database', 'Nilai / Keterangan Sistem']],
            body: tableData,
            theme: 'grid',
            headStyles: { fillColor: [29,78,216], textColor: 255, fontStyle: 'bold', fontSize: 11, halign: 'left' },
            bodyStyles: { fontSize: 10, textColor: 30, cellPadding: 6 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 75, fillColor: [248,250,252] } },
            alternateRowStyles: { fillColor: [255,255,255] },
            margin: { left: 14, right: 14, bottom: 22 },
            didDrawPage: () => { doc.setFontSize(8); doc.setTextColor(120,130,145); doc.text('NusaProcure One · Dokumen simulasi untuk demonstrasi', 14, 289); doc.text(`Halaman ${doc.internal.getNumberOfPages()}`, 196, 289, { align:'right' }); }
        });

        let finalY = doc.lastAutoTable.finalY + 18;
        if (finalY > 270) { doc.addPage(); finalY = 24; }
        doc.setFontSize(9); doc.setFont('helvetica','italic'); doc.setTextColor(100,116,139);
        doc.text('DOKUMEN SIMULASI — tidak memiliki kekuatan sebagai dokumen transaksi, tagihan, atau persetujuan resmi.', 14, Math.min(finalY, 275), { maxWidth:180 });

        const safeRef = String(refId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
        doc.save(`NusaProcure_${dbKey.toUpperCase()}_${safeRef}.pdf`);
        this.toast(`✅ Dokumen PDF ${refId} berhasil dibuat dan diunduh!`, 'success');
    },

    // ================================================================
    // 7. GENERATE REKAP GLOBAL PDF
    // ================================================================
    exportRekapCSV() {
        const po = Database.get('po'), uang = Database.get('uang'), ops = Database.get('ops'), pajak = Database.get('pajak');
        const aggregate = (rows, refField, fields) => {
            const map = new Map();
            rows.forEach(row => { const key=String(row[refField] || ''); if(!key) return; const item=map.get(key) || Object.fromEntries(fields.map(field=>[field,0])); fields.forEach(field=>item[field]+=num(row[field])); map.set(key,item); });
            return map;
        };
        const finance = aggregate(uang,'no_po_ref',['nilai_pembayaran','margin_bersih','pph','operasional','admin_bank']);
        const costs = aggregate(ops,'no_po_ref',['operasional','admin_bank']);
        const taxes = aggregate(pajak,'no_po_ref',['ppn_masuk','ppn_keluar','ppn_bayar','pph']);
        const rows = [['No PO','Organisasi / Pemesan','Tanggal PO','No Invoice','Nilai PO (IDR)','Nilai Tagihan (IDR)','Nilai Order (IDR)','Selisih (IDR)','Pembayaran Tercatat (IDR)','Biaya Operasional (IDR)','Biaya Admin Bank (IDR)','PPh Tercatat (IDR)','PPN Masukan (IDR)','PPN Keluaran (IDR)','PPN Dibayar (IDR)','Margin Bersih (IDR)','Status']];
        po.forEach(r => { const f=finance.get(String(r.no_po))||{}, c=costs.get(String(r.no_po)), t=taxes.get(String(r.no_po)); const opsValue=c ? num(c.operasional) : num(f.operasional), bankValue=c ? num(c.admin_bank) : num(f.admin_bank), pphValue=t ? num(t.pph) : num(f.pph); rows.push([r.no_po,r.klien,r.tgl_po,r.no_inv,num(r.nilai_po),num(r.nilai_tagihan),num(r.nilai_order),num(r.selisih),num(f.nilai_pembayaran),opsValue,bankValue,pphValue,num(t?.ppn_masuk),num(t?.ppn_keluar),num(t?.ppn_bayar),num(f.margin_bersih),r.status]); });
        const csv = rows.map(row => row.map(value => { let v=String(value ?? ''); if (/^[=+@\-\t\r]/.test(v)) v=`'${v}`; return `"${v.replace(/"/g,'""')}"`; }).join(',')).join('\r\n');
        const blob = new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8;'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`NusaProcure_Rekap_Pengadaan_${new Date().toISOString().slice(0,10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
        this.toast('Rekap CSV berhasil disiapkan.', 'success');
    },

    generateRekapPDF() {
        this.toast('Menyiapkan laporan pengadaan dan keuangan...', 'info');
        if (!window.jspdf?.jsPDF) return this.toast('Library PDF belum termuat. Periksa koneksi lalu coba kembali.', 'error');
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation:'landscape', unit:'mm', format:'a4' });
        if (typeof doc.autoTable !== 'function') return this.toast('Plugin tabel PDF belum termuat.', 'error');
        const po=Database.get('po'), uang=Database.get('uang');
        const byPO=new Map();
        uang.forEach(r=>{const key=String(r.no_po_ref||'');if(!key)return;const x=byPO.get(key)||{pembayaran:0,margin:0};x.pembayaran+=num(r.nilai_pembayaran);x.margin+=num(r.margin_bersih);byPO.set(key,x);});
        const totalPO=sumBy(po,'nilai_po'), totalInvoice=sumBy(po,'nilai_tagihan'), totalOrder=sumBy(po,'nilai_order'), totalPaid=sumBy(uang,'nilai_pembayaran'), totalMargin=sumBy(uang,'margin_bersih');
        doc.setFillColor(20,38,63); doc.rect(0,0,297,35,'F'); doc.setFillColor(15,139,131); doc.rect(0,35,297,2,'F');
        doc.setFontSize(17); doc.setFont('helvetica','bold'); doc.setTextColor(255,255,255); doc.text('NUSAPROCURE SOLUTIONS',14,16);
        doc.setFontSize(10); doc.setFont('helvetica','normal'); doc.setTextColor(199,215,232); doc.text('NusaProcure One | Procurement & Supply Operations',14,24);
        doc.setFontSize(8); doc.setTextColor(186,204,223); doc.text(`LAPORAN SIMULASI · Dicetak ${new Date().toLocaleString('id-ID')} · ${po.length} Purchase Order`,14,30);
        const cards=[['TOTAL NILAI PO',fmt.money(totalPO)],['TOTAL TAGIHAN',fmt.money(totalInvoice)],['TOTAL ORDER',fmt.money(totalOrder)],['PEMBAYARAN TERCATAT',fmt.money(totalPaid)],['MARGIN BERSIH',fmt.money(totalMargin)]];
        const cardW=51.4, cardGap=5, cardY=43;
        cards.forEach((item,i)=>{const x=14+i*(cardW+cardGap);doc.setFillColor(244,247,251);doc.setDrawColor(225,232,240);doc.roundedRect(x,cardY,cardW,18,2,2,'FD');doc.setFontSize(6.5);doc.setTextColor(105,122,142);doc.text(item[0],x+3,cardY+6);doc.setFontSize(8);doc.setFont('helvetica','bold');doc.setTextColor(31,54,79);doc.text(item[1],x+3,cardY+13,{maxWidth:cardW-6});doc.setFont('helvetica','normal');});
        doc.autoTable({
            startY:68,
            head:[['No PO','Organisasi / Pemesan','Tanggal PO','Nilai PO','Nilai Tagihan','Nilai Order','Selisih','Pembayaran','Margin Bersih','Status']],
            body:po.map(r=>{const f=byPO.get(String(r.no_po))||{};return [r.no_po,r.klien,fmt.date(r.tgl_po),fmt.money(r.nilai_po),fmt.money(r.nilai_tagihan),fmt.money(r.nilai_order),fmt.money(r.selisih),fmt.money(f.pembayaran),fmt.money(f.margin),r.status];}),
            theme:'grid', headStyles:{fillColor:[24,45,72],textColor:255,fontStyle:'bold',fontSize:7}, bodyStyles:{fontSize:7,cellPadding:2.5,textColor:[42,55,71]}, alternateRowStyles:{fillColor:[246,249,252]},
            margin:{left:14,right:14,bottom:18}, styles:{overflow:'linebreak'},
            didDrawPage:()=>{doc.setFontSize(7);doc.setTextColor(120,130,145);doc.text('NusaProcure One · Dokumen simulasi untuk demonstrasi, bukan laporan keuangan resmi',14,202);doc.text(`Halaman ${doc.internal.getNumberOfPages()}`,282,202,{align:'right'});}
        });
        doc.save(`NusaProcure_Laporan_Pengadaan_${new Date().toISOString().slice(0,10)}.pdf`);
        this.toast('Laporan PDF berhasil disiapkan.', 'success');
    }

};

window.App = App;
window.Database = Database;
window.AppState = State;
document.addEventListener('DOMContentLoaded', () => App.init());