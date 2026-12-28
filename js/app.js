/* ==========================================================================
   JalurKita — Controller Utama SPA (Tanpa Build Step)
   Semua state tersimpan di localStorage via JALURKITA_STORAGE.
   ========================================================================== */

(function () {
  const DATA = window.JALURKITA_DATA;
  const STORE = window.JALURKITA_STORAGE;
  const HW = window.JALURKITA_HW;
  const MAP = window.JALURKITA_MAP;
  const UI = window.JALURKITA_UI;
  const esc = UI.escapeHtml;

  let state = STORE.load();

  // Ephemeral UI state
  let currentScreen = state.isAuthenticated ? 'home' : 'start';
  let homeFilter = 'semua';
  let selectedHomeReportId = 'rep-003';
  let reportsTab = 'semua';
  let selectedRouteId = 'route-1';
  let selectedPremiumPlan = 'yearly';
  let selectedPaymentMethod = 'qris';
  let alertDemoIdx = 0;

  // Report Draft state
  let draftReport = createFreshDraft();
  let lastSubmittedInfo = null;

  // Navigation simulation state
  let navActive = false;
  let navPaused = false;
  let navTimer = null;
  let navStepIdx = 0;
  let navSubProgress = 0;
  let navWarnedIds = new Set();
  let navUsingSim = true;

  // Camera overlay state
  let cameraMode = 'photo';
  let cameraFacing = 'environment';
  let cameraRecording = false;
  let cameraRecordTimer = null;
  let cameraRecordSec = 0;

  function createFreshDraft() {
    return {
      media: [], // maks 3 item: { type: 'image'|'video', name, dataUrl?, sizeLabel?, simulated? }
      category: 'jalan-rusak',
      description: '',
      lat: -7.9567,
      lng: 112.6177,
      locationName: 'Jl. Veteran, Malang',
      accuracy: 6,
      locationSimulated: true,
      locationReason: 'Menunggu lokasi GPS'
    };
  }

  function saveState() {
    STORE.save(state);
    updateNetworkUI();
    updateNavQueueBadge();
  }

  function isOffline() {
    return STORE.isEffectivelyOffline(state);
  }

  function getCategory(id) {
    return DATA.CATEGORIES.find((c) => c.id === id) || DATA.CATEGORIES[0];
  }

  function getUserReports() {
    return state.reports.filter((r) => r.owner === 'user');
  }

  function getVerifiedReports() {
    return state.reports.filter((r) => r.status === 'verified');
  }

  function updateClock() {
    const el = document.getElementById('status-clock');
    if (!el) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    el.textContent = `${hh}:${mm}`;
  }

  function updateNetworkUI() {
    const off = isOffline();
    const dot = document.getElementById('status-net-dot');
    const txt = document.getElementById('status-net-text');
    const ribbon = document.getElementById('offline-ribbon');
    const ribbonText = document.getElementById('offline-ribbon-text');
    const deskOff = document.getElementById('desk-toggle-offline');
    const deskSim = document.getElementById('desk-toggle-sim');

    if (dot) dot.classList.toggle('offline', off);
    if (txt) txt.textContent = off ? 'OFF' : '4G';
    if (ribbon) ribbon.classList.toggle('hidden', !off);
    if (ribbonText) {
      const qCount = state.offlineQueueIds.length;
      ribbonText.textContent = qCount > 0
        ? `Offline — data terakhir aktif • ${qCount} laporan dalam antrean kirim.`
        : 'Mode offline — menampilkan data terakhir. Laporan masuk antrean.';
    }
    if (deskOff) {
      deskOff.textContent = state.settings.simulatedOffline
        ? 'Matikan Simulasi Offline (Saat ini ON)'
        : 'Toggle Mode Offline';
    }
    if (deskSim) {
      deskSim.textContent = state.settings.simulationMode
        ? 'Matikan Mode Simulasi (Saat ini ON)'
        : 'Toggle Mode Simulasi';
    }
  }

  function updateNavQueueBadge() {
    const badge = document.getElementById('nav-queue-badge');
    if (!badge) return;
    const count = state.offlineQueueIds.length;
    if (count > 0) {
      badge.textContent = String(count);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  // ---- Antrean Offline Auto-Sync ----
  function flushOfflineQueue(manual) {
    if (isOffline()) {
      if (manual) UI.showToast('Masih offline. Matikan mode offline untuk mengirim.');
      return;
    }
    if (!state.offlineQueueIds.length) return;

    const sentIds = [...state.offlineQueueIds];
    let sentCount = 0;
    state.reports.forEach((r) => {
      if (sentIds.includes(r.id) && r.pendingSync) {
        r.pendingSync = false;
        r.verifierLabel = 'Dalam antrean telaah (≤ 24 jam)';
        r.updatedText = 'Baru terkirim';
        sentCount++;
      }
    });
    state.offlineQueueIds = [];
    state.lastSyncedAt = new Date().toISOString();
    saveState();

    if (sentCount > 0) {
      UI.showBanner({
        type: 'success',
        icon: '📤',
        title: `${sentCount} Laporan Terkirim!`,
        body: 'Koneksi kembali aktif. Laporan dari antrean offline kini menunggu verifikasi admin.'
      });
      if (currentScreen === 'reports') render();
    }
  }

  // ---- Cleanup resource hardware/peta setiap pindah layar ----
  function cleanupCurrentScreen() {
    stopNavigation();
    closeCameraOverlay();
    MAP.destroyAll();
    UI.closeModal();
  }

  // ---- Router Utama ----
  function navigate(screen, opts) {
    const options = opts || {};
    if (screen !== currentScreen || options.force) {
      cleanupCurrentScreen();
      currentScreen = screen;
    }
    render();
  }

  function render() {
    const root = document.getElementById('app-root');
    const bottomNav = document.getElementById('bottom-nav');
    if (!root || !bottomNav) return;

    const showNav = ['home', 'route', 'reports', 'profile'].includes(currentScreen);
    bottomNav.classList.toggle('hidden', !showNav);

    bottomNav.querySelectorAll('.nav-item').forEach((btn) => {
      const target = btn.getAttribute('data-nav');
      btn.classList.toggle('active', target === currentScreen);
    });

    root.scrollTop = 0;

    switch (currentScreen) {
      case 'start':
        renderStart(root);
        break;
      case 'login':
        renderLogin(root);
        break;
      case 'signup':
        renderSignup(root);
        break;
      case 'home':
        renderHome(root);
        break;
      case 'route':
        renderRouteInput(root);
        break;
      case 'route-results':
        renderRouteResults(root);
        break;
      case 'report':
        renderCreateReport(root);
        break;
      case 'report-success':
        renderReportSuccess(root);
        break;
      case 'reports':
        renderMyReports(root);
        break;
      case 'profile':
        renderProfile(root);
        break;
      case 'profile-edit':
        renderProfileEdit(root);
        break;
      case 'premium':
        renderPremium(root);
        break;
      case 'premium-checkout':
        renderPremiumCheckout(root);
        break;
      default:
        renderHome(root);
    }

    updateNetworkUI();
    updateNavQueueBadge();
  }

  // =========================================================================
  // 1. LAYAR START / ONBOARDING
  // =========================================================================
  function renderStart(root) {
    root.innerHTML = `
      <section class="screen start-screen">
        <div class="start-header">
          <h1 class="start-title">Selamat Datang di JalurKita</h1>
          <p class="start-subtitle">Pantau penutupan, lubang, tanjakan curam, dan portal jalan di Kota Malang sebelum berangkat.</p>
        </div>

        <div class="start-hero">
          <img src="./assets/illustrations/start-hero.svg" alt="Ilustrasi jalur alternatif JalurKita" />
        </div>

        <div class="start-cta">
          <button type="button" class="btn-primary" id="btn-start-go">Mulai Sekarang</button>
          <button type="button" class="btn-outline" id="btn-start-guest">Coba Langsung (Mode Tamu)</button>
        </div>
      </section>
    `;

    document.getElementById('btn-start-go').addEventListener('click', () => navigate('login'));
    document.getElementById('btn-start-guest').addEventListener('click', () => {
      state.isAuthenticated = true;
      saveState();
      UI.showBanner({
        type: 'info',
        icon: '👋',
        title: 'Selamat datang di Kota Malang',
        body: 'Data awal dimuat. Klik lonceng untuk mencoba banner notifikasi real-time.'
      });
      navigate('home');
    });
  }

  // =========================================================================
  // 2. LAYAR LOGIN
  // =========================================================================
  function renderLogin(root) {
    root.innerHTML = `
      <section class="screen login-screen">
        <div class="login-top">
          <h1>Halo!</h1>
          <p>Masuk untuk memantau penutupan jalan dan temukan rute tercepat ke tujuanmu.</p>
        </div>

        <div class="login-hero">
          <img src="./assets/illustrations/login-hero.svg" alt="Ilustrasi pengalihan jalan" />
        </div>

        <form class="auth-form" id="login-form" novalidate>
          <div>
            <label class="field-label" for="login-email">Email</label>
            <input class="auth-input" id="login-email" type="email" value="${esc(state.user.email)}" placeholder="nama@email.com" required />
          </div>
          <div>
            <label class="field-label" for="login-password">Kata Sandi</label>
            <input class="auth-input" id="login-password" type="password" value="123456" placeholder="Minimal 6 karakter" required />
          </div>
          <div class="auth-forgot">
            <button type="button" id="btn-forgot-pw">Lupa Password?</button>
          </div>
          <button type="submit" class="btn-primary">MASUK</button>
          <div class="auth-switch">
            Belum punya akun? <button type="button" id="btn-to-signup">Daftar</button>
          </div>
        </form>
      </section>
    `;

    document.getElementById('btn-forgot-pw').addEventListener('click', () => {
      UI.showToast('Simulasi: Tautan reset password dikirim ke email Anda.');
    });

    document.getElementById('btn-to-signup').addEventListener('click', () => navigate('signup'));

    document.getElementById('login-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const pw = document.getElementById('login-password').value;
      if (!email || !email.includes('@')) {
        UI.showToast('Masukkan alamat email yang valid.');
        return;
      }
      if (pw.length < 6) {
        UI.showToast('Kata sandi minimal 6 karakter.');
        return;
      }
      state.isAuthenticated = true;
      state.user.email = email;
      saveState();
      UI.showToast('Berhasil masuk sebagai ' + state.user.name);
      navigate('home');
    });
  }

  // =========================================================================
  // 3. LAYAR SIGN UP
  // =========================================================================
  function renderSignup(root) {
    root.innerHTML = `
      <section class="screen signup-screen">
        <div class="signup-deco-blue"></div>
        <div class="signup-deco-yellow"></div>
        <div class="signup-deco-ring"></div>

        <div class="signup-content">
          <h1 class="signup-title">Daftar Akun</h1>
          <p class="signup-subtitle">Buat akun JalurKita gratis untuk mulai melapor.</p>

          <form id="signup-form" novalidate>
            <input class="underline-input" id="su-email" type="email" placeholder="email@contoh.com" required />
            <input class="underline-input" id="su-pass" type="password" placeholder="kata sandi (min. 6 karakter)" required />
            <input class="underline-input" id="su-confirm" type="password" placeholder="konfirmasi kata sandi" required />
            <button type="submit" class="btn-primary" style="margin-top:6px;">DAFTAR</button>
          </form>

          <div class="auth-divider">Atau Daftar Dengan</div>

          <button type="button" class="social-btn" id="btn-su-fb">
            <span style="font-weight:900;">f</span> Masuk dengan Facebook
          </button>
          <button type="button" class="social-btn google" id="btn-su-gg">
            <span style="font-weight:900;">G</span> Masuk dengan Google
          </button>

          <div class="auth-switch" style="margin-top:12px;">
            Sudah punya akun? <button type="button" id="btn-to-login">Masuk</button>
          </div>
        </div>
      </section>
    `;

    const quickAuth = (label) => {
      state.isAuthenticated = true;
      saveState();
      UI.showToast(`Simulasi: berhasil daftar via ${label}.`);
      navigate('home');
    };

    document.getElementById('btn-su-fb').addEventListener('click', () => quickAuth('Facebook'));
    document.getElementById('btn-su-gg').addEventListener('click', () => quickAuth('Google'));
    document.getElementById('btn-to-login').addEventListener('click', () => navigate('login'));

    document.getElementById('signup-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const email = document.getElementById('su-email').value.trim();
      const pass = document.getElementById('su-pass').value;
      const confirm = document.getElementById('su-confirm').value;
      if (!email || !email.includes('@')) {
        UI.showToast('Masukkan email yang valid.');
        return;
      }
      if (pass.length < 6) {
        UI.showToast('Kata sandi minimal 6 karakter.');
        return;
      }
      if (pass !== confirm) {
        UI.showToast('Konfirmasi kata sandi tidak cocok.');
        return;
      }
      state.user.email = email;
      state.isAuthenticated = true;
      saveState();
      UI.showToast('Akun simulasi berhasil dibuat!');
      navigate('home');
    });
  }

  // =========================================================================
  // 4. LAYAR BERANDA (PETA KONDISI JALAN)
  // =========================================================================
  function getFilteredHomeReports() {
    const verified = getVerifiedReports();
    if (homeFilter === 'semua') return verified;
    return verified.filter((r) => {
      const cat = getCategory(r.category);
      return cat.filterGroup === homeFilter;
    });
  }

  function renderHome(root) {
    const filtered = getFilteredHomeReports();
    const off = isOffline();

    root.innerHTML = `
      <section class="screen screen-map-layout">
        <header class="home-header">
          <div class="home-topbar">
            <div class="brand-lockup">
              <img src="./assets/icons/icon-192.png" alt="JalurKita" />
              <span>JalurKita</span>
            </div>
            <div class="topbar-actions">
              <button type="button" class="conn-pill ${off ? 'offline' : ''}" id="btn-toggle-conn" title="Ubah simulasi Online/Offline">
                <span class="dot"></span>
                <span>${off ? 'Offline' : state.premium.active ? 'Premium' : 'Online'}</span>
              </button>
              <button type="button" class="icon-circle-btn" id="btn-demo-bell" aria-label="Picu banner notifikasi real-time">
                ${UI.icon('bell')}
                <span class="bell-dot"></span>
              </button>
            </div>
          </div>

          <button type="button" class="home-search-btn" id="btn-open-search">
            ${UI.icon('search')}
            <span>Mau ke mana?</span>
          </button>

          <div class="filter-chips-row" role="tablist" aria-label="Filter kategori kondisi jalan">
            <button type="button" class="chip ${homeFilter === 'semua' ? 'active' : ''}" data-filter="semua">Semua</button>
            <button type="button" class="chip ${homeFilter === 'penutupan' ? 'active' : ''}" data-filter="penutupan">Penutupan</button>
            <button type="button" class="chip ${homeFilter === 'kondisi' ? 'active' : ''}" data-filter="kondisi">Kondisi</button>
            <button type="button" class="chip ${homeFilter === 'portal' ? 'active' : ''}" data-filter="portal">Portal</button>
          </div>
        </header>

        <div class="map-stage">
          <div id="home-map" class="leaflet-map-box"></div>
          <div class="map-legend-pill">
            <span>Kota Malang</span>
            <span>•</span>
            <span>${filtered.length} titik</span>
          </div>
          <div class="map-fab-stack">
            <button type="button" class="map-fab" id="btn-home-gps" title="Lokasi saya">${UI.icon('gps')}</button>
          </div>
        </div>

        <section class="home-sheet" id="home-sheet"></section>
      </section>
    `;

    renderHomeSheet(filtered);

    MAP.initHomeMap('home-map', filtered, {
      selectedId: selectedHomeReportId,
      onMarkerClick: (rep) => {
        selectedHomeReportId = rep.id;
        MAP.updateHomeMarkers(filtered, selectedHomeReportId, (r) => openReportDetailModal(r));
        MAP.focusHomePoint(rep.lat, rep.lng, 15);
        openReportDetailModal(rep);
      }
    });

    document.getElementById('btn-toggle-conn').addEventListener('click', () => {
      state.settings.simulatedOffline = !state.settings.simulatedOffline;
      saveState();
      if (!isOffline()) {
        flushOfflineQueue(false);
      } else {
        UI.showToast('Mode simulasi offline aktif.');
      }
      renderHome(root);
    });

    document.getElementById('btn-demo-bell').addEventListener('click', triggerDemoAlertBanner);
    document.getElementById('btn-open-search').addEventListener('click', openSearchOverlay);

    root.querySelectorAll('[data-filter]').forEach((chip) => {
      chip.addEventListener('click', () => {
        homeFilter = chip.getAttribute('data-filter');
        const nextList = getFilteredHomeReports();
        if (nextList.length) selectedHomeReportId = nextList[0].id;
        root.querySelectorAll('[data-filter]').forEach((c) => {
          c.classList.toggle('active', c.getAttribute('data-filter') === homeFilter);
        });
        const pill = root.querySelector('.map-legend-pill span:last-child');
        if (pill) pill.textContent = `${nextList.length} titik`;
        renderHomeSheet(nextList);
        MAP.updateHomeMarkers(nextList, selectedHomeReportId, (rep) => {
          selectedHomeReportId = rep.id;
          MAP.focusHomePoint(rep.lat, rep.lng, 15);
          openReportDetailModal(rep);
        });
      });
    });

    document.getElementById('btn-home-gps').addEventListener('click', async () => {
      UI.showToast('Mengambil lokasi...');
      const loc = await HW.getCurrentLocation({
        gpsEnabled: state.settings.gpsEnabled,
        forceSimulation: state.settings.simulationMode
      });
      MAP.setHomeUserMarker(loc.lat, loc.lng);
      UI.showToast(
        loc.simulated
          ? `Mode Simulasi: ${loc.street.shortName}`
          : `GPS aktif (±${loc.accuracy} m)`
      );
    });
  }

  function renderHomeSheet(filtered) {
    const sheet = document.getElementById('home-sheet');
    if (!sheet) return;

    if (homeFilter === 'semua') {
      const featured =
        filtered.find((r) => r.id === selectedHomeReportId) || filtered[0];
      if (!featured) {
        sheet.innerHTML = `<div class="sheet-handle"></div><div class="empty-state" style="color:#fff;">Belum ada laporan terverifikasi.</div>`;
        return;
      }
      const color = MAP.getMarkerColor(featured);
      const sym = MAP.getMarkerSymbol(featured);
      const thumb =
        featured.media && featured.media[0] && featured.media[0].dataUrl
          ? `<img src="${featured.media[0].dataUrl}" alt="${esc(featured.title)}" />`
          : sym;

      sheet.innerHTML = `
        <div class="sheet-handle"></div>
        <button type="button" class="featured-card" id="btn-featured-detail">
          <div class="featured-thumb" style="background:${color};">${thumb}</div>
          <div class="featured-body">
            <div class="featured-title">${esc(featured.title)}</div>
            <div class="featured-meta">${esc(featured.schedule)} • ${esc(featured.distanceLabel || '500 m')}</div>
          </div>
          <span class="status-badge ${badgeTone(featured)}">${esc(featured.badgeLabel)}</span>
        </button>

        <div class="pill-row">
          <span class="meta-pill">✓ ${esc(featured.verifierLabel || 'Terverifikasi')}</span>
          <span class="meta-pill">Diperbarui ${esc(featured.updatedText || 'baru saja')}</span>
        </div>

        <button type="button" class="btn-yellow" id="btn-find-alt">Cari Rute Alternatif →</button>
      `;

      document.getElementById('btn-featured-detail').addEventListener('click', () => {
        MAP.focusHomePoint(featured.lat, featured.lng, 15);
        openReportDetailModal(featured);
      });
      document.getElementById('btn-find-alt').addEventListener('click', () => navigate('route'));
      return;
    }

    const headingMap = {
      penutupan: `${filtered.length} penutupan di sekitarmu`,
      kondisi: 'Kondisi jalan sekitar',
      portal: 'Portal perumahan sekitar'
    };

    sheet.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sheet-header-row">
        <h2 class="sheet-title">${headingMap[homeFilter] || 'Kondisi jalan'}</h2>
        <span class="sheet-sub">${filtered.length} terverifikasi</span>
      </div>
      ${filtered
        .map((rep) => {
          const color = MAP.getMarkerColor(rep);
          const sym = MAP.getMarkerSymbol(rep);
          return `
            <button type="button" class="featured-card" data-open-rep="${rep.id}">
              <div class="featured-thumb" style="background:${color};width:44px;height:44px;font-size:18px;">${sym}</div>
              <div class="featured-body">
                <div class="featured-title">${esc(rep.title)}</div>
                <div class="featured-meta">${esc(rep.surface || rep.schedule)} • ${esc(rep.updatedText)}</div>
              </div>
              <span class="status-badge ${badgeTone(rep)}">${esc(rep.badgeLabel)}</span>
            </button>
          `;
        })
        .join('')}
      <button type="button" class="btn-yellow" id="btn-find-alt">Cari Rute Alternatif →</button>
    `;

    sheet.querySelectorAll('[data-open-rep]').forEach((el) => {
      el.addEventListener('click', () => {
        const rep = filtered.find((r) => r.id === el.getAttribute('data-open-rep'));
        if (!rep) return;
        selectedHomeReportId = rep.id;
        MAP.focusHomePoint(rep.lat, rep.lng, 15);
        openReportDetailModal(rep);
      });
    });

    document.getElementById('btn-find-alt').addEventListener('click', () => navigate('route'));
  }

  function badgeTone(rep) {
    if (rep.category === 'portal') return rep.portalState === 'buka' ? 'success' : 'danger';
    if (rep.category === 'penutupan') {
      return rep.badgeLabel && rep.badgeLabel.toLowerCase().includes('sebagian') ? 'warning' : 'danger';
    }
    if (rep.category === 'banjir') return 'info';
    if (rep.category === 'medan-curam') return 'purple';
    return 'warning';
  }

  function openReportDetailModal(rep) {
    const cat = getCategory(rep.category);
    const color = MAP.getMarkerColor(rep);
    const sym = MAP.getMarkerSymbol(rep);
    const mediaHtml =
      rep.media && rep.media.length && rep.media[0].dataUrl
        ? `<img src="${rep.media[0].dataUrl}" alt="${esc(rep.title)}" style="width:100%;height:150px;object-fit:cover;border-radius:16px;margin-bottom:12px;" />`
        : '';

    UI.openModal(`
      ${mediaHtml}
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
        <div style="width:46px;height:46px;border-radius:14px;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;flex-shrink:0;">${sym}</div>
        <div style="flex:1;min-width:0;">
          <h3 style="margin:0;font-size:17px;font-weight:800;color:#0F172A;">${esc(rep.title)}</h3>
          <div style="font-size:12px;color:#1E293B;font-weight:600;">${esc(cat.label)} • ${esc(rep.locationName)}</div>
        </div>
        <span class="status-badge ${badgeTone(rep)}">${esc(rep.badgeLabel)}</span>
      </div>

      <p style="margin:8px 0 10px;font-size:13.5px;line-height:1.5;color:#0F172A;background:rgba(255,255,255,0.85);padding:11px 13px;border-radius:14px;">
        ${esc(rep.description)}
      </p>

      <div class="kv-card">
        <div class="kv-row"><span>Status Verifikasi</span><strong style="color:#047857;">✓ ${esc(rep.verifierLabel || 'Terverifikasi')}</strong></div>
        <div class="kv-row"><span>Permukaan Jalan</span><strong>${esc(rep.surface || 'Aspal')}</strong></div>
        <div class="kv-row"><span>Tanjakan / Turunan</span><strong>${esc(rep.slope || 'Datar')}</strong></div>
        <div class="kv-row"><span>Jadwal / Durasi</span><strong>${esc(rep.schedule || 'Aktif')}</strong></div>
        <div class="kv-row"><span>Diperbarui</span><strong>${esc(rep.updatedText || 'Baru saja')}</strong></div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;">
        <button type="button" class="btn-outline" id="md-close-detail">Tutup</button>
        <button type="button" class="btn-yellow" id="md-alt-route">Rute Alternatif</button>
      </div>
    `);

    document.getElementById('md-close-detail').addEventListener('click', UI.closeModal);
    document.getElementById('md-alt-route').addEventListener('click', () => {
      UI.closeModal();
      navigate('route');
    });
  }

  // ---- Overlay Pencarian Tujuan ----
  function openSearchOverlay() {
    const phone = document.getElementById('phone-frame');
    if (!phone) return;
    const old = document.getElementById('search-overlay');
    if (old) old.remove();

    const overlay = document.createElement('div');
    overlay.id = 'search-overlay';
    overlay.className = 'search-overlay';
    overlay.innerHTML = `
      <div class="search-overlay-bar">
        <button type="button" class="back-btn" style="background:#fff;color:#2563EB;" id="sr-back" aria-label="Tutup pencarian">${UI.icon('back')}</button>
        <input type="search" class="search-overlay-input" id="sr-input" value="${esc(state.lastRouteSelection.destName)}" placeholder="Cari tujuan di Kota Malang..." autofocus />
      </div>
      <div style="margin-top:20px;font-size:15px;font-weight:800;color:#fff;">Pencarian Terakhir &amp; Populer</div>
      <div class="search-list" id="sr-list"></div>
    `;
    phone.appendChild(overlay);

    const input = document.getElementById('sr-input');
    const listEl = document.getElementById('sr-list');

    function renderList(q) {
      const term = (q || '').trim().toLowerCase();
      const source = term ? DATA.MALANG_PLACES : state.recentSearches.concat(DATA.MALANG_PLACES.slice(0, 3));
      const unique = [];
      const seen = new Set();
      source.forEach((p) => {
        if (!seen.has(p.id)) {
          if (!term || p.name.toLowerCase().includes(term) || p.area.toLowerCase().includes(term)) {
            seen.add(p.id);
            unique.push(p);
          }
        }
      });

      if (!unique.length) {
        listEl.innerHTML = `<div style="color:rgba(255,255,255,0.88);padding:16px 6px;font-size:13.5px;">Lokasi tidak ditemukan di area Kota Malang. Coba "Alun-alun", "Ijen", atau "Unmer".</div>`;
        return;
      }

      listEl.innerHTML = unique
        .map(
          (p) => `
        <button type="button" class="search-item" data-place-id="${p.id}">
          <span style="width:36px;height:36px;border-radius:999px;background:rgba(255,255,255,0.22);display:flex;align-items:center;justify-content:center;flex-shrink:0;">${UI.icon('clock')}</span>
          <div>
            <div class="search-item-title">${esc(p.name)}</div>
            <div class="search-item-sub">${esc(p.area)}</div>
          </div>
        </button>
      `
        )
        .join('');

      listEl.querySelectorAll('[data-place-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const place = DATA.MALANG_PLACES.find((x) => x.id === btn.getAttribute('data-place-id'));
          if (place) {
            state.lastRouteSelection.destName = place.name;
            state.lastRouteSelection.destCoords = { lat: place.lat, lng: place.lng };
            state.recentSearches = [place, ...state.recentSearches.filter((x) => x.id !== place.id)].slice(0, 5);
            saveState();
          }
          overlay.remove();
          navigate('route');
        });
      });
    }

    renderList('');
    input.addEventListener('input', () => renderList(input.value));
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && input.value.trim()) {
        state.lastRouteSelection.destName = input.value.trim();
        saveState();
        overlay.remove();
        navigate('route');
      }
    });
    document.getElementById('sr-back').addEventListener('click', () => overlay.remove());
  }

  function triggerDemoAlertBanner() {
    const alert = DATA.DEMO_ALERTS[alertDemoIdx % DATA.DEMO_ALERTS.length];
    alertDemoIdx++;
    UI.showBanner(alert);
    UI.triggerVibrateFeedback([120, 60, 120], state.settings.vibrateEnabled, 'Peringatan jalan baru!');
  }

  // =========================================================================
  // 5. LAYAR CARI RUTE (INPUT)
  // =========================================================================
  function renderRouteInput(root) {
    const sel = state.lastRouteSelection;
    root.innerHTML = `
      <section class="screen has-nav">
        <header class="sub-header">
          <button type="button" class="back-btn" id="rt-back" aria-label="Kembali ke Beranda">${UI.icon('back')}</button>
          <div class="sub-header-titles">
            <h1 class="sub-header-title">Cari Rute</h1>
            <div class="sub-header-sub">Menghindari penutupan &amp; genangan di Malang</div>
          </div>
        </header>

        <div class="page-body">
          <div class="glass-card">
            <div class="route-input-box">
              <div class="route-rail">
                <span class="rail-dot-start"></span>
                <span class="rail-line"></span>
                <span class="rail-dot-end"></span>
              </div>
              <div class="route-fields">
                <input type="text" class="route-field-input" id="rt-origin" value="${esc(sel.originName)}" placeholder="Titik asal" />
                <input type="text" class="route-field-input" id="rt-dest" value="${esc(sel.destName)}" placeholder="Tujuan di Kota Malang" />
              </div>
              <button type="button" class="swap-btn" id="rt-swap" title="Tukar asal dan tujuan">${UI.icon('swap')}</button>
            </div>
          </div>

          <div>
            <div class="section-label">Jenis Kendaraan</div>
            <div class="vehicle-row">
              <button type="button" class="vehicle-btn ${sel.vehicle === 'motor' ? 'active' : ''}" data-veh="motor">🛵 Motor</button>
              <button type="button" class="vehicle-btn ${sel.vehicle === 'mobil' ? 'active' : ''}" data-veh="mobil">🚗 Mobil</button>
              <button type="button" class="vehicle-btn ${sel.vehicle === 'truk' ? 'active' : ''}" data-veh="truk">🚚 Truk/Bus</button>
            </div>
          </div>

          <div>
            <div class="section-label">Tujuan Terakhir</div>
            <div class="recent-dest-card">
              ${state.recentSearches
                .slice(0, 3)
                .map(
                  (p) => `
                <button type="button" class="recent-dest-item" data-pick-dest="${esc(p.name)}">
                  <span class="recent-dest-icon">${UI.icon('clock')}</span>
                  <div style="flex:1;min-width:0;">
                    <div style="font-size:14px;font-weight:800;">${esc(p.name)}</div>
                    <div style="font-size:11.5px;opacity:0.9;">${esc(p.area)}</div>
                  </div>
                  <span style="font-size:18px;font-weight:700;">›</span>
                </button>
              `
                )
                .join('')}
            </div>
          </div>

          <button type="button" class="btn-primary" id="btn-search-route" style="margin-top:8px;">Cari Rute →</button>
        </div>
      </section>
    `;

    document.getElementById('rt-back').addEventListener('click', () => navigate('home'));

    document.getElementById('rt-swap').addEventListener('click', () => {
      const originEl = document.getElementById('rt-origin');
      const destEl = document.getElementById('rt-dest');
      const tmp = originEl.value;
      originEl.value = destEl.value;
      destEl.value = tmp;
    });

    root.querySelectorAll('[data-veh]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.lastRouteSelection.vehicle = btn.getAttribute('data-veh');
        saveState();
        root.querySelectorAll('[data-veh]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-veh') === state.lastRouteSelection.vehicle);
        });
      });
    });

    root.querySelectorAll('[data-pick-dest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const name = btn.getAttribute('data-pick-dest');
        document.getElementById('rt-dest').value = name;
        state.lastRouteSelection.destName = name;
        saveState();
      });
    });

    document.getElementById('btn-search-route').addEventListener('click', () => {
      const o = document.getElementById('rt-origin').value.trim() || 'Lokasi saya';
      const d = document.getElementById('rt-dest').value.trim() || 'Alun-alun Malang';
      state.lastRouteSelection.originName = o;
      state.lastRouteSelection.destName = d;
      selectedRouteId = 'route-1';
      saveState();
      navigate('route-results');
    });
  }

  // =========================================================================
  // 6. LAYAR HASIL RUTE & NAVIGASI (SIMULASI)
  // =========================================================================
  function renderRouteResults(root) {
    const sel = state.lastRouteSelection;
    const verified = getVerifiedReports();
    const activeRoute = DATA.ROUTE_TEMPLATES.find((r) => r.id === selectedRouteId) || DATA.ROUTE_TEMPLATES[0];
    const veh = sel.vehicle || 'motor';

    root.innerHTML = `
      <section class="screen screen-map-layout">
        <header class="sub-header">
          <button type="button" class="back-btn" id="rr-back" aria-label="Kembali">${UI.icon('back')}</button>
          <div class="sub-header-titles">
            <h1 class="sub-header-title">${navActive ? 'Navigasi Aktif' : 'Hasil Rute'}</h1>
            <div class="sub-header-sub">Menuju ${esc(sel.destName)} • ${veh === 'motor' ? 'Motor' : veh === 'mobil' ? 'Mobil' : 'Truk/Bus'}</div>
          </div>
        </header>

        <div class="map-stage" style="min-height:260px;">
          <div id="route-map" class="leaflet-map-box"></div>
          <div id="nav-hud-slot"></div>
        </div>

        <section class="home-sheet" id="route-sheet" style="max-height:50%;padding-bottom:22px;">
          <div class="sheet-handle"></div>
          <div id="route-sheet-content"></div>
        </section>
      </section>
    `;

    MAP.initRouteMap('route-map', DATA.ROUTE_TEMPLATES, selectedRouteId, verified, (rid) => {
      if (navActive) return;
      selectedRouteId = rid;
      renderRouteSheetContent();
      MAP.renderRouteLayers(DATA.ROUTE_TEMPLATES, selectedRouteId, verified);
    });

    if (navActive) {
      renderNavActiveUI();
    } else {
      renderRouteSheetContent();
    }

    document.getElementById('rr-back').addEventListener('click', () => {
      if (navActive) {
        stopNavigation();
        renderRouteResults(root);
      } else {
        navigate('route');
      }
    });
  }

  function renderRouteSheetContent() {
    const content = document.getElementById('route-sheet-content');
    if (!content) return;
    const verified = getVerifiedReports();
    const veh = state.lastRouteSelection.vehicle || 'motor';

    content.innerHTML = `
      <div class="route-alert-strip">
        <span class="route-alert-dot"></span>
        <span>Berdasarkan ${verified.length} laporan terverifikasi • rute utama via Veteran terkendala</span>
      </div>

      ${DATA.ROUTE_TEMPLATES.map((r) => {
        const mins = r.baseMinutes[veh] || r.baseMinutes.motor;
        const isActive = r.id === selectedRouteId;
        const truckNote = veh === 'truk' && r.id === 'route-3' ? ' • Terlalu sempit & portal tutup!' : '';
        return `
          <div class="route-option-card ${isActive ? 'active' : ''}" data-select-route="${r.id}">
            <div class="route-opt-top">
              <div class="route-opt-title">
                <span>${esc(r.name)}</span>
                ${r.recommended ? '<span class="route-ai-badge">★ REKOMENDASI</span>' : ''}
                ${r.issueType === 'blocked' ? '<span class="route-warn-badge">TERKENDALA</span>' : ''}
              </div>
              <div class="route-opt-time">${mins} mnt</div>
            </div>
            <div class="route-opt-meta">
              ${r.distanceKm.toFixed(1).replace('.', ',')} km • ${esc(r.summary)}${truckNote}
              ${state.premium.active ? `<div style="margin-top:3px;color:#1D4ED8;font-size:11px;">★ Detail Premium: ${esc(r.surfaceInfo)}</div>` : ''}
            </div>
            ${isActive ? `<button type="button" class="btn-green" data-start-nav="${r.id}">MULAI NAVIGASI</button>` : ''}
          </div>
        `;
      }).join('')}
    `;

    content.querySelectorAll('[data-select-route]').forEach((card) => {
      card.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-start-nav]')) return;
        selectedRouteId = card.getAttribute('data-select-route');
        renderRouteSheetContent();
        MAP.renderRouteLayers(DATA.ROUTE_TEMPLATES, selectedRouteId, verified);
      });
    });

    const startBtn = content.querySelector('[data-start-nav]');
    if (startBtn) {
      startBtn.addEventListener('click', () => startNavigation(selectedRouteId));
    }
  }

  function startNavigation(routeId) {
    selectedRouteId = routeId;
    const route = DATA.ROUTE_TEMPLATES.find((r) => r.id === routeId) || DATA.ROUTE_TEMPLATES[0];
    navActive = true;
    navPaused = false;
    navStepIdx = 0;
    navSubProgress = 0;
    navWarnedIds = new Set();
    navUsingSim = state.settings.simulationMode || !state.settings.gpsEnabled || !HW.supportsGPS();

    const titleEl = document.querySelector('#app-root .sub-header-title');
    if (titleEl) titleEl.textContent = 'Navigasi Aktif';

    if (!navUsingSim) {
      HW.startLocationWatch(
        (pos) => {
          MAP.updateNavRiderPosition(pos.lat, pos.lng, true);
        },
        (reason) => {
          navUsingSim = true;
          UI.showToast(`${reason} — beralih ke Mode Simulasi perjalanan.`);
          runNavSimulationLoop(route);
        }
      );
    }

    runNavSimulationLoop(route);
    renderNavActiveUI();

    if (route.issueType !== 'safe') {
      UI.showBanner({
        type: route.issueType === 'blocked' ? 'danger' : 'warning',
        title: route.issueType === 'blocked' ? 'Rute Terkendala!' : 'Peringatan Kondisi Jalan',
        body: route.summary + '. Pertimbangkan beralih ke Rute 1.'
      });
      UI.triggerVibrateFeedback([180, 70, 180], state.settings.vibrateEnabled, 'Peringatan kendala rute!');
    } else {
      UI.showBanner({
        type: 'success',
        icon: '🧭',
        title: navUsingSim ? 'Simulasi Navigasi Dimulai' : 'Navigasi GPS Dimulai',
        body: `Mengikuti ${route.name} menuju ${state.lastRouteSelection.destName}.`
      });
    }
  }

  function runNavSimulationLoop(route) {
    if (navTimer) clearInterval(navTimer);
    const coords = route.coords;
    MAP.updateNavRiderPosition(coords[0][0], coords[0][1], true);

    navTimer = setInterval(() => {
      if (!navActive || navPaused) return;
      navSubProgress += 0.22;
      if (navSubProgress >= 1) {
        navSubProgress = 0;
        navStepIdx++;
      }

      if (navStepIdx >= coords.length - 1) {
        const last = coords[coords.length - 1];
        MAP.updateNavRiderPosition(last[0], last[1], true);
        clearInterval(navTimer);
        navTimer = null;
        UI.showBanner({
          type: 'success',
          icon: '🏁',
          title: 'Anda Tiba di Tujuan!',
          body: `Perjalanan simulasi selesai di ${state.lastRouteSelection.destName}.`
        });
        UI.triggerVibrateFeedback([100, 60, 100], state.settings.vibrateEnabled, 'Tiba di tujuan');
        updateNavHudMetrics(route, 1);
        return;
      }

      const p1 = coords[navStepIdx];
      const p2 = coords[navStepIdx + 1];
      const lat = p1[0] + (p2[0] - p1[0]) * navSubProgress;
      const lng = p1[1] + (p2[1] - p1[1]) * navSubProgress;
      MAP.updateNavRiderPosition(lat, lng, true);

      // Cek kedekatan dengan kendala terverifikasi di rute ini
      const verified = getVerifiedReports();
      verified.forEach((rep) => {
        if (navWarnedIds.has(rep.id)) return;
        const dist = HW.haversineKm(lat, lng, rep.lat, rep.lng);
        if (dist < 0.28 && (route.hazardRefs || []).includes(rep.id)) {
          navWarnedIds.add(rep.id);
          UI.showBanner({
            type: 'danger',
            title: `Waspada: ${rep.title}`,
            body: `${rep.badgeLabel} — ${rep.description}`
          });
          UI.triggerVibrateFeedback([220, 80, 220], state.settings.vibrateEnabled, `Dekat ${rep.title}!`);
        }
      });

      const progress = (navStepIdx + navSubProgress) / (coords.length - 1);
      updateNavHudMetrics(route, progress);
    }, 520);
  }

  function renderNavActiveUI() {
    const route = DATA.ROUTE_TEMPLATES.find((r) => r.id === selectedRouteId) || DATA.ROUTE_TEMPLATES[0];
    const hudSlot = document.getElementById('nav-hud-slot');
    const content = document.getElementById('route-sheet-content');
    if (hudSlot) {
      hudSlot.innerHTML = `
        <div class="nav-hud-top">
          <div class="nav-hud-icon">↑</div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:11px;color:#FDE047;font-weight:800;">${navUsingSim ? 'MODE SIMULASI PERJALANAN' : 'PELACAKAN GPS AKTIF'}</div>
            <div id="nav-instr-text" style="font-size:13.5px;font-weight:700;margin-top:2px;">${esc(route.instructions[0])}</div>
          </div>
        </div>
      `;
    }

    if (content) {
      const veh = state.lastRouteSelection.vehicle || 'motor';
      const totalMin = route.baseMinutes[veh] || route.baseMinutes.motor;
      content.innerHTML = `
        <div style="display:flex;align-items:baseline;justify-content:space-between;color:#fff;">
          <div>
            <div style="font-size:20px;font-weight:800;" id="nav-eta-text">${totalMin} mnt tersisa</div>
            <div style="font-size:12px;opacity:0.92;" id="nav-dist-text">${route.distanceKm.toFixed(1).replace('.', ',')} km • ${esc(route.name)}</div>
          </div>
          <span class="status-badge solid-green">${navPaused ? 'Jeda' : 'Berjalan'}</span>
        </div>

        <div class="nav-progress-bar">
          <div class="nav-progress-fill" id="nav-prog-fill" style="width:4%;"></div>
        </div>

        ${route.issueType !== 'safe'
          ? `<button type="button" class="btn-yellow" id="btn-switch-safe" style="margin-bottom:10px;">Ganti ke Rute Alternatif Aman (Rute 1)</button>`
          : ''}

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button type="button" class="btn-outline" id="btn-nav-pause">${navPaused ? 'Lanjutkan' : 'Jeda Simulasi'}</button>
          <button type="button" class="btn-danger" id="btn-nav-stop">Keluar Navigasi</button>
        </div>
      `;

      const swBtn = document.getElementById('btn-switch-safe');
      if (swBtn) {
        swBtn.addEventListener('click', () => {
          stopNavigation();
          selectedRouteId = 'route-1';
          const root = document.getElementById('app-root');
          renderRouteResults(root);
          startNavigation('route-1');
        });
      }

      document.getElementById('btn-nav-pause').addEventListener('click', (ev) => {
        navPaused = !navPaused;
        ev.currentTarget.textContent = navPaused ? 'Lanjutkan' : 'Jeda Simulasi';
        UI.showToast(navPaused ? 'Simulasi dijeda.' : 'Simulasi dilanjutkan.');
      });

      document.getElementById('btn-nav-stop').addEventListener('click', () => {
        stopNavigation();
        UI.showToast('Navigasi dihentikan. Pelacakan lokasi dimatikan.');
        renderRouteResults(document.getElementById('app-root'));
      });
    }
  }

  function updateNavHudMetrics(route, progress) {
    const clamped = Math.max(0, Math.min(1, progress));
    const fill = document.getElementById('nav-prog-fill');
    const eta = document.getElementById('nav-eta-text');
    const dist = document.getElementById('nav-dist-text');
    const instr = document.getElementById('nav-instr-text');
    const veh = state.lastRouteSelection.vehicle || 'motor';
    const totalMin = route.baseMinutes[veh] || route.baseMinutes.motor;

    if (fill) fill.style.width = `${Math.round(clamped * 100)}%`;
    if (eta) {
      const remMin = Math.max(0, Math.ceil(totalMin * (1 - clamped)));
      eta.textContent = clamped >= 1 ? 'Tiba di tujuan' : `${remMin} mnt tersisa`;
    }
    if (dist) {
      const remKm = Math.max(0, route.distanceKm * (1 - clamped));
      dist.textContent = `${remKm.toFixed(1).replace('.', ',')} km • ${route.name}`;
    }
    if (instr) {
      const i = Math.min(route.instructions.length - 1, Math.floor(clamped * route.instructions.length));
      instr.textContent = route.instructions[i];
    }
  }

  function stopNavigation() {
    navActive = false;
    navPaused = false;
    if (navTimer) {
      clearInterval(navTimer);
      navTimer = null;
    }
    HW.stopLocationWatch();
  }

  // =========================================================================
  // 7. LAYAR BUAT LAPORAN
  // =========================================================================
  function renderCreateReport(root) {
    root.innerHTML = `
      <section class="screen">
        <header class="sub-header">
          <button type="button" class="back-btn" id="rep-back" aria-label="Kembali">${UI.icon('back')}</button>
          <div class="sub-header-titles">
            <h1 class="sub-header-title">Buat Laporan</h1>
            <div class="sub-header-sub">${isOffline() ? 'Offline — laporan disimpan ke antrean' : 'Target verifikasi maksimal 24 jam'}</div>
          </div>
        </header>

        <div class="page-body" style="padding-bottom:28px;">
          <!-- Media Upload -->
          <div class="glass-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:15px;">Foto / Video <span style="color:#DC2626;">*</span></strong>
              <span style="font-size:12px;font-weight:700;color:#475569;">${draftReport.media.length}/3 file</span>
            </div>
            <div class="media-grid" id="media-grid"></div>
            <input type="file" id="gallery-input" accept="image/*,video/*" multiple class="hidden" />
          </div>

          <!-- Kategori (tepat 1 kategori) -->
          <div>
            <div class="section-label">Kategori <span style="color:#DC2626;">*</span> (pilih tepat 1)</div>
            <div class="cat-chip-grid" id="cat-grid">
              ${DATA.CATEGORIES.map(
                (c) => `
                <button type="button" class="cat-select-chip ${draftReport.category === c.id ? 'selected' : ''}" data-cat="${c.id}">
                  ${draftReport.category === c.id ? '✓ ' : ''}${esc(c.label)}
                </button>
              `
              ).join('')}
            </div>
          </div>

          <!-- Lokasi GPS + Geser di Peta -->
          <div>
            <div class="section-label">Lokasi</div>
            <div class="glass-card">
              <div class="loc-box">
                <div class="loc-icon">${UI.icon('gps')}</div>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" id="loc-name-text">${esc(draftReport.locationName)}</div>
                  <div style="font-size:11.5px;color:#334155;" id="loc-sub-text">
                    ${draftReport.locationSimulated ? 'Mode Simulasi' : `Akurasi GPS ±${draftReport.accuracy} m`} • ${draftReport.lat.toFixed(4)}, ${draftReport.lng.toFixed(4)}
                  </div>
                </div>
                <button type="button" class="loc-btn" id="btn-edit-loc">Ubah</button>
              </div>
              <div style="margin-top:8px;display:flex;gap:8px;">
                <button type="button" class="demo-btn" style="background:#EFF6FF;color:#1D4ED8;" id="btn-refresh-gps">↻ Ambil Ulang GPS</button>
              </div>
            </div>
          </div>

          <!-- Keterangan (maks 200 karakter) -->
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div class="section-label">Keterangan <span style="color:#DC2626;">*</span></div>
              <span id="desc-counter" style="font-size:12px;font-weight:800;color:#475569;">${draftReport.description.length}/200</span>
            </div>
            <textarea id="rep-desc" class="report-textarea" maxlength="200" placeholder="Jelaskan kondisi jalan, lajur terdampak, atau jam penutupan...">${esc(draftReport.description)}</textarea>
          </div>

          <div class="info-notice-box">
            <span>ℹ️</span>
            <span>Laporan diverifikasi tim maks. 24 jam. Laporan terverifikasi langsung tampil di peta JalurKita.</span>
          </div>

          <button type="button" class="btn-primary" id="btn-submit-report">
            ${isOffline() ? 'Simpan ke Antrean Offline →' : 'Kirim Laporan →'}
          </button>
        </div>
      </section>
    `;

    renderDraftMediaGrid();

    // Auto-isi GPS pertama kali saat buka layar Buat Laporan
    if (draftReport.locationReason === 'Menunggu lokasi GPS') {
      fetchDraftGps(false);
    }

    document.getElementById('rep-back').addEventListener('click', () => navigate('home'));

    root.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftReport.category = btn.getAttribute('data-cat');
        root.querySelectorAll('[data-cat]').forEach((b) => {
          const id = b.getAttribute('data-cat');
          const c = getCategory(id);
          const sel = id === draftReport.category;
          b.classList.toggle('selected', sel);
          b.textContent = (sel ? '✓ ' : '') + c.label;
        });
      });
    });

    const descEl = document.getElementById('rep-desc');
    const counterEl = document.getElementById('desc-counter');
    descEl.addEventListener('input', () => {
      if (descEl.value.length > 200) descEl.value = descEl.value.slice(0, 200);
      draftReport.description = descEl.value;
      counterEl.textContent = `${descEl.value.length}/200`;
      counterEl.style.color = descEl.value.length >= 190 ? '#DC2626' : '#475569';
    });

    document.getElementById('btn-refresh-gps').addEventListener('click', () => fetchDraftGps(true));
    document.getElementById('btn-edit-loc').addEventListener('click', openLocationPickerModal);

    // Galeri / file input fallback
    const galleryInput = document.getElementById('gallery-input');
    galleryInput.addEventListener('change', async () => {
      const files = Array.from(galleryInput.files || []);
      for (let i = 0; i < files.length; i++) {
        if (draftReport.media.length >= 3) {
          UI.showToast('Maksimal 3 file foto/video per laporan.');
          break;
        }
        const file = files[i];
        if (file.type.startsWith('video/')) {
          const mb = (file.size / (1024 * 1024)).toFixed(1);
          draftReport.media.push({
            type: 'video',
            name: file.name,
            sizeLabel: `${mb} MB`,
            label: `Video ${draftReport.media.length + 1}`,
            dataUrl: null
          });
        } else if (file.type.startsWith('image/')) {
          try {
            const dataUrl = await HW.compressImageFile(file);
            draftReport.media.push({
              type: 'image',
              name: file.name,
              label: `Foto ${draftReport.media.length + 1}`,
              dataUrl
            });
          } catch (_) {
            UI.showToast('Gagal memuat gambar.');
          }
        }
      }
      galleryInput.value = '';
      renderDraftMediaGrid();
    });

    document.getElementById('btn-submit-report').addEventListener('click', submitDraftReport);
  }

  async function fetchDraftGps(showFeedback) {
    const loc = await HW.getCurrentLocation({
      gpsEnabled: state.settings.gpsEnabled,
      forceSimulation: state.settings.simulationMode,
      fallback: { lat: draftReport.lat, lng: draftReport.lng }
    });
    draftReport.lat = loc.lat;
    draftReport.lng = loc.lng;
    draftReport.accuracy = loc.accuracy;
    draftReport.locationSimulated = loc.simulated;
    draftReport.locationReason = loc.reason || 'GPS aktif';
    draftReport.locationName = loc.street.name;

    const nameEl = document.getElementById('loc-name-text');
    const subEl = document.getElementById('loc-sub-text');
    if (nameEl) nameEl.textContent = draftReport.locationName;
    if (subEl) {
      subEl.textContent = `${loc.simulated ? 'Mode Simulasi' : `Akurasi GPS ±${loc.accuracy} m`} • ${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`;
    }
    if (showFeedback) {
      UI.showToast(loc.simulated ? `Mode Simulasi: ${loc.reason}` : `GPS terbarui (±${loc.accuracy} m)`);
    }
  }

  function renderDraftMediaGrid() {
    const grid = document.getElementById('media-grid');
    if (!grid) return;

    const itemsHtml = draftReport.media
      .map((m, idx) => {
        const preview = m.dataUrl
          ? `<img src="${m.dataUrl}" alt="${esc(m.label || 'Media')}" />`
          : `<div style="width:100%;height:100%;background:linear-gradient(135deg,#334155,#0F172A);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;font-weight:700;gap:4px;"><span style="font-size:22px;">${m.type === 'video' ? '▶' : '🖼'}</span><span>${esc(m.sizeLabel || 'Siap')}</span></div>`;
        return `
          <div class="media-slot">
            ${preview}
            <span class="media-slot-label">${esc(m.label || (m.type === 'video' ? 'Video' : 'Foto'))}</span>
            <button type="button" class="media-remove-btn" data-rm-media="${idx}" aria-label="Hapus file">&times;</button>
          </div>
        `;
      })
      .join('');

    const addBtn =
      draftReport.media.length < 3
        ? `<button type="button" class="media-add-btn" id="btn-add-media"><span class="media-add-plus">+</span><span>Tambah</span></button>`
        : '';

    grid.innerHTML = itemsHtml + addBtn;

    grid.querySelectorAll('[data-rm-media]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-rm-media'));
        draftReport.media.splice(idx, 1);
        renderDraftMediaGrid();
      });
    });

    const addEl = document.getElementById('btn-add-media');
    if (addEl) {
      addEl.addEventListener('click', openMediaPickerModal);
    }

    const counter = grid.parentElement.querySelector('span');
    if (counter) counter.textContent = `${draftReport.media.length}/3 file`;
  }

  function openMediaPickerModal() {
    UI.openModal(`
      <h3 style="margin:6px 0 4px;font-size:18px;font-weight:800;color:#0F172A;">Tambah Bukti Kondisi Jalan</h3>
      <p style="margin:0 0 14px;font-size:12.5px;color:#1E293B;">Maksimal 3 file foto/video. Izin kamera hanya diminta saat dibuka.</p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <button type="button" class="btn-primary" id="mp-camera">${UI.icon('camera')} Buka Kamera</button>
        <button type="button" class="btn-outline" id="mp-gallery">🖼 Pilih dari Galeri / File</button>
        <button type="button" class="btn-yellow" id="mp-sim">✨ Pakai Foto Simulasi</button>
        <button type="button" class="btn-ghost-sm" style="color:#0F172A;margin-top:4px;" id="mp-cancel">Batal</button>
      </div>
    `);

    document.getElementById('mp-camera').addEventListener('click', () => {
      UI.closeModal();
      openCameraOverlay();
    });
    document.getElementById('mp-gallery').addEventListener('click', () => {
      UI.closeModal();
      const input = document.getElementById('gallery-input');
      if (input) input.click();
    });
    document.getElementById('mp-sim').addEventListener('click', () => {
      UI.closeModal();
      const cat = getCategory(draftReport.category);
      const dataUrl = HW.createSimulatedSamplePhoto(cat.label, cat.color);
      draftReport.media.push({
        type: 'image',
        name: `simulasi-${Date.now()}.jpg`,
        label: `Foto ${draftReport.media.length + 1}`,
        simulated: true,
        dataUrl
      });
      renderDraftMediaGrid();
      UI.showToast('Foto simulasi ditambahkan.');
    });
    document.getElementById('mp-cancel').addEventListener('click', UI.closeModal);
  }

  // ---- Overlay Kamera Live (getUserMedia + stop tracks saat keluar) ----
  async function openCameraOverlay() {
    closeCameraOverlay();
    const phone = document.getElementById('phone-frame');
    if (!phone) return;

    cameraMode = 'photo';
    cameraRecording = false;
    cameraRecordSec = 0;

    const overlay = document.createElement('div');
    overlay.id = 'camera-overlay';
    overlay.className = 'camera-overlay';
    overlay.innerHTML = `
      <div class="camera-top-bar">
        <button type="button" class="btn-ghost-sm" id="cam-close">✕ Tutup</button>
        <span id="cam-rec-status" style="font-size:12px;font-weight:800;color:#FACC15;">KAMERA</span>
        <button type="button" class="btn-ghost-sm" id="cam-flip">↻ Putar</button>
      </div>
      <div class="camera-viewport" id="cam-viewport">
        <video id="cam-video" playsinline muted autoplay></video>
      </div>
      <div class="camera-controls">
        <div class="camera-mode-tabs">
          <button type="button" id="cam-mode-video">VIDEO</button>
          <button type="button" id="cam-mode-photo" class="active">FOTO</button>
        </div>
        <button type="button" class="shutter-btn" id="cam-shutter" aria-label="Ambil gambar atau rekam video">
          <span class="shutter-inner"></span>
        </button>
      </div>
    `;
    phone.appendChild(overlay);

    const videoEl = document.getElementById('cam-video');
    const viewport = document.getElementById('cam-viewport');

    const startCam = async () => {
      if (state.settings.simulationMode) {
        showCameraFallback('Mode Simulasi aktif di Pengaturan.');
        return;
      }
      try {
        await HW.startCamera(videoEl, cameraFacing);
      } catch (err) {
        showCameraFallback(err.message || 'Izin kamera ditolak atau tidak didukung.');
      }
    };

    function showCameraFallback(msg) {
      if (!viewport) return;
      viewport.innerHTML = `
        <div class="camera-fallback-card">
          <div style="font-size:44px;margin-bottom:8px;">📷</div>
          <h3 style="margin:0 0 6px;">Mode Simulasi Kamera</h3>
          <p style="font-size:13px;color:#CBD5E1;line-height:1.45;margin:0 0 16px;">${esc(msg)}</p>
          <button type="button" class="btn-yellow" id="cam-use-sim" style="margin-bottom:10px;">Ambil Foto Simulasi</button>
          <button type="button" class="btn-outline" id="cam-use-file">Unggah dari File / Galeri</button>
        </div>
      `;
      document.getElementById('cam-use-sim').addEventListener('click', () => {
        const cat = getCategory(draftReport.category);
        draftReport.media.push({
          type: cameraMode,
          name: `sim-${Date.now()}.${cameraMode === 'video' ? 'webm' : 'jpg'}`,
          label: `${cameraMode === 'video' ? 'Video' : 'Foto'} ${draftReport.media.length + 1}`,
          sizeLabel: cameraMode === 'video' ? '0:05' : null,
          simulated: true,
          dataUrl: cameraMode === 'photo' ? HW.createSimulatedSamplePhoto(cat.label, cat.color) : null
        });
        closeCameraOverlay();
        renderDraftMediaGrid();
      });
      document.getElementById('cam-use-file').addEventListener('click', () => {
        closeCameraOverlay();
        const input = document.getElementById('gallery-input');
        if (input) input.click();
      });
    }

    document.getElementById('cam-close').addEventListener('click', closeCameraOverlay);
    document.getElementById('cam-flip').addEventListener('click', () => {
      cameraFacing = cameraFacing === 'environment' ? 'user' : 'environment';
      startCam();
    });

    const tabVideo = document.getElementById('cam-mode-video');
    const tabPhoto = document.getElementById('cam-mode-photo');
    tabVideo.addEventListener('click', () => {
      cameraMode = 'video';
      tabVideo.classList.add('active');
      tabPhoto.classList.remove('active');
    });
    tabPhoto.addEventListener('click', () => {
      cameraMode = 'photo';
      tabPhoto.classList.add('active');
      tabVideo.classList.remove('active');
    });

    document.getElementById('cam-shutter').addEventListener('click', () => {
      if (!HW.isCameraActive()) return;
      if (cameraMode === 'photo') {
        const dataUrl = HW.capturePhotoFromVideo(videoEl);
        draftReport.media.push({
          type: 'image',
          name: `kamera-${Date.now()}.jpg`,
          label: `Foto ${draftReport.media.length + 1}`,
          dataUrl
        });
        UI.showToast('Foto berhasil diambil.');
        closeCameraOverlay();
        renderDraftMediaGrid();
      } else {
        const btn = document.getElementById('cam-shutter');
        const status = document.getElementById('cam-rec-status');
        if (!cameraRecording) {
          try {
            HW.startVideoRecording((blob) => {
              const mb = (blob.size / (1024 * 1024)).toFixed(1);
              draftReport.media.push({
                type: 'video',
                name: `video-${Date.now()}.webm`,
                label: `Video 0:${String(Math.max(1, cameraRecordSec)).padStart(2, '0')}`,
                sizeLabel: `${mb} MB`,
                dataUrl: null
              });
              closeCameraOverlay();
              renderDraftMediaGrid();
            });
            cameraRecording = true;
            cameraRecordSec = 0;
            btn.classList.add('recording');
            status.textContent = '● MEREKAM 0:00';
            cameraRecordTimer = setInterval(() => {
              cameraRecordSec++;
              status.textContent = `● MEREKAM 0:${String(cameraRecordSec).padStart(2, '0')}`;
              if (cameraRecordSec >= 8) {
                HW.stopVideoRecording();
              }
            }, 1000);
          } catch (err) {
            UI.showToast(err.message);
          }
        } else {
          HW.stopVideoRecording();
        }
      }
    });

    startCam();
  }

  function closeCameraOverlay() {
    if (cameraRecordTimer) {
      clearInterval(cameraRecordTimer);
      cameraRecordTimer = null;
    }
    cameraRecording = false;
    HW.stopCamera();
    const el = document.getElementById('camera-overlay');
    if (el) el.remove();
  }

  // ---- Modal Picker Geser Lokasi di Peta ----
  function openLocationPickerModal() {
    let pickedLat = draftReport.lat;
    let pickedLng = draftReport.lng;
    let pickedStreet = HW.resolveNearestMalangStreet(pickedLat, pickedLng);

    UI.openModal(`
      <h3 style="margin:6px 0 4px;font-size:17px;font-weight:800;color:#0F172A;">Geser Pin Lokasi</h3>
      <p style="margin:0 0 8px;font-size:12px;color:#1E293B;">Ketuk peta atau seret pin biru ke titik tepat kondisi jalan.</p>
      <div id="picker-map" class="picker-map-box"></div>
      <div style="background:rgba(255,255,255,0.92);padding:10px 12px;border-radius:12px;margin-bottom:12px;">
        <div style="font-size:13px;font-weight:800;" id="pk-name">${esc(pickedStreet.name)}</div>
        <div style="font-size:11.5px;color:#475569;" id="pk-coords">${pickedLat.toFixed(5)}, ${pickedLng.toFixed(5)}</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <button type="button" class="btn-outline" id="pk-cancel">Batal</button>
        <button type="button" class="btn-primary" id="pk-save">Gunakan Lokasi</button>
      </div>
    `);

    MAP.initPickerMap('picker-map', pickedLat, pickedLng, (lat, lng) => {
      pickedLat = lat;
      pickedLng = lng;
      pickedStreet = HW.resolveNearestMalangStreet(lat, lng);
      const nEl = document.getElementById('pk-name');
      const cEl = document.getElementById('pk-coords');
      if (nEl) nEl.textContent = pickedStreet.name;
      if (cEl) cEl.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    });

    document.getElementById('pk-cancel').addEventListener('click', UI.closeModal);
    document.getElementById('pk-save').addEventListener('click', () => {
      draftReport.lat = pickedLat;
      draftReport.lng = pickedLng;
      draftReport.locationName = pickedStreet.name;
      draftReport.locationSimulated = false;
      draftReport.locationReason = 'Dipilih manual di peta';
      UI.closeModal();
      const nameEl = document.getElementById('loc-name-text');
      const subEl = document.getElementById('loc-sub-text');
      if (nameEl) nameEl.textContent = draftReport.locationName;
      if (subEl) subEl.textContent = `Dipilih manual • ${pickedLat.toFixed(4)}, ${pickedLng.toFixed(4)}`;
      UI.showToast('Lokasi laporan diperbarui.');
    });
  }

  function submitDraftReport() {
    if (!draftReport.category) {
      UI.showToast('Pilih tepat 1 kategori laporan.');
      return;
    }
    if (draftReport.media.length === 0) {
      UI.showToast('Tambahkan minimal 1 foto atau video (maks. 3 file).');
      return;
    }
    const desc = (draftReport.description || '').trim();
    if (!desc) {
      UI.showToast('Isi keterangan singkat kondisi jalan.');
      return;
    }
    if (desc.length > 200) {
      UI.showToast('Keterangan maksimal 200 karakter.');
      return;
    }

    const cat = getCategory(draftReport.category);
    const offlineNow = isOffline();
    const newId = 'rep-' + Date.now();
    const streetShort = draftReport.locationName.split(',')[0];

    const newReport = {
      id: newId,
      owner: 'user',
      category: draftReport.category,
      title: streetShort,
      locationName: draftReport.locationName,
      lat: draftReport.lat,
      lng: draftReport.lng,
      status: 'pending',
      pendingSync: offlineNow,
      severity: cat.id === 'penutupan' || cat.id === 'banjir' ? 'high' : 'medium',
      badgeLabel: cat.id === 'portal' ? 'Portal' : cat.label,
      portalState: cat.id === 'portal' ? 'tutup' : undefined,
      schedule: offlineNow ? 'Antrean offline' : 'Target ≤ 24 jam',
      surface: cat.shortDesc,
      slope: cat.id === 'medan-curam' ? 'Tanjakan/turunan curam' : 'Datar',
      distanceLabel: 'Terbaru',
      verifierLabel: offlineNow ? 'Menunggu sinyal untuk dikirim' : 'Dalam antrean telaah',
      description: desc,
      updatedAt: new Date().toISOString(),
      updatedText: offlineNow ? 'Antrean offline' : 'Baru saja',
      media: draftReport.media.slice(0, 3)
    };

    state.reports.unshift(newReport);
    if (offlineNow) state.offlineQueueIds.push(newId);
    saveState();

    lastSubmittedInfo = {
      id: newId,
      offline: offlineNow,
      category: cat.label,
      location: draftReport.locationName
    };
    draftReport = createFreshDraft();
    navigate('report-success');
  }

  // =========================================================================
  // 8. LAYAR LAPORAN BERHASIL
  // =========================================================================
  function renderReportSuccess(root) {
    const info = lastSubmittedInfo || { offline: false, category: 'Kondisi Jalan', location: 'Kota Malang' };
    root.innerHTML = `
      <section class="screen">
        <header class="sub-header">
          <button type="button" class="back-btn" id="suc-back" aria-label="Kembali ke Beranda">${UI.icon('back')}</button>
          <div class="sub-header-titles">
            <h1 class="sub-header-title">Buat Laporan</h1>
          </div>
        </header>

        <div class="success-center">
          <div class="success-ring" style="${info.offline ? 'border-color:#F59E0B;' : ''}">
            <div class="success-inner" style="${info.offline ? 'background:#F59E0B;' : ''}">${info.offline ? '⏳' : '✓'}</div>
          </div>
          <h2 style="margin:0 0 8px;font-size:24px;font-weight:800;color:#0F172A;">
            ${info.offline ? 'Masuk Antrean Offline!' : 'Laporan terkirim!'}
          </h2>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#1E293B;max-width:290px;">
            ${info.offline
              ? 'Tidak ada sinyal saat ini. Laporan akan otomatis dikirim begitu perangkat kembali online.'
              : 'Laporanmu sedang diverifikasi admin dengan target maksimal 24 jam.'}
          </p>
          <span class="status-badge ${info.offline ? 'warning' : 'blue'}" style="font-size:12px;padding:6px 14px;">
            ${esc(info.category)} • ${esc(info.location)}
          </span>
        </div>

        <div style="padding:18px 20px calc(22px + var(--safe-bottom));display:flex;flex-direction:column;gap:10px;background:rgba(255,255,255,0.45);border-radius:26px 26px 0 0;">
          <button type="button" class="btn-primary" id="suc-to-list">Lihat Laporan Saya</button>
          <button type="button" class="btn-outline" id="suc-to-home">Kembali ke Beranda</button>
        </div>
      </section>
    `;

    document.getElementById('suc-back').addEventListener('click', () => navigate('home'));
    document.getElementById('suc-to-home').addEventListener('click', () => navigate('home'));
    document.getElementById('suc-to-list').addEventListener('click', () => {
      reportsTab = 'semua';
      navigate('reports');
    });
  }

  // =========================================================================
  // 9. LAYAR DAFTAR LAPORAN SAYA (+ TOMBOL DEMO VERIFIKASI ADMIN)
  // =========================================================================
  function renderMyReports(root) {
    const mine = getUserReports();
    const counts = {
      semua: mine.length,
      pending: mine.filter((r) => r.status === 'pending').length,
      verified: mine.filter((r) => r.status === 'verified').length,
      rejected: mine.filter((r) => r.status === 'rejected').length
    };

    const filtered = reportsTab === 'semua' ? mine : mine.filter((r) => r.status === reportsTab);

    root.innerHTML = `
      <section class="screen has-nav">
        <div class="reports-hero-card">
          <div>
            <h1>Laporan Saya</h1>
            <p>Pantau verifikasi (target ≤ 24 jam) &amp; simulasi keputusan admin</p>
          </div>
          <button type="button" class="icon-circle-btn" style="background:#2563EB;" id="lr-bell" aria-label="Picu banner notifikasi">
            ${UI.icon('bell')}
          </button>
        </div>

        <div class="filter-chips-row" style="padding:0 14px 8px;">
          <button type="button" class="chip ${reportsTab === 'semua' ? 'active' : ''}" style="color:#0F172A;background:${reportsTab === 'semua' ? '#2563EB' : 'rgba(255,255,255,0.75)'};${reportsTab === 'semua' ? 'color:#fff;' : ''}" data-rtab="semua">Semua ${counts.semua}</button>
          <button type="button" class="chip ${reportsTab === 'pending' ? 'active' : ''}" style="color:#0F172A;background:${reportsTab === 'pending' ? '#2563EB' : 'rgba(255,255,255,0.75)'};${reportsTab === 'pending' ? 'color:#fff;' : ''}" data-rtab="pending">Menunggu ${counts.pending}</button>
          <button type="button" class="chip ${reportsTab === 'verified' ? 'active' : ''}" style="color:#0F172A;background:${reportsTab === 'verified' ? '#2563EB' : 'rgba(255,255,255,0.75)'};${reportsTab === 'verified' ? 'color:#fff;' : ''}" data-rtab="verified">Diverifikasi ${counts.verified}</button>
          <button type="button" class="chip ${reportsTab === 'rejected' ? 'active' : ''}" style="color:#0F172A;background:${reportsTab === 'rejected' ? '#2563EB' : 'rgba(255,255,255,0.75)'};${reportsTab === 'rejected' ? 'color:#fff;' : ''}" data-rtab="rejected">Ditolak ${counts.rejected}</button>
        </div>

        <div class="page-body" style="padding-top:6px;">
          ${filtered.length === 0 ? `<div class="glass-card empty-state">Belum ada laporan pada tab ini. Tekan tombol <strong>+</strong> untuk membuat laporan baru.</div>` : ''}
          ${filtered.map(renderReportCardHtml).join('')}
        </div>
      </section>
    `;

    document.getElementById('lr-bell').addEventListener('click', triggerDemoAlertBanner);

    root.querySelectorAll('[data-rtab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        reportsTab = tab.getAttribute('data-rtab');
        renderMyReports(root);
      });
    });

    root.querySelectorAll('[data-approve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-approve');
        const rep = state.reports.find((r) => r.id === id);
        if (!rep) return;
        rep.status = 'verified';
        rep.pendingSync = false;
        rep.badgeLabel = getCategory(rep.category).id === 'portal' ? 'Tutup' : getCategory(rep.category).label;
        rep.verifierLabel = 'Terverifikasi admin (demo)';
        rep.updatedText = 'Baru saja';
        state.offlineQueueIds = state.offlineQueueIds.filter((q) => q !== id);
        selectedHomeReportId = rep.id;
        saveState();

        UI.showBanner({
          type: 'success',
          title: 'Laporan Diverifikasi!',
          body: `${rep.title} kini muncul sebagai marker di Peta Beranda.`
        });
        UI.triggerVibrateFeedback([100, 50, 100], state.settings.vibrateEnabled, 'Laporan terverifikasi');
        renderMyReports(root);
      });
    });

    root.querySelectorAll('[data-reject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-reject');
        const rep = state.reports.find((r) => r.id === id);
        if (!rep) return;
        rep.status = 'rejected';
        rep.pendingSync = false;
        rep.rejectReason = 'Simulasi admin: Foto kurang jelas atau titik belum akurat.';
        rep.verifierLabel = 'Admin JalurKita (demo)';
        rep.updatedText = 'Baru saja';
        state.offlineQueueIds = state.offlineQueueIds.filter((q) => q !== id);
        saveState();

        UI.showBanner({
          type: 'danger',
          title: 'Laporan Ditolak',
          body: `${rep.title}: ${rep.rejectReason}`
        });
        renderMyReports(root);
      });
    });

    root.querySelectorAll('[data-sync-now]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.settings.simulatedOffline) {
          state.settings.simulatedOffline = false;
        }
        flushOfflineQueue(true);
        renderMyReports(root);
      });
    });
  }

  function renderReportCardHtml(rep) {
    const cat = getCategory(rep.category);
    const color = MAP.getMarkerColor(rep);
    const sym = MAP.getMarkerSymbol(rep);
    const thumb =
      rep.media && rep.media[0] && rep.media[0].dataUrl
        ? `<img src="${rep.media[0].dataUrl}" alt="${esc(rep.title)}" />`
        : sym;

    let statusBadge = `<span class="status-badge blue">Menunggu</span>`;
    if (rep.pendingSync) statusBadge = `<span class="status-badge solid-amber">Antrean Offline</span>`;
    else if (rep.status === 'verified') statusBadge = `<span class="status-badge solid-green">Diverifikasi</span>`;
    else if (rep.status === 'rejected') statusBadge = `<span class="status-badge solid-red">Ditolak</span>`;

    return `
      <article class="report-card">
        <div class="report-card-row">
          <div class="report-thumb" style="background:${color};">${thumb}</div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="font-size:14.5px;color:#0F172A;">${esc(cat.label)}</strong>
              ${statusBadge}
            </div>
            <div style="font-size:12.5px;font-weight:700;color:#1D4ED8;margin-top:3px;display:flex;align-items:center;gap:4px;">
              ${UI.icon('pin')} <span>${esc(rep.title)}</span>
            </div>
            <div style="font-size:11.5px;color:#334155;margin-top:3px;">
              ${esc(rep.updatedText)} • ${esc(rep.status === 'rejected' && rep.rejectReason ? rep.rejectReason : rep.verifierLabel)}
            </div>
            <div style="font-size:12px;color:#0F172A;margin-top:5px;line-height:1.4;">${esc(rep.description)}</div>
          </div>
        </div>

        ${rep.pendingSync
          ? `<div class="report-demo-actions">
               <button type="button" class="demo-btn sync" data-sync-now="${rep.id}">📤 Simulasikan Online &amp; Kirim</button>
             </div>`
          : rep.status === 'pending'
            ? `<div class="report-demo-actions">
                 <span style="font-size:11px;font-weight:800;color:#1E3A8A;align-self:center;">Demo Admin:</span>
                 <button type="button" class="demo-btn approve" data-approve="${rep.id}">✓ Verifikasi</button>
                 <button type="button" class="demo-btn reject" data-reject="${rep.id}">✕ Tolak</button>
               </div>`
            : ''}
      </article>
    `;
  }

  // =========================================================================
  // 10. LAYAR PROFIL & PENGATURAN (+ INFO BADGE NFT)
  // =========================================================================
  function renderProfile(root) {
    const mine = getUserReports();
    const verifiedCount = mine.filter((r) => r.status === 'verified').length;
    const pendingCount = mine.filter((r) => r.status === 'pending').length;

    const avatarHtml = state.user.avatarDataUrl
      ? `<img src="${state.user.avatarDataUrl}" alt="${esc(state.user.name)}" style="width:100%;height:100%;object-fit:cover;" />`
      : `<span style="font-size:26px;font-weight:800;color:#64748B;">${esc((state.user.name || 'M').charAt(0).toUpperCase())}</span>`;

    root.innerHTML = `
      <section class="screen has-nav">
        <div class="page-body" style="padding-top:calc(var(--safe-top) + 18px);">
          <h1 style="margin:0;font-size:22px;font-weight:800;color:#0F172A;">Profil &amp; Pengaturan</h1>

          <div class="glass-card" style="display:flex;align-items:center;gap:12px;">
            <div style="width:54px;height:54px;border-radius:999px;background:#E2E8F0;border:2px solid #fff;overflow:hidden;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              ${avatarHtml}
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:16px;font-weight:800;">${esc(state.user.name)}</div>
              <div style="font-size:12px;color:#334155;">${esc(state.user.email)}</div>
              <span class="status-badge success" style="display:inline-block;margin-top:4px;font-size:10.5px;">Terverifikasi ✓</span>
            </div>
            <button type="button" class="loc-btn" id="pf-edit">Edit</button>
          </div>

          <div class="profile-banner-premium">
            <div class="crown-circle">${UI.icon('crown')}</div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:15px;font-weight:800;color:#0F172A;">
                ${state.premium.active ? 'JalurKita Premium Aktif ★' : 'JalurKita Premium'}
              </div>
              <div style="font-size:11.5px;color:#1E293B;">
                ${state.premium.active ? 'Simulasi langganan aktif · tanpa pembayaran asli' : 'Bebas iklan &amp; info jalur 30 hari'}
              </div>
              ${!state.premium.active ? `<div style="font-size:11.5px;font-weight:800;color:#FEF08A;margin-top:2px;">Mulai Rp14.900/bulan</div>` : ''}
            </div>
            <button type="button" class="demo-btn" style="background:#FACC15;color:#0F172A;padding:8px 12px;" id="pf-premium">
              ${state.premium.active ? 'Kelola' : 'Lihat Paket'}
            </button>
          </div>

          <div class="stats-grid-3">
            <div class="stat-tile red">
              <div class="stat-val">${mine.length}</div>
              <div class="stat-lbl">Laporan</div>
            </div>
            <div class="stat-tile green">
              <div class="stat-val">${verifiedCount}</div>
              <div class="stat-lbl">Diverifikasi</div>
            </div>
            <div class="stat-tile yellow">
              <div class="stat-val">${pendingCount}</div>
              <div class="stat-lbl">Menunggu</div>
            </div>
          </div>

          <!-- Badge NFT: HANYA INFORMASI (sesuai ruang lingkup, tanpa layar Koin & Badge) -->
          <div class="glass-card">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <strong style="font-size:15px;">Badge NFT</strong>
              <span style="font-size:11px;font-weight:700;color:#475569;">Hanya informasi</span>
            </div>
            <div class="badges-row">
              ${DATA.NFT_BADGES.map((b) => {
                const owned = verifiedCount >= b.minVerified;
                return `
                  <button type="button" class="nft-badge-btn" data-badge-id="${b.id}">
                    <span class="nft-circle ${owned ? '' : 'locked'}">${b.level}</span>
                    <span style="font-size:12px;font-weight:800;color:#0F172A;">${esc(b.name)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="section-label">Pengaturan</div>
          <div class="glass-card">
            <div class="setting-row">
              <div class="setting-left">
                <span class="setting-ico">${UI.icon('gps')}</span>
                <div>
                  <div style="font-size:13.5px;font-weight:800;">Izin lokasi (GPS)</div>
                  <div style="font-size:11px;color:#475569;">Isi otomatis lokasi saat melapor</div>
                </div>
              </div>
              <button type="button" class="toggle-switch ${state.settings.gpsEnabled ? 'on' : ''}" id="tg-gps" aria-label="Toggle GPS"></button>
            </div>

            <div class="setting-row">
              <div class="setting-left">
                <span class="setting-ico">${UI.icon('vibrate')}</span>
                <div>
                  <div style="font-size:13.5px;font-weight:800;">Getar peringatan jalan</div>
                  <div style="font-size:11px;color:#475569;">Aktif saat dekat lubang / penutupan</div>
                </div>
              </div>
              <button type="button" class="toggle-switch ${state.settings.vibrateEnabled ? 'on' : ''}" id="tg-vib" aria-label="Toggle Getar"></button>
            </div>

            <div class="setting-row">
              <div class="setting-left">
                <span class="setting-ico">${UI.icon('camera')}</span>
                <div>
                  <div style="font-size:13.5px;font-weight:800;">Mode Simulasi (GPS/Kamera)</div>
                  <div style="font-size:11px;color:#475569;">Pakai lokasi dummy &amp; perjalanan otomatis</div>
                </div>
              </div>
              <button type="button" class="toggle-switch ${state.settings.simulationMode ? 'on' : ''}" id="tg-sim" aria-label="Toggle Mode Simulasi"></button>
            </div>

            <div class="setting-row">
              <div class="setting-left">
                <span class="setting-ico">${UI.icon('wifiOff')}</span>
                <div>
                  <div style="font-size:13.5px;font-weight:800;">Simulasikan Offline</div>
                  <div style="font-size:11px;color:#475569;">Uji cache &amp; antrean laporan offline</div>
                </div>
              </div>
              <button type="button" class="toggle-switch ${state.settings.simulatedOffline ? 'on' : ''}" id="tg-off" aria-label="Toggle Simulasi Offline"></button>
            </div>

            <button type="button" class="setting-row" style="width:100%;text-align:left;" id="btn-privacy">
              <div class="setting-left">
                <span class="setting-ico">${UI.icon('shield')}</span>
                <div>
                  <div style="font-size:13.5px;font-weight:800;">Kebijakan privasi</div>
                  <div style="font-size:11px;color:#475569;">Data prototipe tersimpan lokal</div>
                </div>
              </div>
              <span style="font-size:18px;font-weight:700;">›</span>
            </button>

            <button type="button" class="setting-row" style="width:100%;text-align:left;" id="btn-reset-demo">
              <div class="setting-left">
                <span class="setting-ico" style="color:#DC2626;">${UI.icon('refresh')}</span>
                <div>
                  <div style="font-size:13.5px;font-weight:800;color:#DC2626;">Reset Data Demo</div>
                  <div style="font-size:11px;color:#475569;">Kembalikan localStorage ke awal</div>
                </div>
              </div>
              <span style="font-size:18px;font-weight:700;color:#DC2626;">›</span>
            </button>
          </div>

          <button type="button" class="btn-danger" id="btn-logout">Keluar dari Akun</button>
        </div>
      </section>
    `;

    document.getElementById('pf-edit').addEventListener('click', () => navigate('profile-edit'));
    document.getElementById('pf-premium').addEventListener('click', () => navigate('premium'));

    root.querySelectorAll('[data-badge-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const badge = DATA.NFT_BADGES.find((b) => b.id === btn.getAttribute('data-badge-id'));
        if (!badge) return;
        openBadgeInfoSheet(badge, verifiedCount);
      });
    });

    document.getElementById('tg-gps').addEventListener('click', () => {
      state.settings.gpsEnabled = !state.settings.gpsEnabled;
      saveState();
      renderProfile(root);
    });
    document.getElementById('tg-vib').addEventListener('click', () => {
      state.settings.vibrateEnabled = !state.settings.vibrateEnabled;
      saveState();
      if (state.settings.vibrateEnabled) {
        UI.triggerVibrateFeedback([90], true, 'Getar diaktifkan');
      }
      renderProfile(root);
    });
    document.getElementById('tg-sim').addEventListener('click', () => {
      state.settings.simulationMode = !state.settings.simulationMode;
      saveState();
      UI.showToast(state.settings.simulationMode ? 'Mode Simulasi diaktifkan.' : 'Mode Simulasi dimatikan.');
      renderProfile(root);
    });
    document.getElementById('tg-off').addEventListener('click', () => {
      state.settings.simulatedOffline = !state.settings.simulatedOffline;
      saveState();
      if (!isOffline()) flushOfflineQueue(false);
      renderProfile(root);
    });

    document.getElementById('btn-privacy').addEventListener('click', () => {
      UI.openModal(
        `
        <h3 style="margin:0 0 8px;font-size:17px;font-weight:800;">Kebijakan Privasi (Prototipe)</h3>
        <p style="font-size:13px;line-height:1.55;color:#334155;margin:0 0 14px;">
          JalurKita versi ini adalah prototipe statis tanpa server. Foto, lokasi, status laporan, dan langganan hanya disimpan di <strong>localStorage</strong> perangkat Anda dan tidak dikirim ke pihak ketiga.
        </p>
        <button type="button" class="btn-primary" id="priv-ok">Mengerti</button>
      `,
        { center: true }
      );
      document.getElementById('priv-ok').addEventListener('click', UI.closeModal);
    });

    document.getElementById('btn-reset-demo').addEventListener('click', confirmResetData);

    document.getElementById('btn-logout').addEventListener('click', () => {
      UI.openModal(
        `
        <h3 style="margin:0 0 6px;font-size:18px;font-weight:800;color:#0F172A;">Keluar dari akun?</h3>
        <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#334155;">
          Draf dan antrean laporan yang belum terkirim akan tetap tersimpan di perangkat ini.
        </p>
        <button type="button" class="btn-danger" id="lo-confirm" style="margin-bottom:9px;">Keluar</button>
        <button type="button" class="btn-outline" id="lo-cancel">Batal</button>
      `,
        { center: true }
      );
      document.getElementById('lo-cancel').addEventListener('click', UI.closeModal);
      document.getElementById('lo-confirm').addEventListener('click', () => {
        state.isAuthenticated = false;
        saveState();
        UI.closeModal();
        navigate('start');
      });
    });
  }

  function openBadgeInfoSheet(badge, verifiedCount) {
    const owned = verifiedCount >= badge.minVerified;
    const remain = Math.max(0, badge.minVerified - verifiedCount);
    UI.openModal(`
      <div style="text-align:center;padding-top:6px;">
        <div class="nft-circle ${owned ? '' : 'locked'}" style="width:74px;height:74px;font-size:28px;margin:0 auto 10px;">${badge.level}</div>
        <h3 style="margin:0;font-size:20px;font-weight:800;color:#0F172A;">${esc(badge.name)}</h3>
        <p style="margin:4px 0 8px;font-size:12.5px;color:#1E293B;">${esc(badge.requirement)}</p>
        <span class="status-badge ${owned ? 'success' : 'warning'}">
          ${owned ? `Dimiliki sejak ${esc(badge.ownedSince || 'Des 2026')}` : `Butuh ${remain} laporan terverifikasi lagi`}
        </span>
      </div>

      <div class="kv-card">
        <div class="kv-row"><span>Level</span><strong>${badge.level} dari 3</strong></div>
        <div class="kv-row"><span>Jenis</span><strong>${esc(badge.type)}</strong></div>
        <div class="kv-row"><span>Jaringan</span><strong>${esc(badge.network)}</strong></div>
        <div class="kv-row"><span>ID badge</span><strong>${esc(badge.tokenId)}</strong></div>
        <div class="kv-row"><span>Catatan</span><strong>Informasi saja</strong></div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;">
        <button type="button" class="btn-outline" id="bd-share">Bagikan</button>
        <button type="button" class="btn-primary" id="bd-close">Tutup</button>
      </div>
    `);

    document.getElementById('bd-close').addEventListener('click', UI.closeModal);
    document.getElementById('bd-share').addEventListener('click', () => {
      if (navigator.share) {
        navigator.share({ title: 'Badge JalurKita', text: `Badge ${badge.name} di JalurKita (${badge.tokenId})` }).catch(() => {});
      } else {
        UI.showToast(`Info badge "${badge.name}" disalin (simulasi).`);
      }
    });
  }

  // ---- Edit Profil ----
  function renderProfileEdit(root) {
    const avatarHtml = state.user.avatarDataUrl
      ? `<img src="${state.user.avatarDataUrl}" alt="Foto Profil" style="width:100%;height:100%;object-fit:cover;" />`
      : `<span style="font-size:36px;color:#2563EB;">${esc((state.user.name || 'M').charAt(0).toUpperCase())}</span>`;

    root.innerHTML = `
      <section class="screen">
        <header class="sub-header">
          <button type="button" class="back-btn" id="pe-back" aria-label="Kembali">${UI.icon('back')}</button>
          <div class="sub-header-titles">
            <h1 class="sub-header-title">Edit Profil</h1>
          </div>
        </header>

        <div class="page-body">
          <div style="text-align:center;">
            <div style="width:88px;height:88px;border-radius:999px;background:#fff;border:3px solid #2563EB;margin:0 auto 8px;overflow:hidden;display:flex;align-items:center;justify-content:center;" id="pe-avatar-preview">
              ${avatarHtml}
            </div>
            <button type="button" style="font-size:13px;font-weight:800;color:#1D4ED8;text-decoration:underline;" id="pe-change-photo">Ganti foto profil</button>
            <input type="file" id="pe-file" accept="image/*" class="hidden" />
          </div>

          <div class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
            <div>
              <label class="field-label" for="pe-name">Nama lengkap</label>
              <input class="auth-input" id="pe-name" value="${esc(state.user.name)}" />
            </div>
            <div>
              <label class="field-label" for="pe-username">Username</label>
              <input class="auth-input" id="pe-username" value="${esc(state.user.username)}" />
            </div>
            <div>
              <label class="field-label" for="pe-email">Email</label>
              <input class="auth-input" id="pe-email" value="${esc(state.user.email)}" disabled style="background:#F1F5F9;color:#64748B;" />
              <div style="font-size:11px;color:#475569;margin-top:4px;">Email terverifikasi tidak bisa diubah di sini.</div>
            </div>
          </div>

          <div class="glass-card">
            <div class="kv-row">
              <span>Alamat dompet NFT (info)</span>
              <strong style="font-size:12px;">${esc(state.user.walletAddress)}</strong>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button type="button" class="btn-outline" id="pe-cancel">Batal</button>
            <button type="button" class="btn-primary" id="pe-save">Simpan Perubahan</button>
          </div>
        </div>
      </section>
    `;

    let nextAvatar = state.user.avatarDataUrl;
    document.getElementById('pe-back').addEventListener('click', () => navigate('profile'));
    document.getElementById('pe-cancel').addEventListener('click', () => navigate('profile'));
    document.getElementById('pe-change-photo').addEventListener('click', () => {
      document.getElementById('pe-file').click();
    });
    document.getElementById('pe-file').addEventListener('change', async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      try {
        nextAvatar = await HW.compressImageFile(file);
        document.getElementById('pe-avatar-preview').innerHTML = `<img src="${nextAvatar}" alt="Preview" style="width:100%;height:100%;object-fit:cover;" />`;
      } catch (_) {
        UI.showToast('Gagal memproses foto profil.');
      }
    });
    document.getElementById('pe-save').addEventListener('click', () => {
      const name = document.getElementById('pe-name').value.trim();
      const uname = document.getElementById('pe-username').value.trim();
      if (!name) {
        UI.showToast('Nama lengkap tidak boleh kosong.');
        return;
      }
      state.user.name = name;
      state.user.username = uname || state.user.username;
      state.user.avatarDataUrl = nextAvatar;
      saveState();
      UI.showToast('Profil berhasil disimpan.');
      navigate('profile');
    });
  }

  // =========================================================================
  // 11. LAYAR PREMIUM & PEMBAYARAN (SIMULASI)
  // =========================================================================
  function renderPremium(root) {
    const plan = DATA.PREMIUM_PLANS[selectedPremiumPlan];

    root.innerHTML = `
      <section class="screen">
        <header class="sub-header">
          <button type="button" class="back-btn" id="pr-back" aria-label="Kembali">${UI.icon('back')}</button>
          <div class="sub-header-titles">
            <h1 class="sub-header-title">JalurKita Premium</h1>
            <div class="sub-header-sub">Simulasi langganan tanpa pembayaran asli</div>
          </div>
        </header>

        <div class="page-body">
          <div class="profile-banner-premium" style="padding:18px 16px;">
            <div style="flex:1;">
              <h2 style="margin:0 0 6px;font-size:20px;font-weight:800;color:#fff;">Jalan lebih lancar dengan Premium</h2>
              <p style="margin:0 0 10px;font-size:12.5px;line-height:1.45;color:#fff;">Tanpa iklan, cek penutupan hingga 30 hari ke depan, dan detail tanjakan/turunan.</p>
              <span class="status-badge" style="background:#FACC15;color:#0F172A;">
                ${state.premium.active ? 'Aktif (Simulasi)' : 'Coba gratis 7 hari (Simulasi)'}
              </span>
            </div>
            <div class="crown-circle" style="width:52px;height:52px;">${UI.icon('crown')}</div>
          </div>

          <div class="section-label">Bandingkan fitur</div>
          <div class="glass-card" style="padding:10px;">
            <table class="compare-table">
              <thead>
                <tr><th>Fitur</th><th>Gratis</th><th class="prem-col">Premium</th></tr>
              </thead>
              <tbody>
                <tr><td>Info penutupan &amp; lapor jalan</td><td>✅</td><td class="prem-col">✅</td></tr>
                <tr><td>Bebas iklan</td><td>❌</td><td class="prem-col">✅</td></tr>
                <tr><td>Cek penutupan ke depan</td><td>7 hari</td><td class="prem-col">30 hari</td></tr>
                <tr><td>Rute alternatif cerdas</td><td>5x/hari</td><td class="prem-col">∞</td></tr>
                <tr><td>Detail tanjakan &amp; turunan</td><td>❌</td><td class="prem-col">✅</td></tr>
              </tbody>
            </table>
          </div>

          <div class="section-label">Pilih paket</div>
          <div class="plan-grid">
            ${Object.values(DATA.PREMIUM_PLANS)
              .map(
                (p) => `
              <button type="button" class="plan-card ${selectedPremiumPlan === p.id ? 'active' : ''}" data-plan="${p.id}">
                ${p.badge ? `<span class="plan-save-tag">${esc(p.badge)}</span>` : ''}
                <div style="font-size:13px;font-weight:800;color:#0F172A;">${esc(p.name)}</div>
                <div style="font-size:19px;font-weight:800;color:#1D4ED8;margin:4px 0;">${esc(p.priceLabel)}</div>
                <div style="font-size:11px;color:#475569;">${esc(p.periodText)}<br/>${esc(p.subText)}</div>
              </button>
            `
              )
              .join('')}
          </div>

          <button type="button" class="btn-primary" id="pr-continue">
            ${state.premium.active ? 'Kelola / Batalkan Simulasi' : `Langganan ${plan.name} — ${plan.priceLabel}`}
          </button>
          <p style="margin:0;text-align:center;font-size:11px;color:#475569;">
            Prototipe UI simulasi. Tidak ada penagihan uang asli.
          </p>
        </div>
      </section>
    `;

    document.getElementById('pr-back').addEventListener('click', () => navigate('profile'));

    root.querySelectorAll('[data-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedPremiumPlan = btn.getAttribute('data-plan');
        renderPremium(root);
      });
    });

    document.getElementById('pr-continue').addEventListener('click', () => {
      if (state.premium.active) {
        state.premium.active = false;
        state.premium.planId = null;
        saveState();
        UI.showToast('Simulasi langganan Premium dinonaktifkan.');
        renderPremium(root);
      } else {
        navigate('premium-checkout');
      }
    });
  }

  function renderPremiumCheckout(root) {
    const plan = DATA.PREMIUM_PLANS[selectedPremiumPlan];
    const methods = [
      { id: 'qris', label: 'QRIS', sub: 'Semua e-wallet & m-banking', color: '#0F172A' },
      { id: 'gopay', label: 'GoPay', sub: 'Simulasi saldo GoPay', color: '#0284C7' },
      { id: 'ovo', label: 'OVO', sub: 'Simulasi saldo OVO', color: '#6D28D9' },
      { id: 'dana', label: 'DANA', sub: 'Simulasi saldo DANA', color: '#2563EB' },
      { id: 'va', label: 'VA', sub: 'Virtual Account (Simulasi)', color: '#D97706' }
    ];

    root.innerHTML = `
      <section class="screen">
        <header class="sub-header">
          <button type="button" class="back-btn" id="pc-back" aria-label="Kembali">${UI.icon('back')}</button>
          <div class="sub-header-titles">
            <h1 class="sub-header-title">Ringkasan (Simulasi)</h1>
          </div>
        </header>

        <div class="page-body">
          <div class="glass-card">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
              <div class="crown-circle">${UI.icon('crown')}</div>
              <div>
                <div style="font-size:15px;font-weight:800;">JalurKita Premium — ${esc(plan.name)}</div>
                <div style="font-size:12px;color:#334155;">Durasi ${esc(plan.durationLabel)} • Mode Simulasi</div>
              </div>
            </div>
            <div class="kv-row"><span>Harga paket</span><strong>${esc(plan.priceLabel)}</strong></div>
            <div class="kv-row"><span>Coba gratis 7 hari</span><strong style="color:#059669;">Rp0 (Simulasi)</strong></div>
            <div class="kv-row"><span>Biaya layanan</span><strong>Rp0</strong></div>
          </div>

          <div class="section-label">Metode pembayaran (Simulasi)</div>
          <div>
            ${methods
              .map(
                (m) => `
              <button type="button" class="pay-method-item ${selectedPaymentMethod === m.id ? 'active' : ''}" data-pay="${m.id}">
                <span class="pay-logo" style="background:${m.color};">${esc(m.label)}</span>
                <div style="flex:1;">
                  <div style="font-size:13.5px;font-weight:800;">${esc(m.label)}</div>
                  <div style="font-size:11.5px;color:#475569;">${esc(m.sub)}</div>
                </div>
                <span style="width:18px;height:18px;border-radius:999px;border:2px solid ${selectedPaymentMethod === m.id ? '#2563EB' : '#94A3B8'};background:${selectedPaymentMethod === m.id ? '#2563EB' : '#fff'};box-shadow:inset 0 0 0 3px #fff;"></span>
              </button>
            `
              )
              .join('')}
          </div>

          <div class="glass-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <div>
                <div style="font-size:12px;font-weight:700;">Total dibayar hari ini</div>
                <div style="font-size:11px;color:#475569;">Tidak ada transaksi asli yang diproses</div>
              </div>
              <strong style="font-size:20px;">Rp0</strong>
            </div>
            <button type="button" class="btn-primary" id="pc-activate">Aktifkan Coba Gratis (Simulasi)</button>
          </div>
        </div>
      </section>
    `;

    document.getElementById('pc-back').addEventListener('click', () => navigate('premium'));
    root.querySelectorAll('[data-pay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedPaymentMethod = btn.getAttribute('data-pay');
        renderPremiumCheckout(root);
      });
    });

    document.getElementById('pc-activate').addEventListener('click', () => {
      state.premium = {
        active: true,
        planId: selectedPremiumPlan,
        paymentMethod: selectedPaymentMethod,
        activatedAt: new Date().toISOString()
      };
      saveState();
      UI.showBanner({
        type: 'success',
        icon: '👑',
        title: 'Premium Aktif (Simulasi)!',
        body: 'Detail permukaan & tanjakan kini tampil pada hasil rute Anda.'
      });
      navigate('profile');
    });
  }

  function confirmResetData() {
    UI.openModal(
      `
      <h3 style="margin:0 0 6px;font-size:18px;font-weight:800;">Reset Data Demo?</h3>
      <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#334155;">
        Semua laporan baru, perubahan profil, status verifikasi demo, dan simulasi premium di <code>localStorage</code> akan dikembalikan ke awal.
      </p>
      <button type="button" class="btn-danger" id="rs-yes" style="margin-bottom:9px;">Reset Sekarang</button>
      <button type="button" class="btn-outline" id="rs-no">Batal</button>
    `,
      { center: true }
    );
    document.getElementById('rs-no').addEventListener('click', UI.closeModal);
    document.getElementById('rs-yes').addEventListener('click', () => {
      state = STORE.reset();
      draftReport = createFreshDraft();
      UI.closeModal();
      UI.showToast('Data demo berhasil direset.');
      navigate(state.isAuthenticated ? 'home' : 'start', { force: true });
    });
  }

  // ---- Init Events Global ----
  function initApp() {
    UI.hydrateNavIcons();
    updateClock();
    setInterval(updateClock, 30000);

    // Bottom nav listeners
    document.querySelectorAll('#bottom-nav .nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-nav');
        if (target === 'report') {
          draftReport = createFreshDraft();
        }
        navigate(target);
      });
    });

    // Desktop quick controls
    const deskAlert = document.getElementById('desk-trigger-alert');
    const deskOff = document.getElementById('desk-toggle-offline');
    const deskSim = document.getElementById('desk-toggle-sim');
    const deskReset = document.getElementById('desk-reset-data');

    if (deskAlert) deskAlert.addEventListener('click', triggerDemoAlertBanner);
    if (deskOff) {
      deskOff.addEventListener('click', () => {
        state.settings.simulatedOffline = !state.settings.simulatedOffline;
        saveState();
        if (!isOffline()) flushOfflineQueue(false);
        render();
      });
    }
    if (deskSim) {
      deskSim.addEventListener('click', () => {
        state.settings.simulationMode = !state.settings.simulationMode;
        saveState();
        UI.showToast(state.settings.simulationMode ? 'Mode Simulasi aktif.' : 'Mode Simulasi nonaktif.');
        render();
      });
    }
    if (deskReset) deskReset.addEventListener('click', confirmResetData);

    // Browser online/offline listeners
    window.addEventListener('online', () => {
      updateNetworkUI();
      if (!state.settings.simulatedOffline) {
        flushOfflineQueue(false);
      }
      if (currentScreen === 'home' || currentScreen === 'report') render();
    });

    window.addEventListener('offline', () => {
      updateNetworkUI();
      UI.showBanner({
        type: 'warning',
        icon: '📡',
        title: 'Koneksi Terputus (Offline)',
        body: 'Data terakhir tetap tersedia. Laporan baru akan masuk antrean.'
      });
      if (currentScreen === 'home' || currentScreen === 'report') render();
    });

    // Bersihkan kamera/GPS saat tab disembunyikan atau ditutup
    window.addEventListener('pagehide', () => {
      HW.cleanupAll();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && HW.isCameraActive()) {
        closeCameraOverlay();
      }
    });

    // Daftarkan Service Worker PWA
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./service-worker.js')
          .then(() => {
            console.log('Service Worker JalurKita terdaftar.');
          })
          .catch((err) => {
            console.warn('Gagal mendaftarkan Service Worker:', err);
          });
      });
    }

    render();
  }

  document.addEventListener('DOMContentLoaded', initApp);
})();
