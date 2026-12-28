/* ==========================================================================
   JalurKita — Modul Hardware (Kamera, GPS, Getar) & Mode Simulasi
   Meminta izin hanya saat fitur dipakai, dan mematikan kamera/GPS saat keluar.
   ========================================================================== */

window.JALURKITA_HW = (function () {
  let activeStream = null;
  let activeRecorder = null;
  let recordedChunks = [];
  let activeWatchId = null;

  function vibrate(pattern, enabled) {
    if (!enabled) return false;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        return navigator.vibrate(pattern);
      }
    } catch (_) {
      // Abaikan jika browser memblokir vibrasi
    }
    return false;
  }

  function supportsCamera() {
    return Boolean(
      typeof navigator !== 'undefined' &&
        navigator.mediaDevices &&
        typeof navigator.mediaDevices.getUserMedia === 'function'
    );
  }

  function supportsGPS() {
    return Boolean(typeof navigator !== 'undefined' && 'geolocation' in navigator);
  }

  function resolveNearestMalangStreet(lat, lng) {
    const streets = window.JALURKITA_DATA.MALANG_STREETS;
    let nearest = streets[0];
    let bestDist = Infinity;
    for (let i = 0; i < streets.length; i++) {
      const s = streets[i];
      const d = haversineKm(lat, lng, s.lat, s.lng);
      if (d < bestDist) {
        bestDist = d;
        nearest = s;
      }
    }
    return {
      name: nearest.name + ', Malang',
      shortName: nearest.name,
      area: nearest.area,
      distanceKm: bestDist
    };
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // Ambil lokasi GPS sekali dengan fallback Mode Simulasi
  function getCurrentLocation(opts) {
    const options = opts || {};
    const forceSim = Boolean(options.forceSimulation);
    const fallback = options.fallback || { lat: -7.9567, lng: 112.6177 }; // Jl. Veteran, Malang

    return new Promise((resolve) => {
      if (forceSim || !options.gpsEnabled || !supportsGPS()) {
        const resolved = resolveNearestMalangStreet(fallback.lat, fallback.lng);
        resolve({
          lat: fallback.lat,
          lng: fallback.lng,
          accuracy: 6,
          simulated: true,
          reason: forceSim
            ? 'Mode Simulasi aktif'
            : !options.gpsEnabled
              ? 'Izin lokasi dimatikan di Pengaturan'
              : 'Perangkat tidak mendukung GPS',
          street: resolved
        });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const acc = Math.round(pos.coords.accuracy || 10);
          // Jika posisi asli sangat jauh dari Kota Malang (> 40 km), beri tahu tapi tetap pakai koordinat asli
          const distFromMalang = haversineKm(
            lat,
            lng,
            window.JALURKITA_DATA.MALANG_CENTER.lat,
            window.JALURKITA_DATA.MALANG_CENTER.lng
          );
          const resolved =
            distFromMalang <= 40
              ? resolveNearestMalangStreet(lat, lng)
              : {
                  name: `Koordinat (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
                  shortName: 'Lokasi GPS Anda',
                  area: 'Di luar area dummy Kota Malang',
                  distanceKm: distFromMalang
                };
          resolve({
            lat,
            lng,
            accuracy: acc,
            simulated: false,
            outsideMalang: distFromMalang > 40,
            street: resolved
          });
        },
        (err) => {
          const resolved = resolveNearestMalangStreet(fallback.lat, fallback.lng);
          let reason = 'Izin GPS ditolak atau sinyal lemah';
          if (err && err.code === 1) reason = 'Izin lokasi ditolak pengguna';
          if (err && err.code === 2) reason = 'Sinyal GPS tidak tersedia';
          if (err && err.code === 3) reason = 'Waktu tunggu GPS habis';
          resolve({
            lat: fallback.lat,
            lng: fallback.lng,
            accuracy: 6,
            simulated: true,
            reason,
            street: resolved
          });
        },
        {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 15000
        }
      );
    });
  }

  // Mulai pelacakan lokasi GPS saat navigasi
  function startLocationWatch(onUpdate, onFallback) {
    stopLocationWatch();
    if (!supportsGPS()) {
      if (onFallback) onFallback('Perangkat tidak mendukung GPS');
      return null;
    }
    try {
      activeWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          onUpdate({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy || 10),
            speed: pos.coords.speed
          });
        },
        (err) => {
          let reason = 'GPS tidak dapat diakses';
          if (err && err.code === 1) reason = 'Izin lokasi ditolak';
          if (onFallback) onFallback(reason);
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      );
      return activeWatchId;
    } catch (_) {
      if (onFallback) onFallback('Gagal mengaktifkan pelacakan GPS');
      return null;
    }
  }

  // Matikan pelacakan GPS saat keluar dari layar
  function stopLocationWatch() {
    if (activeWatchId !== null && supportsGPS()) {
      try {
        navigator.geolocation.clearWatch(activeWatchId);
      } catch (_) {}
      activeWatchId = null;
    }
  }

  // Mulai live stream kamera (belakang / environment)
  async function startCamera(videoEl, facingMode) {
    stopCamera();
    if (!supportsCamera()) {
      throw new Error('Perangkat atau browser ini tidak mendukung akses kamera.');
    }
    const mode = facingMode || 'environment';
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: mode },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: true
    }).catch(async () => {
      // Coba ulang tanpa audio jika izin mic ditolak atau tidak ada mic
      return navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode } },
        audio: false
      });
    });

    activeStream = stream;
    if (videoEl) {
      videoEl.srcObject = stream;
      await videoEl.play().catch(() => {});
    }
    return stream;
  }

  // Ambil snapshot foto JPEG terkompresi dari elemen <video>
  function capturePhotoFromVideo(videoEl) {
    const w = videoEl.videoWidth || 640;
    const h = videoEl.videoHeight || 480;
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.68);
  }

  // Rekam video singkat (maks 8 detik) dengan MediaRecorder
  function startVideoRecording(onStopCallback) {
    if (!activeStream || typeof MediaRecorder === 'undefined') {
      throw new Error('Perekaman video tidak didukung di browser ini.');
    }
    recordedChunks = [];
    const mimeCandidates = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    let mimeType = '';
    for (let i = 0; i < mimeCandidates.length; i++) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(mimeCandidates[i])) {
        mimeType = mimeCandidates[i];
        break;
      }
    }
    activeRecorder = mimeType
      ? new MediaRecorder(activeStream, { mimeType })
      : new MediaRecorder(activeStream);

    activeRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };
    activeRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: mimeType || 'video/webm' });
      if (onStopCallback) onStopCallback(blob);
      activeRecorder = null;
    };
    activeRecorder.start();
    return activeRecorder;
  }

  function stopVideoRecording() {
    if (activeRecorder && activeRecorder.state !== 'inactive') {
      try {
        activeRecorder.stop();
      } catch (_) {}
    }
  }

  // WAJIB: matikan semua track kamera & mikrofon saat keluar dari layar
  function stopCamera() {
    stopVideoRecording();
    if (activeStream) {
      try {
        activeStream.getTracks().forEach((track) => track.stop());
      } catch (_) {}
      activeStream = null;
    }
  }

  // Kompres file gambar yang dipilih dari galeri agar aman di localStorage
  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Format gambar tidak valid'));
        img.onload = () => {
          const maxDim = 800;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.62));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Buat thumbnail foto dummy untuk Mode Simulasi
  function createSimulatedSamplePhoto(label, accentColor) {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 360);
    grad.addColorStop(0, '#93C5FD');
    grad.addColorStop(0.45, '#DBEAFE');
    grad.addColorStop(0.46, '#475569');
    grad.addColorStop(1, '#334155');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 480, 360);

    // Marka jalan
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(232, 185, 16, 48);
    ctx.fillRect(232, 265, 16, 60);

    // Penanda bahaya tengah
    ctx.fillStyle = accentColor || '#F59E0B';
    ctx.beginPath();
    ctx.ellipse(240, 250, 74, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(240, 250, 52, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Label simulasi
    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    ctx.fillRect(16, 16, 210, 34);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('SIMULASI · ' + (label || 'Foto Jalan'), 28, 38);

    return canvas.toDataURL('image/jpeg', 0.72);
  }

  function isCameraActive() {
    return Boolean(activeStream);
  }

  function cleanupAll() {
    stopCamera();
    stopLocationWatch();
  }

  return {
    vibrate,
    supportsCamera,
    supportsGPS,
    haversineKm,
    resolveNearestMalangStreet,
    getCurrentLocation,
    startLocationWatch,
    stopLocationWatch,
    startCamera,
    capturePhotoFromVideo,
    startVideoRecording,
    stopVideoRecording,
    stopCamera,
    compressImageFile,
    createSimulatedSamplePhoto,
    isCameraActive,
    cleanupAll
  };
})();
