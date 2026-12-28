/* ==========================================================================
   JalurKita — Service Worker PWA (Ringan & Ramah Sinyal Lemah)
   - App Shell: Cache-first agar langsung terbuka saat offline.
   - Tile Peta OSM: TIDAK pernah diunduh massal. Hanya cache tile yang benar-benar
     dilihat pengguna dengan batas kecil (MAX_MAP_TILES = 30).
   ========================================================================== */

const SHELL_CACHE = 'jalurkita-shell-v1';
const TILE_CACHE = 'jalurkita-osm-viewed-v1';
const MAX_MAP_TILES = 30;

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/leaflet.js',
  './js/data.js',
  './js/storage.js',
  './js/hardware.js',
  './js/map.js',
  './js/ui.js',
  './js/app.js',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-192.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/illustrations/start-hero.svg',
  './assets/illustrations/login-hero.svg'
];

// Tile fallback SVG ringan saat offline dan tile belum pernah dilihat
const OFFLINE_TILE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <rect width="256" height="256" fill="#E8F0FE"/>
  <path d="M0 128 H256 M128 0 V256" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="6 6"/>
  <text x="128" y="124" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#64748B" font-weight="700">Peta Offline</text>
  <text x="128" y="142" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#94A3B8">Data titik tetap aktif</text>
</svg>`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(APP_SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE && key !== TILE_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxEntries) {
    await Promise.all(
      keys.slice(0, keys.length - maxEntries).map((req) => cache.delete(req))
    );
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Tile OpenStreetMap: network-first, tanpa prefetch/unduh massal
  if (url.hostname.endsWith('tile.openstreetmap.org')) {
    event.respondWith(
      fetch(req)
        .then(async (res) => {
          if (res && res.ok) {
            const cache = await caches.open(TILE_CACHE);
            cache.put(req, res.clone());
            trimCache(TILE_CACHE, MAX_MAP_TILES);
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          return new Response(OFFLINE_TILE_SVG, {
            headers: { 'Content-Type': 'image/svg+xml' }
          });
        })
    );
    return;
  }

  // Navigasi halaman: fallback ke index.html dari cache saat offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // App shell lokal: cache-first
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
  }
});
