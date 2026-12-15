# CV. AKB — Website Perusahaan Transportasi & Logistik Antar Pulau

Website perusahaan statis untuk **CV. AKB**, penyedia jasa transportasi dan logistik antar pulau di Indonesia. Proyek ini mencakup situs publik dan dasbor admin yang berjalan sepenuhnya di sisi klien (HTML, CSS, JavaScript vanilla) tanpa backend atau database.

---

## Daftar Isi

1. [Deskripsi Proyek](#deskripsi-proyek)
2. [Fitur Utama](#fitur-utama)
3. [Struktur Folder](#struktur-folder)
4. [Teknologi yang Digunakan](#teknologi-yang-digunakan)
5. [Cara Menjalankan Secara Lokal](#cara-menjalankan-secara-lokal)
6. [Mengonfigurasi Nomor WhatsApp](#mengonfigurasi-nomor-whatsapp)
7. [Mengubah Informasi Perusahaan](#mengubah-informasi-perusahaan)
8. [Mengelola Data Demonstrasi](#mengelola-data-demonstrasi)
9. [Kredensial Admin Demonstrasi](#kredensial-admin-demonstrasi)
10. [Batasan localStorage](#batasan-localstorage)
11. [Deploy ke Vercel](#deploy-ke-vercel)
12. [Deploy ke Netlify](#deploy-ke-netlify)
13. [Deploy ke GitHub Pages](#deploy-ke-github-pages)
14. [Batasan Keamanan Penting](#batasan-keamanan-penting)

---

## Deskripsi Proyek

CV. AKB adalah perusahaan jasa transportasi dan logistik yang melayani pengiriman antar pulau di Indonesia, meliputi:

- **Alat berat** (excavator, bulldozer, wheel loader, mesin industri)
- **Sepeda motor** antar pulau
- **Mobil** penumpang, SUV, pikap, niaga
- **Kargo skala besar** dan volume tinggi

Metode transportasi: jalur laut, jalur darat, dan kombinasi laut–darat, dengan layanan penjemputan & pengantaran yang fleksibel.

Tujuan website:
1. Membangun kehadiran online profesional untuk CV. AKB
2. Memperkenalkan layanan transportasi perusahaan
3. Menampilkan kategori layanan dan estimasi harga
4. Membangun kepercayaan pelanggan
5. Memudahkan pelanggan meminta penawaran pengiriman
6. Memudahkan pelanggan menghubungi perusahaan melalui WhatsApp
7. Memungkinkan administrator mengelola konten tanpa menyunting kode sumber

---

## Fitur Utama

### Situs Publik (`index.html`)
- **Header & navigasi responsif** dengan menu hamburger pada perangkat mobile
- **Hero section** dengan animasi Three.js (WebGPU/WebGL/fallback Canvas 2D/static)
- **Tentang Perusahaan** dengan gambar ilustrasi jangkauan
- **Tiga kategori layanan utama** dengan estimasi harga yang dapat diubah admin
- **Keunggulan layanan** (4 kartu fitur)
- **Proses pengiriman 5 langkah**
- **Cakupan pengiriman antar pulau** (Sumatra, Jawa, Kalimantan, Sulawesi, Bali & Nusa Tenggara, Maluku, Papua)
- **Formulir permintaan penawaran** dengan estimasi harga live & integrasi WhatsApp
- **Testimoni** (jelas ditandai sebagai konten demonstrasi)
- **Mikroblog/artikel** dengan modal baca
- **Banner CTA** & **section kontak**
- **Footer** lengkap dengan navigasi, layanan, dan info kontak
- **Tombol WhatsApp mengambang** (muncul otomatis jika nomor dikonfigurasi)

### Dasbor Admin (`admin.html`)
- **Halaman login** demonstrasi
- **Dashboard ringkasan**: total layanan, artikel published/draft, aktivitas terbaru
- **CRUD Layanan**: tambah, ubah, hapus, ubah status, gambar, harga
- **CRUD Artikel**: tambah, ubah, hapus, kategori, tanggal publikasi, status draft/published
- **Pengaturan**: nomor WhatsApp, email, telepon, alamat, teks hero, teks tentang, deskripsi footer
- **Reset data** ke kondisi awal (seed)
- **Toast notifications** & dialog konfirmasi sebelum menghapus
- **State management**: loading, empty, success, error

### Persistensi Data
- Menggunakan **`localStorage` browser** dengan namespace `cvakb:*`
- Data initialization otomatis pada kunjungan pertama
- Tidak menimpa data yang sudah ada pada reload
- Situs publik & dasbor admin membaca dari keys yang sama

---

## Struktur Folder

```
cv-akb-website/
│
├── index.html              # Halaman situs publik
├── admin.html              # Halaman dasbor admin
├── README.md               # Dokumentasi ini
├── vercel.json             # Konfigurasi deploy Vercel
├── netlify.toml            # Konfigurasi deploy Netlify
├── .nojekyll               # Menonaktifkan Jekyll di GitHub Pages
│
├── css/
│   ├── style.css           # Stylesheet situs publik
│   └── admin.css           # Stylesheet dasbor admin
│
├── js/
│   ├── main.js             # Logika situs publik
│   ├── admin.js            # Logika dasbor admin
│   ├── storage.js          # Layer data localStorage (CRUD)
│   ├── quotation.js        # Formulir penawaran & generator pesan WhatsApp
│   └── animations.js       # Animasi Three.js dengan fallback
│
└── assets/
    ├── images/
    │   ├── logo.png
    │   ├── favicon.png
    │   ├── hero-cargo.jpg
    │   ├── heavy-equipment.jpg
    │   ├── motorcycle.jpg
    │   ├── car.jpg
    │   ├── about.jpg
    │   ├── article-1.jpg
    │   ├── article-2.jpg
    │   ├── article-3.jpg
    │   ├── avatar-1.jpg
    │   ├── avatar-2.jpg
    │   └── avatar-3.jpg
    │
    └── icons/
```

---

## Teknologi yang Digunakan

- **HTML5** semantik
- **CSS3** (custom properties, grid, flexbox, media queries)
- **JavaScript ES6+** (vanilla, tanpa framework)
- **Three.js** (di-load dari CDN, satu script tag) — animasi hero
- **Google Fonts**: Inter (body) + Playfair Display (heading)
- **localStorage** untuk persistensi data

**Tidak menggunakan**: React, Vue, Angular, Next.js, Node.js, npm, atau build tools.

---

## Cara Menjalankan Secara Lokal

### Opsi A — Buka langsung
1. Ekstrak `cv-akb-website.zip` ke folder lokal.
2. Buka `index.html` di browser modern (Chrome, Firefox, Edge, Safari).

> Catatan: Beberapa fitur browser (seperti modul ES) mungkin terbatas saat membuka via `file://`. Disarankan menggunakan static server untuk pengalaman terbaik.

### Opsi B — Static server (disarankan)

**Python 3:**
```bash
cd cv-akb-website
python3 -m http.server 8000
```
Buka `http://localhost:8000` di browser.

**Node.js (jika tersedia):**
```bash
cd cv-akb-website
npx serve .
# atau
npx http-server -p 8000
```

**VS Code:** Pasang ekstensi *Live Server*, klik kanan `index.html` → "Open with Live Server".

---

## Mengonfigurasi Nomor WhatsApp

Nomor WhatsApp CV. AKB **belum dikonfigurasi** secara default (kosong). Untuk mengaturnya:

1. Buka `admin.html` di browser.
2. Login dengan kredensial demonstrasi (lihat bagian berikutnya).
3. Buka menu **Pengaturan**.
4. Pada section **Informasi Kontak**, isi **Nomor WhatsApp** dalam format internasional tanpa tanda `+` atau spasi.
   - Contoh: `6281234567890` (untuk nomor Indonesia +62 812-3456-7890)
5. Klik **Simpan Kontak**.

Setelah disimpan, semua tombol "Konsultasi", tombol WhatsApp mengambang, dan link kontak di footer akan otomatis menggunakan nomor tersebut. Tombol "Kirim Permintaan melalui WhatsApp" pada formulir penawaran juga akan mengirim pesan terstruktur ke nomor tersebut.

> **Penting:** Jika nomor WhatsApp kosong, sistem **tidak akan** membuat link WhatsApp palsu. Sebagai gantinya, akan muncul pesan jelas bahwa nomor belum dikonfigurasi.

---

## Mengubah Informasi Perusahaan

Masuk ke dasbor admin → **Pengaturan**, lalu ubah:

- **Informasi Kontak**: WhatsApp, email, telepon, alamat kantor
- **Teks Situs**:
  - Headline hero
  - Sub-headline hero
  - Teks "Tentang Kami"
  - Deskripsi footer

Perubahan langsung tersimpan ke `localStorage` dan langsung terlihat di situs publik saat dimuat ulang.

---

## Mengelola Data Demonstrasi

### Layanan
- Buka **Layanan** di dasbor admin
- Klik **+ Tambah Layanan** untuk menambah baru
- Klik **Edit** pada baris untuk mengubah
- Klik **Hapus** untuk menghapus (dengan konfirmasi)
- Setiap layanan memiliki: judul, tagline, gambar, deskripsi, contoh kiriman, rentang harga (min/max), status (draft/published), urutan tampil

### Artikel
- Buka **Artikel** di dasbor admin
- Klik **+ Tambah Artikel** untuk menambah baru
- Field: judul, kategori, gambar, ringkasan (excerpt), isi, tanggal publikasi, status
- Hanya artikel dengan status **published** yang tampil di situs publik

### Reset Data
Pada menu **Pengaturan → Manajemen Data**, klik **Reset Semua Data ke Default** untuk mengembalikan semua layanan, artikel, testimonial, dan pengaturan ke kondisi awal. **Peringatan:** semua perubahan yang belum diekspor akan hilang permanen.

---

## Kredensial Admin Demonstrasi

```
Username: admin
Password: akb2024
```

Kredensial ini hanya untuk demonstrasi dan tidak aman untuk produksi. Lihat [Batasan Keamanan Penting](#batasan-keamanan-penting).

---

## Batasan localStorage

Data pada situs ini disimpan di **`localStorage` browser**, dengan batasan berikut:

1. **Browser-specific**: Data hanya tersimpan di browser yang digunakan. Tidak sinkron antar Chrome, Firefox, Safari, dll.
2. **Device-specific**: Tidak sinkron antar perangkat (desktop, mobile, tablet).
3. **User-specific**: Setiap pengunjung yang mengubah data di dasbor admin hanya mengubah data di browser mereka sendiri. Perubahan tidak terlihat oleh pengunjung lain.
4. **Origin-specific**: Data terikat pada domain/origin. Pindah hosting = data hilang.
5. **Kapasitas terbatas**: Biasanya 5–10 MB per origin.
6. **Dapat dihapus**: Pengguna dapat menghapus data via pengaturan browser atau mode penyamaran.
7. **Tidak aman**: Jangan menyimpan informasi sensitif di localStorage.

**Untuk produksi dengan multi-user atau sinkronisasi antar perangkat**, gunakan backend database (Firebase, Supabase, atau server custom). Arsitektur saat ini dapat di-extend dengan mengganti implementasi `AKBStorage` di `js/storage.js` agar memanggil API server.

---

## Deploy ke Vercel

File `vercel.json` sudah dikonfigurasi untuk static hosting.

### Cara deploy:

**Via dashboard:**
1. Buka [vercel.com](https://vercel.com) dan login.
2. Klik **Add New Project**.
3. Import repository GitHub yang berisi project ini.
4. Vercel akan otomatis mendeteksi static site (no build command needed).
5. Klik **Deploy**.

**Via CLI:**
```bash
npm i -g vercel
cd cv-akb-website
vercel
# ikuti prompt, lalu untuk production:
vercel --prod
```

Konfigurasi `vercel.json`:
- `public: true` — static hosting
- `cleanUrls: true` — URL tanpa `.html`
- Header keamanan dasar di-set otomatis

---

## Deploy ke Netlify

File `netlify.toml` sudah dikonfigurasi.

### Cara deploy:

**Via drag-and-drop:**
1. Buka [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag folder `cv-akb-website` ke area drop.
3. Selesai. URL akan diberikan.

**Via dashboard:**
1. Buka [app.netlify.com](https://app.netlify.com) dan login.
2. Klik **Add new site → Deploy manually** atau **Import from Git**.
3. Jika import dari Git, biarkan build command kosong, publish directory = root project.
4. Klik **Deploy**.

**Via CLI:**
```bash
npm i -g netlify-cli
cd cv-akb-website
netlify deploy
# untuk production:
netlify deploy --prod
```

Konfigurasi `netlify.toml`:
- `publish = "."` — root folder dipublikasikan
- `command = ""` — tidak ada build step
- Header keamanan: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`

---

## Deploy ke GitHub Pages

File `.nojekyll` menonaktifkan pemrosesan Jekyll sehingga semua file (termasuk yang diawali underscore) tersaji apa adanya.

### Langkah-langkah:

1. **Buat repository GitHub** baru, contoh: `cv-akb-website`.
2. **Upload atau extract** semua file project ke repository tersebut (root folder berisi `index.html`, `admin.html`, dll.).
   ```bash
   git init
   git add .
   git commit -m "Initial commit — CV. AKB website"
   git branch -M main
   git remote add origin https://github.com/<username>/cv-akb-website.git
   git push -u origin main
   ```
3. Buka repository di GitHub, klik tab **Settings**.
4. Di sidebar kiri, pilih **Pages**.
5. Pada section **Build and deployment**:
   - **Source**: pilih **Deploy from a branch**
   - **Branch**: pilih `main` dan folder `/ (root)`
6. Klik **Save**.
7. Tunggu 1–2 menit, lalu refresh halaman. URL GitHub Pages akan muncul:
   ```
   https://<username>.github.io/cv-akb-website/
   ```

> Semua path asset sudah menggunakan relative paths (`css/style.css`, `js/main.js`, `assets/images/...`), sehingga mendukung deployment di sub-path seperti `/cv-akb-website/`.

---

## Batasan Keamanan Penting

> **PERINGATAN:** Sistem login dan penyimpanan data ini HANYA UNTUK DEMONSTRASI. **Jangan gunakan sebagai autentikasi produksi.**

### Masalah keamanan yang diketahui:

1. **Kredensial hard-coded**: Username `admin` dan password `akb2024` terlihat di source code (`js/storage.js`). Siapa pun yang membaca source code akan mengetahui kredensialnya.

2. **localStorage tidak terenkripsi**: Data disimpan plain-text di browser. Siapa pun yang membuka DevTools bisa membaca/mengubahnya.

3. **Tidak ada otorisasi server-side**: Karena ini adalah static site, semua logika admin berjalan di sisi klien. Tidak ada cara untuk benar-benar membatasi akses.

4. **Session disimpan di localStorage**: Token session dapat dipalsui karena tidak diverifikasi server.

5. **Tidak ada proteksi CSRF/XSS**: Meskipun escaping HTML dasar diterapkan pada beberapa tempat, ini bukan pengganti sanitasi server-side.

6. **Data tidak sinkron antar pengguna**: Setiap admin hanya mengubah data di browser mereka sendiri. Tidak ada mekanisme untuk berbagi perubahan.

### Untuk penggunaan produksi:

- Implementasikan backend dengan autentikasi yang aman (JWT, OAuth, session cookie HTTP-only).
- Simpan data di database server-side (PostgreSQL, MySQL, Firebase, Supabase).
- Terapkan HTTPS dengan HSTS.
- Gunakan Content Security Policy (CSP).
- Lakukan audit keamanan dan penetration testing.
- Pisahkan aplikasi admin ke subdomain yang terproteksi.

**Anda bertanggung jawab penuh atas konsekuensi penggunaan sistem ini di luar konteks demonstrasi.**

---

## Lisensi & Kredit

- Proyek ini dibuat untuk **CV. AKB** sebagai template demonstrasi.
- Three.js: [MIT License](https://github.com/mrdoob/three.js/blob/master/LICENSE)
- Font Inter & Playfair Display: Google Fonts (Open Font License)
- Gambar: dihasilkan secara prosedural untuk demonstrasi — silakan ganti dengan foto profesional CV. AKB yang sebenarnya.

---

&copy; 2024 CV. AKB. Semua hak cipta dilindungi.
