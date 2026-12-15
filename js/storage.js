/* ============================================================
   CV. AKB — storage.js
   localStorage-based data layer shared by public site & admin.
   Keys are namespaced under "cvakb:*" so they are easy to find
   in DevTools and unlikely to collide with other apps.

   Collections:
     cvakb:services   - Array of service objects
     cvakb:articles   - Array of article objects
     cvakb:testimonials - Array of testimonial objects
     cvakb:settings   - Object with company info (WhatsApp, etc.)
     cvakb:initialized - "1" once seed data has been written

   NOTE: localStorage is browser-specific. Data does NOT sync
   between devices or users. See README for details.
   ============================================================ */

(function (global) {
  'use strict';

  const KEYS = {
    services: 'cvakb:services',
    articles: 'cvakb:articles',
    testimonials: 'cvakb:testimonials',
    settings: 'cvakb:settings',
    initialized: 'cvakb:initialized',
    adminSession: 'cvakb:adminSession'
  };

  // Demo admin credentials (DOCUMENTED, NOT SECURE)
  const DEMO_CREDENTIALS = {
    username: 'admin',
    password: 'akb2024'
  };

  /* ---------- low-level helpers ---------- */

  function isAvailable() {
    try {
      const t = '__cvakb_test__';
      global.localStorage.setItem(t, '1');
      global.localStorage.removeItem(t);
      return true;
    } catch (e) {
      return false;
    }
  }

  function read(key, fallback) {
    if (!isAvailable()) return fallback;
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('[CV.AKB storage] Failed to parse', key, e);
      return fallback;
    }
  }

  function write(key, value) {
    if (!isAvailable()) {
      console.warn('[CV.AKB storage] localStorage unavailable; data will not persist.');
      return false;
    }
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('[CV.AKB storage] Write failed for', key, e);
      return false;
    }
  }

  function remove(key) {
    if (!isAvailable()) return;
    try { global.localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' +
      Math.random().toString(36).slice(2, 8);
  }

  function nowISO() { return new Date().toISOString(); }

  /* ---------- seed data ---------- */

  const SEED_SERVICES = [
    {
      id: 'svc_heavy',
      title: 'Pengiriman Alat Berat',
      tagline: 'Heavy Equipment Transportation',
      description: 'Solusi pengiriman berbagai jenis alat berat dan mesin industri untuk kebutuhan proyek konstruksi, pertambangan, dan industri.',
      cargoExamples: ['Excavator', 'Bulldozer', 'Wheel Loader', 'Mesin Industri', 'Alat Berat Lainnya'],
      priceMin: 10000000,
      priceMax: 50000000,
      image: 'assets/images/heavy-equipment.jpg',
      status: 'published',
      order: 1,
      updatedAt: nowISO()
    },
    {
      id: 'svc_motorcycle',
      title: 'Pengiriman Sepeda Motor',
      tagline: 'Motorcycle Transportation',
      description: 'Layanan pengiriman sepeda motor antar pulau dengan pengaturan transportasi sesuai kebutuhan pelanggan.',
      cargoExamples: ['Sepeda Motor Matic', 'Sepeda Motor Sport', 'Sepeda Motor Bebek'],
      priceMin: 3000000,
      priceMax: 5000000,
      image: 'assets/images/motorcycle.jpg',
      status: 'published',
      order: 2,
      updatedAt: nowISO()
    },
    {
      id: 'svc_car',
      title: 'Pengiriman Mobil',
      tagline: 'Car Transportation',
      description: 'Layanan pengiriman mobil antar wilayah dan pulau untuk kebutuhan pribadi maupun bisnis.',
      cargoExamples: ['Mobil Penumpang', 'Mobil SUV', 'Mobil Pikap', 'Mobil Niaga'],
      priceMin: 5000000,
      priceMax: 20000000,
      image: 'assets/images/car.jpg',
      status: 'published',
      order: 3,
      updatedAt: nowISO()
    }
  ];

  const SEED_ARTICLES = [
    {
      id: 'art_1',
      title: 'Tips Pengiriman Kendaraan Antar Pulau yang Aman',
      category: 'Tips Transportasi',
      excerpt: 'Persiapan matang sebelum mengirim kendaraan antar pulau dapat mencegah kerusakan dan keterlambatan. Simak panduan praktisnya.',
      body: 'Pengiriman kendaraan antar pulau membutuhkan persiapan yang teliti. Pastikan dokumen kendaraan lengkap, kondisi kendaraan dalam keadaan baik, dan pilih layanan logistik yang berpengalaman. Diskusikan rute pengiriman, jadwal, serta opsi penjemputan dan pengantaran dengan penyedia jasa. Lakukan pemeriksaan kondisi kendaraan sebelum dan sesudah pengiriman, dokumentasikan dengan foto, dan pastikan asuransi atau perlindungan pengiriman sudah disepakati.',
      image: 'assets/images/article-1.jpg',
      publishedAt: '2024-09-15',
      status: 'published',
      updatedAt: nowISO()
    },
    {
      id: 'art_2',
      title: 'Memilih Jalur Laut atau Darat untuk Pengiriman Anda',
      category: 'Informasi Logistik',
      excerpt: 'Setiap moda transportasi memiliki keunggulan masing-masing. Pahami kapan harus memilih jalur laut, darat, atau kombinasinya.',
      body: 'Jalur laut umumnya digunakan untuk pengiriman antar pulau dengan volume besar atau jarak jauh, sementara jalur darat lebih fleksibel untuk pengiriman dalam pulau. Kombinasi laut dan darat sering menjadi solusi untuk pengiriman door-to-door antar pulau. Diskusikan kebutuhan Anda dengan tim logistik untuk menentukan moda yang paling efisien dengan mempertimbangkan jadwal, anggaran, dan jenis kiriman.',
      image: 'assets/images/article-2.jpg',
      publishedAt: '2024-08-28',
      status: 'published',
      updatedAt: nowISO()
    },
    {
      id: 'art_3',
      title: 'Persiapan Pengiriman Alat Berat untuk Proyek',
      category: 'Informasi Pengiriman',
      excerpt: 'Pengiriman alat berat memerlukan perencanaan khusus, mulai dari dimensi, berat, hingga rute dan izin.',
      body: 'Alat berat seperti excavator, bulldozer, dan wheel loader memiliki dimensi dan berat yang membutuhkan penanganan khusus. Pastikan dimensi dan berat tercatat dengan akurat, pilih moda transportasi yang sesuai, dan koordinasikan rute termasuk izin khusus jika diperlukan. Tim CV. AKB siap membantu konsultasi pengiriman alat berat untuk kebutuhan proyek konstruksi, pertambangan, dan industri.',
      image: 'assets/images/article-3.jpg',
      publishedAt: '2024-07-10',
      status: 'published',
      updatedAt: nowISO()
    },
    {
      id: 'art_4',
      title: 'Panduan Dokumen Pengiriman Antar Pulau',
      category: 'Informasi Pengiriman',
      excerpt: 'Kelengkapan dokumen sangat penting untuk kelancaran pengiriman antar pulau.',
      body: 'Dokumen yang umumnya dibutuhkan meliputi dokumen kendaraan atau barang, identitas pengirim dan penerima, serta dokumen tambahan sesuai jenis kiriman. Pastikan semua dokumen tersedia sebelum proses pengiriman dimulai untuk menghindari keterlambatan di pelabuhan atau terminal.',
      image: 'assets/images/article-1.jpg',
      publishedAt: '2024-06-20',
      status: 'draft',
      updatedAt: nowISO()
    }
  ];

  const SEED_TESTIMONIALS = [
    {
      id: 'test_1',
      name: 'Budi Santoso',
      role: 'Kontraktor Konstruksi',
      rating: 5,
      text: 'Pengiriman excavator untuk proyek kami berjalan lancar. Tim CV. AKB responsif dan koordinasi pengirimannya rapi.',
      avatar: 'assets/images/avatar-1.jpg',
      isDemo: true
    },
    {
      id: 'test_2',
      name: 'Siti Rahmawati',
      role: 'Pemilik Usaha Otomotif',
      rating: 5,
      text: 'Saya mengirim beberapa unit motor antar pulau. Penjemputan tepat waktu dan komunikasi selama pengiriman jelas.',
      avatar: 'assets/images/avatar-2.jpg',
      isDemo: true
    },
    {
      id: 'test_3',
      name: 'Rudi Hartono',
      role: 'Manajer Logistik Industri',
      rating: 4,
      text: 'Layanan pengiriman mobil untuk kebutuhan perusahaan kami terkoordinasi dengan baik. Akan menggunakan layanan ini kembali.',
      avatar: 'assets/images/avatar-3.jpg',
      isDemo: true
    }
  ];

  const SEED_SETTINGS = {
    companyName: 'CV. AKB',
    companyTagline: 'Inter-Island Logistics',
    whatsapp: '', // Configure in admin (international format, digits only)
    email: '',
    phone: '',
    address: '',
    heroHeadline: 'Solusi Pengiriman Antar Pulau, Menghubungkan Indonesia Bersama CV. AKB.',
    heroSub: 'CV. AKB melayani pengiriman alat berat, kendaraan bermotor, dan berbagai kebutuhan logistik melalui jalur laut dan darat. Dengan layanan penjemputan dan pengantaran yang fleksibel, kami membantu pengiriman Anda sampai ke tujuan.',
    aboutText: 'CV. AKB adalah perusahaan jasa transportasi dan logistik yang bergerak dalam bidang pengiriman antar pulau di Indonesia. Kami melayani pengiriman alat berat, kendaraan bermotor, dan berbagai kebutuhan logistik melalui jalur laut dan darat. Dengan layanan penjemputan dan pengantaran yang fleksibel, kami berkomitmen membantu pelanggan mengirimkan barang hingga ke tujuan.',
    footerDescription: 'CV. AKB menyediakan solusi pengiriman antar pulau untuk alat berat, kendaraan bermotor, dan kebutuhan logistik lainnya melalui jalur laut dan darat di seluruh Indonesia.'
  };

  /* ---------- init ---------- */

  function init(force) {
    if (!isAvailable()) {
      console.warn('[CV.AKB storage] localStorage not available. Site will run with in-memory defaults only.');
      return false;
    }
    const already = global.localStorage.getItem(KEYS.initialized);
    if (already && !force) return false;

    write(KEYS.services, SEED_SERVICES);
    write(KEYS.articles, SEED_ARTICLES);
    write(KEYS.testimonials, SEED_TESTIMONIALS);
    write(KEYS.settings, SEED_SETTINGS);
    global.localStorage.setItem(KEYS.initialized, '1');
    return true;
  }

  function resetAll() {
    remove(KEYS.services);
    remove(KEYS.articles);
    remove(KEYS.testimonials);
    remove(KEYS.settings);
    remove(KEYS.initialized);
    remove(KEYS.adminSession);
    return init(true);
  }

  /* ---------- services CRUD ---------- */

  function getServices(opts) {
    opts = opts || {};
    let list = read(KEYS.services, []);
    if (!Array.isArray(list)) list = [];
    if (opts.publishedOnly) list = list.filter(s => s.status === 'published');
    list.sort((a, b) => (a.order || 0) - (b.order || 0));
    return list;
  }

  function getService(id) {
    return getServices().find(s => s.id === id) || null;
  }

  function saveService(data) {
    const list = getServices();
    if (data.id) {
      const idx = list.findIndex(s => s.id === data.id);
      if (idx === -1) return null;
      data.updatedAt = nowISO();
      list[idx] = Object.assign({}, list[idx], data);
      write(KEYS.services, list);
      return list[idx];
    } else {
      const item = Object.assign({
        id: uid('svc'),
        title: '',
        tagline: '',
        description: '',
        cargoExamples: [],
        priceMin: 0,
        priceMax: 0,
        image: '',
        status: 'draft',
        order: list.length + 1,
        updatedAt: nowISO()
      }, data);
      list.push(item);
      write(KEYS.services, list);
      return item;
    }
  }

  function deleteService(id) {
    const list = getServices().filter(s => s.id !== id);
    return write(KEYS.services, list);
  }

  /* ---------- articles CRUD ---------- */

  function getArticles(opts) {
    opts = opts || {};
    let list = read(KEYS.articles, []);
    if (!Array.isArray(list)) list = [];
    if (opts.publishedOnly) list = list.filter(a => a.status === 'published');
    list.sort((a, b) => new Date(b.publishedAt || b.updatedAt) - new Date(a.publishedAt || a.updatedAt));
    return list;
  }

  function getArticle(id) {
    return getArticles().find(a => a.id === id) || null;
  }

  function saveArticle(data) {
    const list = read(KEYS.articles, []);
    if (!Array.isArray(list)) list = [];
    if (data.id) {
      const idx = list.findIndex(a => a.id === data.id);
      if (idx === -1) return null;
      data.updatedAt = nowISO();
      list[idx] = Object.assign({}, list[idx], data);
      write(KEYS.articles, list);
      return list[idx];
    } else {
      const item = Object.assign({
        id: uid('art'),
        title: '',
        category: 'Informasi Pengiriman',
        excerpt: '',
        body: '',
        image: '',
        publishedAt: new Date().toISOString().slice(0, 10),
        status: 'draft',
        updatedAt: nowISO()
      }, data);
      list.push(item);
      write(KEYS.articles, list);
      return item;
    }
  }

  function deleteArticle(id) {
    const list = getArticles().filter(a => a.id !== id);
    return write(KEYS.articles, list);
  }

  /* ---------- testimonials ---------- */

  function getTestimonials() {
    let list = read(KEYS.testimonials, []);
    if (!Array.isArray(list)) list = [];
    return list;
  }

  function saveTestimonial(data) {
    const list = getTestimonials();
    if (data.id) {
      const idx = list.findIndex(t => t.id === data.id);
      if (idx === -1) return null;
      list[idx] = Object.assign({}, list[idx], data);
    } else {
      const item = Object.assign({
        id: uid('test'),
        isDemo: true
      }, data);
      list.push(item);
    }
    write(KEYS.testimonials, list);
    return list[list.length - 1];
  }

  function deleteTestimonial(id) {
    const list = getTestimonials().filter(t => t.id !== id);
    return write(KEYS.testimonials, list);
  }

  /* ---------- settings ---------- */

  function getSettings() {
    return Object.assign({}, SEED_SETTINGS, read(KEYS.settings, {}));
  }

  function saveSettings(patch) {
    const current = getSettings();
    const next = Object.assign({}, current, patch || {});
    write(KEYS.settings, next);
    return next;
  }

  /* ---------- admin session (DEMO ONLY — NOT SECURE) ---------- */

  function startAdminSession(username) {
    const session = {
      username: username,
      startedAt: nowISO(),
      expires: Date.now() + (4 * 60 * 60 * 1000) // 4 hours
    };
    write(KEYS.adminSession, session);
    return session;
  }

  function getAdminSession() {
    const s = read(KEYS.adminSession, null);
    if (!s) return null;
    if (typeof s.expires === 'number' && Date.now() > s.expires) {
      remove(KEYS.adminSession);
      return null;
    }
    return s;
  }

  function endAdminSession() {
    remove(KEYS.adminSession);
  }

  function verifyCredentials(username, password) {
    return username === DEMO_CREDENTIALS.username && password === DEMO_CREDENTIALS.password;
  }

  /* ---------- format helpers ---------- */

  function formatIDR(amount) {
    if (typeof amount !== 'number' || isNaN(amount)) return '-';
    return 'Rp' + amount.toLocaleString('id-ID');
  }

  function formatPriceRange(min, max) {
    if (!min && !max) return 'Harga menyesuaikan';
    if (min && max) return formatIDR(min) + ' - ' + formatIDR(max);
    return formatIDR(min || max);
  }

  function formatWhatsAppLink(number, message) {
    if (!number) return '';
    const cleaned = String(number).replace(/[^\d]/g, '');
    if (!cleaned) return '';
    const base = 'https://wa.me/' + cleaned;
    return message ? base + '?text=' + encodeURIComponent(message) : base;
  }

  /* ---------- export ---------- */

  global.AKBStorage = {
    KEYS: KEYS,
    DEMO_CREDENTIALS: DEMO_CREDENTIALS,
    isAvailable: isAvailable,
    init: init,
    resetAll: resetAll,
    // services
    getServices: getServices,
    getService: getService,
    saveService: saveService,
    deleteService: deleteService,
    // articles
    getArticles: getArticles,
    getArticle: getArticle,
    saveArticle: saveArticle,
    deleteArticle: deleteArticle,
    // testimonials
    getTestimonials: getTestimonials,
    saveTestimonial: saveTestimonial,
    deleteTestimonial: deleteTestimonial,
    // settings
    getSettings: getSettings,
    saveSettings: saveSettings,
    // admin session
    startAdminSession: startAdminSession,
    getAdminSession: getAdminSession,
    endAdminSession: endAdminSession,
    verifyCredentials: verifyCredentials,
    // formatting
    formatIDR: formatIDR,
    formatPriceRange: formatPriceRange,
    formatWhatsAppLink: formatWhatsAppLink,
    uid: uid
  };

  // Auto-init on script load (idempotent)
  init();

})(typeof window !== 'undefined' ? window : this);
