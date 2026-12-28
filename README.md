# JalurKita — Prototipe PWA Customer (Kota Malang)

Prototipe **PWA statis** sisi Customer untuk aplikasi **JalurKita** menggunakan **HTML, CSS, dan JavaScript murni** (tanpa backend dan tanpa build step). Siap langsung di-deploy ke **Vercel paket gratis**.

## Fitur Utama
- **Peta Kondisi Jalan Interaktif**: Leaflet `1.9.4` (lokal, siap offline) + tile **OpenStreetMap** tanpa API key dengan atribusi lengkap, berpusat di **Kota Malang**.
- **Filter Kategori & Detail Ruas**: `Semua`, `Penutupan`, `Kondisi` (jalan rusak, banjir, medan curam), dan `Portal`.
- **Lapor Kondisi Jalan**:
  - Maksimal **3 file** foto/video (Kamera live `getUserMedia`, Galeri/File, atau Foto Simulasi).
  - Tepat **1 kategori** wajib.
  - Lokasi otomatis dari GPS dengan **Mode Simulasi** fallback dan modal **pin peta geser**.
  - Keterangan maksimal **200 karakter** dengan penghitung real-time.
  - Status `Menunggu Verifikasi`, `Terverifikasi`, atau `Ditolak` (target ≤ 24 jam) + **tombol demo admin** untuk memverifikasi/menolak langsung.
- **Cari Rute & Navigasi Simulasi**: Pilihan `Motor`, `Mobil`, `Truk/Bus`, 3 opsi rute di Kota Malang, peringatan rute terkendala, simulasi perjalanan otomatis di polyline, banner peringatan real-time, dan getar (`navigator.vibrate`).
- **Notifikasi Real-time (Banner)**: Disimulasikan sebagai banner geser di dalam aplikasi (tidak ada layar Notifikasi tersendiri).
- **Profil & Badge NFT (Info Saja)**: Info akun, edit profil, statistik laporan, bottom sheet info Badge NFT (tidak ada layar Koin & Badge tersendiri), dan pengaturan GPS/Getar/Mode Simulasi/Offline/Reset Data Demo.
- **Langganan Premium (Simulasi)**: Perbandingan Gratis vs Premium, paket Bulanan/Tahunan, dan checkout metode pembayaran simulasi tanpa uang asli.
- **PWA & Offline**: `manifest.json`, ikon 192/512 px (biasa + maskable), service worker ringan tanpa unduh massal tile peta, serta **antrean laporan offline** yang otomatis terkirim saat kembali online.

## Menjalankan Lokal
```bash
# Menggunakan Python
python -m http.server 8080

# Atau menggunakan npx serve
npx serve .
```
Lalu buka `http://localhost:8080` di browser. (Service worker, kamera, dan GPS membutuhkan `localhost` atau `https://`).

## Deploy ke Vercel Gratis
1. Unggah folder `jalurkita-pwa` ke repositori GitHub (atau gunakan Vercel CLI: `npx vercel --prod`).
2. Di Vercel Dashboard → **Add New Project** → pilih repo tersebut.
3. Framework Preset: **Other** (kosongkan Build Command, Output Directory `.`).
4. Klik **Deploy**.
