/* ==========================================================================
   JalurKita — Data Dummy Kota Malang
   Semua koordinat berada di area Kota Malang (Jawa Timur, Indonesia).
   ========================================================================== */

window.JALURKITA_DATA = (function () {
  const MALANG_CENTER = { lat: -7.9718, lng: 112.6305 };

  // Kategori laporan (tepat 1 kategori per laporan)
  const CATEGORIES = [
    {
      id: 'penutupan',
      label: 'Penutupan',
      filterGroup: 'penutupan',
      color: '#EF4444',
      bg: '#FEE2E2',
      text: '#B91C1C',
      icon: 'closure',
      shortDesc: 'Jalan ditutup penuh / sebagian'
    },
    {
      id: 'jalan-rusak',
      label: 'Jalan rusak',
      filterGroup: 'kondisi',
      color: '#F59E0B',
      bg: '#FEF3C7',
      text: '#B45309',
      icon: 'damage',
      shortDesc: 'Lubang, retak, bergelombang'
    },
    {
      id: 'banjir',
      label: 'Banjir',
      filterGroup: 'kondisi',
      color: '#0284C7',
      bg: '#E0F2FE',
      text: '#0369A1',
      icon: 'flood',
      shortDesc: 'Genangan air & licin'
    },
    {
      id: 'portal',
      label: 'Portal',
      filterGroup: 'portal',
      color: '#DC2626',
      bg: '#FFE4E6',
      text: '#BE123C',
      icon: 'portal',
      shortDesc: 'Portal perumahan / jam akses'
    },
    {
      id: 'medan-curam',
      label: 'Medan curam',
      filterGroup: 'kondisi',
      color: '#7C3AED',
      bg: '#EDE9FE',
      text: '#6D28D9',
      icon: 'slope',
      shortDesc: 'Tanjakan/turunan ekstrem'
    }
  ];

  // Lokasi populer / titik pencarian di Kota Malang
  const MALANG_PLACES = [
    {
      id: 'alun-alun',
      name: 'Alun-alun Malang',
      area: 'Klojen, Kota Malang',
      lat: -7.9826,
      lng: 112.6308
    },
    {
      id: 'unmer',
      name: 'Kampus Unmer Malang',
      area: 'Sukun, Kota Malang',
      lat: -7.9711,
      lng: 112.6111
    },
    {
      id: 'stasiun-kotabaru',
      name: 'Stasiun Malang Kota Baru',
      area: 'Klojen, Kota Malang',
      lat: -7.9776,
      lng: 112.6370
    },
    {
      id: 'ub',
      name: 'Universitas Brawijaya',
      area: 'Ketawanggede, Kota Malang',
      lat: -7.9526,
      lng: 112.6140
    },
    {
      id: 'gereja-ijen',
      name: 'Gereja Ijen (Katedral)',
      area: 'Klojen, Kota Malang',
      lat: -7.9736,
      lng: 112.6213
    },
    {
      id: 'gacoan-tlogomas',
      name: 'Gacoan Tlogomas',
      area: 'Lowokwaru, Kota Malang',
      lat: -7.9347,
      lng: 112.6012
    },
    {
      id: 'matos',
      name: 'Malang Town Square (Matos)',
      area: 'Penanggungan, Kota Malang',
      lat: -7.9565,
      lng: 112.6184
    },
    {
      id: 'pasar-besar',
      name: 'Pasar Besar Malang',
      area: 'Sukoharjo, Kota Malang',
      lat: -7.9866,
      lng: 112.6352
    },
    {
      id: 'kampung-warna',
      name: 'Kampung Warna-Warni Jodipan',
      area: 'Blimbing, Kota Malang',
      lat: -7.9835,
      lng: 112.6376
    },
    {
      id: 'soehat',
      name: 'Koridor Soekarno-Hatta',
      area: 'Mojolangu, Kota Malang',
      lat: -7.9436,
      lng: 112.6226
    }
  ];

  // Ruas jalan referensi untuk reverse-geocoding simulasi saat geser pin peta
  const MALANG_STREETS = [
    { name: 'Jl. Veteran', area: 'Penanggungan, Malang', lat: -7.9567, lng: 112.6177 },
    { name: 'Jl. Soekarno-Hatta', area: 'Mojolangu, Malang', lat: -7.9445, lng: 112.6225 },
    { name: 'Jl. Sumbersari', area: 'Sumbersari, Malang', lat: -7.9592, lng: 112.6088 },
    { name: 'Jl. Kawi', area: 'Kauman, Malang', lat: -7.9779, lng: 112.6238 },
    { name: 'Jl. Besar Ijen', area: 'Oro-oro Dowo, Malang', lat: -7.9708, lng: 112.6233 },
    { name: 'Jl. Bandung', area: 'Penanggungan, Malang', lat: -7.9628, lng: 112.6214 },
    { name: 'Jl. MT. Haryono', area: 'Dinoyo, Malang', lat: -7.9422, lng: 112.6101 },
    { name: 'Jl. Bukit Dieng', area: 'Pisang Candi, Malang', lat: -7.9739, lng: 112.6064 },
    { name: 'Jl. Basuki Rahmat (Kayutangan)', area: 'Klojen, Malang', lat: -7.9793, lng: 112.6303 },
    { name: 'Jl. Merdeka Timur', area: 'Kiduldalem, Malang', lat: -7.9829, lng: 112.6317 },
    { name: 'Jl. Gajayana', area: 'Ketawanggede, Malang', lat: -7.9504, lng: 112.6095 },
    { name: 'Jl. Semeru', area: 'Oro-oro Dowo, Malang', lat: -7.9746, lng: 112.6285 },
    { name: 'Jl. Tugu', area: 'Kiduldalem, Malang', lat: -7.9777, lng: 112.6337 },
    { name: 'Jl. Letjen Sutoyo', area: 'Lowokwaru, Malang', lat: -7.9591, lng: 112.6373 },
    { name: 'Perum. Griya Asri (Jl. Dieng)', area: 'Sukun, Malang', lat: -7.9756, lng: 112.6132 },
    { name: 'Perum. Taman Sari Indah', area: 'Lowokwaru, Malang', lat: -7.9498, lng: 112.6284 },
    { name: 'Perum. Bukit Hijau', area: 'Tlogomas, Malang', lat: -7.9372, lng: 112.6067 }
  ];

  // Kondisi / Laporan Awal (Verified tampil di Peta; laporan milik user tampil juga di "Laporan Saya")
  const INITIAL_REPORTS = [
    {
      id: 'rep-001',
      owner: 'community',
      category: 'penutupan',
      title: 'Jl. Veteran',
      locationName: 'Jl. Veteran, Malang',
      lat: -7.9569,
      lng: 112.6171,
      status: 'verified',
      severity: 'high',
      badgeLabel: 'Ditutup',
      schedule: '07.00–17.00 WIB',
      surface: 'Aspal — galian saluran',
      slope: 'Datar',
      distanceLabel: '450 m',
      verifierLabel: 'Terverifikasi petugas',
      description: 'Perbaikan saluran drainase sisi selatan dekat Matos. Kendaraan roda empat dialihkan lewat Jl. Bandung.',
      updatedAt: '2026-12-28T18:45:00+07:00',
      updatedText: '15 mnt lalu',
      media: []
    },
    {
      id: 'rep-002',
      owner: 'community',
      category: 'penutupan',
      title: 'Jl. Soekarno-Hatta',
      locationName: 'Jl. Soekarno-Hatta, Malang',
      lat: -7.9452,
      lng: 112.6221,
      status: 'verified',
      severity: 'medium',
      badgeLabel: 'Sebagian',
      schedule: 's.d. 30 Des',
      surface: 'Aspal — galian kabel',
      slope: 'Datar',
      distanceLabel: '1,2 km',
      verifierLabel: 'Terverifikasi komunitas',
      description: 'Galian kabel utilitas di lajur kiri arah selatan. Arus lalu lintas masih bisa melintas satu lajur.',
      updatedAt: '2026-12-28T18:20:00+07:00',
      updatedText: '40 mnt lalu',
      media: []
    },
    {
      id: 'rep-003',
      owner: 'community',
      category: 'portal',
      title: 'Portal Perum. Griya Asri',
      locationName: 'Perum. Griya Asri, Malang',
      lat: -7.9756,
      lng: 112.6132,
      status: 'verified',
      severity: 'high',
      badgeLabel: 'Tutup 22.00',
      portalState: 'tutup',
      schedule: 'Ditutup 22.00–05.00',
      surface: 'Paving blok',
      slope: 'Datar',
      distanceLabel: '350 m',
      verifierLabel: 'Terverifikasi pengelola',
      description: 'Portal utama perumahan ditutup rutin malam hari. Pengendara kurir diarahkan melalui Jl. Raya Dieng.',
      updatedAt: '2026-12-28T18:50:00+07:00',
      updatedText: '10 mnt lalu',
      media: []
    },
    {
      id: 'rep-004',
      owner: 'community',
      category: 'portal',
      title: 'Perum. Taman Sari Indah',
      locationName: 'Perum. Taman Sari Indah, Malang',
      lat: -7.9498,
      lng: 112.6284,
      status: 'verified',
      severity: 'low',
      badgeLabel: 'Buka',
      portalState: 'buka',
      schedule: 'Tutup 23.00–05.00',
      surface: 'Aspal mulus',
      slope: 'Datar',
      distanceLabel: '600 m',
      verifierLabel: 'Laporan warga',
      description: 'Portal sedang terbuka untuk akses umum. Akses mobil dan motor lancar hingga pukul 23.00 WIB.',
      updatedAt: '2026-12-28T18:35:00+07:00',
      updatedText: '25 mnt lalu',
      media: []
    },
    {
      id: 'rep-005',
      owner: 'community',
      category: 'portal',
      title: 'Perum. Bukit Hijau',
      locationName: 'Perum. Bukit Hijau, Malang',
      lat: -7.9372,
      lng: 112.6067,
      status: 'verified',
      severity: 'high',
      badgeLabel: 'Tutup',
      portalState: 'tutup',
      schedule: 'Tutup 21.00–05.00',
      surface: 'Paving blok',
      slope: 'Tanjakan ringan 4%',
      distanceLabel: '900 m',
      verifierLabel: 'Terverifikasi pengelola',
      description: 'Akses kendaraan roda empat dan truk tidak diperbolehkan saat portal malam aktif.',
      updatedAt: '2026-12-28T18:10:00+07:00',
      updatedText: '50 mnt lalu',
      media: []
    },
    {
      id: 'rep-006',
      owner: 'community',
      category: 'jalan-rusak',
      title: 'Jl. Sumbersari',
      locationName: 'Jl. Sumbersari, Malang',
      lat: -7.9592,
      lng: 112.6088,
      status: 'verified',
      severity: 'medium',
      badgeLabel: 'Hati-hati',
      schedule: 'Aktif',
      surface: 'Aspal berlubang',
      slope: 'Datar',
      distanceLabel: '800 m',
      verifierLabel: 'Terverifikasi komunitas',
      description: 'Beberapa lubang selebar ±40 cm di lajur kiri dekat simpang ITN. Kurangi kecepatan terutama malam hari.',
      updatedAt: '2026-12-28T17:00:00+07:00',
      updatedText: '2 jam lalu',
      media: []
    },
    {
      id: 'rep-007',
      owner: 'community',
      category: 'banjir',
      title: 'Jl. Kawi',
      locationName: 'Jl. Kawi, Malang',
      lat: -7.9779,
      lng: 112.6238,
      status: 'verified',
      severity: 'high',
      badgeLabel: 'Banjir',
      schedule: 'Pasca hujan',
      surface: 'Aspal tergenang',
      slope: 'Datar cekung',
      distanceLabel: '750 m',
      verifierLabel: 'Terverifikasi komunitas',
      description: 'Genangan air setinggi ±20 cm di depan deretan pertokoan. Pengendara motor sebaiknya pilih rute alternatif.',
      updatedAt: '2026-12-28T18:30:00+07:00',
      updatedText: '30 mnt lalu',
      media: []
    },
    {
      id: 'rep-008',
      owner: 'user',
      category: 'jalan-rusak',
      title: 'Jl. Veteran',
      locationName: 'Jl. Veteran (dekat Gerbang UB), Malang',
      lat: -7.9558,
      lng: 112.6152,
      status: 'pending',
      severity: 'medium',
      badgeLabel: 'Menunggu',
      schedule: 'Target ≤ 24 jam',
      surface: 'Aspal retak',
      slope: 'Datar',
      distanceLabel: '520 m',
      verifierLabel: 'Dalam antrean telaah',
      description: 'Lubang besar di lajur kiri setelah gerbang kampus, rawan membuat motor oleng saat hujan.',
      updatedAt: '2026-12-28T09:41:00+07:00',
      updatedText: 'Hari ini 09.41',
      media: [
        { type: 'image', name: 'lubang-veteran.jpg', simulated: true, label: 'Foto 1' }
      ]
    },
    {
      id: 'rep-009',
      owner: 'user',
      category: 'penutupan',
      title: 'Jl. Besar Ijen',
      locationName: 'Jl. Besar Ijen, Malang',
      lat: -7.9708,
      lng: 112.6233,
      status: 'verified',
      severity: 'medium',
      badgeLabel: 'Diverifikasi',
      schedule: 'Car Free Day / Acara',
      surface: 'Aspal mulus',
      slope: 'Datar',
      distanceLabel: '620 m',
      verifierLabel: 'Terverifikasi admin',
      description: 'Penutupan sementara area Car Free Day dan tenda acara komunitas pada segmen utara bundaran.',
      updatedAt: '2026-12-27T20:02:00+07:00',
      updatedText: 'Kemarin 20.02',
      media: [
        { type: 'image', name: 'penutupan-ijen.jpg', simulated: true, label: 'Foto 1' }
      ]
    },
    {
      id: 'rep-010',
      owner: 'user',
      category: 'banjir',
      title: 'Jl. Soekarno-Hatta',
      locationName: 'Jl. Soekarno-Hatta (Utara), Malang',
      lat: -7.9398,
      lng: 112.6234,
      status: 'rejected',
      severity: 'low',
      badgeLabel: 'Ditolak',
      schedule: 'Ditolak',
      surface: 'Aspal basah',
      slope: 'Datar',
      distanceLabel: '1,9 km',
      verifierLabel: 'Admin JalurKita',
      rejectReason: 'Foto buram & titik koordinat belum sesuai lokasi genangan.',
      description: 'Air sedikit meluap di bahu jalan setelah hujan sore hari.',
      updatedAt: '2026-12-24T10:15:00+07:00',
      updatedText: '24 Des 10.15',
      media: [
        { type: 'image', name: 'banjir-soehat.jpg', simulated: true, label: 'Foto 1' }
      ]
    },
    {
      id: 'rep-011',
      owner: 'user',
      category: 'medan-curam',
      title: 'Jl. Bukit Dieng',
      locationName: 'Jl. Bukit Dieng, Malang',
      lat: -7.9739,
      lng: 112.6064,
      status: 'verified',
      severity: 'medium',
      badgeLabel: 'Curam 12%',
      schedule: 'Aktif',
      surface: 'Aspal kasar',
      slope: 'Tanjakan & turunan 12%',
      distanceLabel: '1,4 km',
      verifierLabel: 'Terverifikasi admin',
      description: 'Tanjakan berkelok cukup curam bagi motor bebek muatan berat dan truk kecil. Gunakan gigi rendah.',
      updatedAt: '2026-12-22T14:20:00+07:00',
      updatedText: '22 Des 14.20',
      media: [
        { type: 'image', name: 'tanjakan-dieng.jpg', simulated: true, label: 'Foto 1' }
      ]
    }
  ];

  // Rute dummy utama & alternatif di sekitar Kota Malang
  // Berisi segmen realistis menghubungkan area UB/Veteran/Ijen -> Alun-alun Malang / Unmer / Stasiun
  const ROUTE_TEMPLATES = [
    {
      id: 'route-1',
      name: 'Rute 1',
      recommended: true,
      badge: 'REKOMENDASI CERDAS',
      summary: 'Menghindari 1 penutupan & genangan',
      distanceKm: 6.2,
      baseMinutes: { motor: 18, mobil: 22, truk: 28 },
      surfaceInfo: 'Aspal baik • Tanjakan landai 2%',
      slopeMax: '2%',
      color: '#10B981',
      issueType: 'safe',
      hazardRefs: [],
      coords: [
        [-7.9526, 112.6140], // UB / Ketawanggede
        [-7.9562, 112.6194], // Simpang Bandung
        [-7.9628, 112.6214], // Jl. Bandung
        [-7.9688, 112.6228], // Jl. Besar Ijen utara
        [-7.9736, 112.6213], // Katedral Ijen
        [-7.9756, 112.6265], // Jl. Semeru
        [-7.9793, 112.6303], // Kayutangan
        [-7.9826, 112.6308]  // Alun-alun Malang
      ],
      instructions: [
        'Mulai ke arah timur melalui Jl. Bandung',
        'Lurus ikuti jalur teduh Jl. Besar Ijen',
        'Belok kiri di perempatan Katedral Ijen ke Jl. Semeru',
        'Masuk koridor Jl. Basuki Rahmat (Kayutangan)',
        'Tiba di tujuan Anda'
      ]
    },
    {
      id: 'route-2',
      name: 'Rute 2',
      recommended: false,
      badge: 'ALTERNATIF',
      summary: 'Ada jalan rusak ringan & genangan Jl. Kawi',
      distanceKm: 7.0,
      baseMinutes: { motor: 21, mobil: 27, truk: 35 },
      surfaceInfo: 'Aspal berlubang di beberapa titik',
      slopeMax: '5%',
      color: '#F59E0B',
      issueType: 'warning',
      hazardRefs: ['rep-006', 'rep-007'],
      coords: [
        [-7.9526, 112.6140], // UB
        [-7.9548, 112.6095], // Jl. Gajayana
        [-7.9592, 112.6088], // Jl. Sumbersari (lubang)
        [-7.9665, 112.6122], // Area ITN / Bendungan
        [-7.9739, 112.6152], // Jl. Galunggung
        [-7.9779, 112.6238], // Jl. Kawi (genangan)
        [-7.9808, 112.6275], // Jl. Arif Rahman Hakim
        [-7.9826, 112.6308]  // Alun-alun
      ],
      instructions: [
        'Arah barat daya melewati Jl. Gajayana',
        'Peringatan: Jalan berlubang di Jl. Sumbersari',
        'Lanjut selatan melewati kawasan Bendungan Sutami',
        'Peringatan: Genangan ±20 cm di Jl. Kawi',
        'Belok kanan menuju area Alun-alun Malang'
      ]
    },
    {
      id: 'route-3',
      name: 'Rute 3',
      recommended: false,
      badge: 'TERKENDALA',
      summary: 'Melewati Penutupan Veteran & Portal Griya Asri (tutup 22.00)',
      distanceKm: 5.4,
      baseMinutes: { motor: 25, mobil: 32, truk: 42 },
      surfaceInfo: 'Paving blok & segmen galian',
      slopeMax: '12%',
      color: '#EF4444',
      issueType: 'blocked',
      hazardRefs: ['rep-001', 'rep-003'],
      coords: [
        [-7.9526, 112.6140], // UB
        [-7.9569, 112.6171], // Jl. Veteran (ditutup)
        [-7.9642, 112.6150], // Jl. Bogor / Dieng
        [-7.9718, 112.6134], // Akses perumahan
        [-7.9756, 112.6132], // Portal Griya Asri (tutup malam)
        [-7.9788, 112.6194], // Jl. Raya Langsep / Kawi
        [-7.9826, 112.6308]  // Alun-alun
      ],
      instructions: [
        'Masuk ke Jl. Veteran (Peringatan: Penutupan galian!)',
        'Belok kanan melewati koridor Dieng',
        'Waspada tanjakan & Portal Perum. Griya Asri tutup 22.00',
        'Lanjutkan ke arah timur menuju pusat kota',
        'Tiba di tujuan (estimasi lebih lama)'
      ]
    }
  ];

  // Informasi Badge NFT (hanya informasi — tidak ada layar Koin & Badge!)
  const NFT_BADGES = [
    {
      id: 'badge-1',
      level: 1,
      name: 'Pemula',
      requirement: '1 laporan jalan terverifikasi',
      minVerified: 1,
      ownedSince: '12 Nov 2026',
      tokenId: '#JK-0001 · 0x7a3f...a12b',
      network: 'Testnet',
      type: 'NFT soulbound (tidak bisa dijual)',
      bonusInfo: 'Status Kontributor Dasar'
    },
    {
      id: 'badge-2',
      level: 2,
      name: 'Aktif',
      requirement: '2 laporan jalan terverifikasi',
      minVerified: 2,
      ownedSince: '1 Des 2026',
      tokenId: '#JK-0002 · 0x7a3f...c91e',
      network: 'Testnet',
      type: 'NFT soulbound (tidak bisa dijual)',
      bonusInfo: 'Status Pelapor Aktif · Info saja'
    },
    {
      id: 'badge-3',
      level: 3,
      name: 'Penjaga Jalan',
      requirement: '10 laporan jalan terverifikasi',
      minVerified: 10,
      ownedSince: null,
      tokenId: '#JK-0003 · Belum terbit',
      network: 'Testnet',
      type: 'NFT soulbound (tidak bisa dijual)',
      bonusInfo: 'Belum dimiliki'
    }
  ];

  // Paket langganan premium (simulasi)
  const PREMIUM_PLANS = {
    monthly: {
      id: 'monthly',
      name: 'Bulanan',
      price: 19000,
      priceLabel: 'Rp19.000',
      periodText: 'per bulan',
      subText: 'Bayar tiap bulan',
      equivalentText: 'Rp19.000/bulan',
      badge: null,
      durationLabel: '30 hari'
    },
    yearly: {
      id: 'yearly',
      name: 'Tahunan',
      price: 179000,
      priceLabel: 'Rp179.000',
      periodText: 'per tahun',
      subText: '≈ Rp14.900/bulan',
      equivalentText: 'Rp14.900/bulan',
      badge: 'Hemat 21%',
      durationLabel: '365 hari'
    }
  };

  // Contoh banner notifikasi real-time simulasi
  const DEMO_ALERTS = [
    {
      type: 'danger',
      title: 'Penutupan Baru di Dekatmu',
      body: 'Jl. Veteran ditutup sebagian akibat galian saluran. Pertimbangkan jalur Jl. Bandung.'
    },
    {
      type: 'warning',
      title: 'Peringatan Genangan Air',
      body: 'Genangan ±20 cm terpantau di Jl. Kawi pasca hujan. Pengendara motor harap waspada.'
    },
    {
      type: 'info',
      title: 'Status Portal Diperbarui',
      body: 'Portal Perum. Griya Asri dijadwalkan tutup pukul 22.00–05.00 WIB.'
    }
  ];

  return {
    MALANG_CENTER,
    CATEGORIES,
    MALANG_PLACES,
    MALANG_STREETS,
    INITIAL_REPORTS,
    ROUTE_TEMPLATES,
    NFT_BADGES,
    PREMIUM_PLANS,
    DEMO_ALERTS
  };
})();
