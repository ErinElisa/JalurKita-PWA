/* ==========================================================================
   JalurKita — LocalStorage, Antrean Offline & Reset Data
   ========================================================================== */

window.JALURKITA_STORAGE = (function () {
  const STORAGE_KEY = 'jalurkita_pwa_state_v1';

  function getDefaultState() {
    const data = window.JALURKITA_DATA;
    return {
      isAuthenticated: false,
      user: {
        name: 'Melvin Sandra',
        username: '@melvinsandra',
        email: 'melvin@jalurkita.id',
        avatarDataUrl: null,
        walletAddress: '0x7a3f...c91e · Testnet',
        verified: true
      },
      premium: {
        active: false,
        planId: null,
        paymentMethod: null,
        activatedAt: null,
        trialEndText: null
      },
      settings: {
        gpsEnabled: true,
        vibrateEnabled: true,
        simulationMode: false,
        simulatedOffline: false
      },
      recentSearches: [
        data.MALANG_PLACES[1], // Kampus Unmer Malang
        data.MALANG_PLACES[2], // Stasiun Malang Kota Baru
        data.MALANG_PLACES[5], // Gacoan Tlogomas
        data.MALANG_PLACES[4]  // Gereja Ijen
      ],
      reports: JSON.parse(JSON.stringify(data.INITIAL_REPORTS)),
      offlineQueueIds: [],
      lastSyncedAt: new Date().toISOString(),
      lastRouteSelection: {
        originName: 'Lokasi saya',
        originCoords: { lat: -7.9526, lng: 112.6140 },
        destName: 'Alun-alun Malang',
        destCoords: { lat: -7.9826, lng: 112.6308 },
        vehicle: 'motor'
      }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = getDefaultState();
        save(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const defaults = getDefaultState();
      return {
        ...defaults,
        ...parsed,
        user: { ...defaults.user, ...(parsed.user || {}) },
        premium: { ...defaults.premium, ...(parsed.premium || {}) },
        settings: { ...defaults.settings, ...(parsed.settings || {}) },
        lastRouteSelection: {
          ...defaults.lastRouteSelection,
          ...(parsed.lastRouteSelection || {})
        },
        reports: Array.isArray(parsed.reports) ? parsed.reports : defaults.reports,
        recentSearches: Array.isArray(parsed.recentSearches)
          ? parsed.recentSearches
          : defaults.recentSearches,
        offlineQueueIds: Array.isArray(parsed.offlineQueueIds)
          ? parsed.offlineQueueIds
          : []
      };
    } catch (err) {
      console.warn('Gagal membaca localStorage, memakai data awal:', err);
      return getDefaultState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return { ok: true };
    } catch (err) {
      console.error('Gagal menyimpan localStorage (mungkin kuota penuh):', err);
      // Coba pangkas data URL media besar jika penuh
      try {
        const lite = JSON.parse(JSON.stringify(state));
        lite.reports.forEach((r) => {
          if (Array.isArray(r.media)) {
            r.media = r.media.map((m) =>
              m.dataUrl && m.dataUrl.length > 60000
                ? { ...m, dataUrl: null, note: 'Media dipadatkan untuk hemat memori' }
                : m
            );
          }
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(lite));
        return { ok: true, trimmed: true };
      } catch (err2) {
        return { ok: false, error: err2 };
      }
    }
  }

  function reset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn('Gagal menghapus localStorage:', err);
    }
    const fresh = getDefaultState();
    save(fresh);
    return fresh;
  }

  function isEffectivelyOffline(state) {
    return !navigator.onLine || Boolean(state && state.settings && state.settings.simulatedOffline);
  }

  return {
    STORAGE_KEY,
    getDefaultState,
    load,
    save,
    reset,
    isEffectivelyOffline
  };
})();
