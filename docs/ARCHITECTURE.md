# Arsitektur & Alur Kerja Aplikasi — BalmonWeb (Balai Monitor SFRID Kelas II Padang)

Dokumen ini merupakan hasil audit dan rancangan arsitektur resmi proyek **BalmonWeb** untuk pengembangan lanjutan yang aman, terstruktur, dan siap produksi menggunakan **Supabase (PostgreSQL, Auth, Storage, Edge Functions)**.

---

## 1. Struktur Direktori Proyek

```text
BalmonWeb/
├── index.html                  # Halaman Beranda publik
├── profil.html                 # Profil Instansi, Struktur Organisasi, Peta Wilayah Kerja (19 Kab/Kota)
├── layanan.html                # Daftar Layanan Publik, Persyaratan, Prosedur, FAQ
├── publikasi.html              # Hub Publikasi (Berita/IG, Galeri, Laporan Kinerja PDF, Regulasi)
├── berita-detail.html          # Detail artikel berita / informasi
├── kontak.html                 # Informasi kontak & Formulir Pengaduan/Konsultasi
├── admin/
│   ├── login.html              # Halaman login administrator (Supabase Auth)
│   └── dashboard.html          # Dashboard administrator lengkap (KPI, Grafik, CRUD, RBAC, Pengaturan)
├── assets/
│   ├── css/                    # tokens.css, base.css, layout.css, pages.css, admin.css
│   ├── images/                 # Aset gambar resmi (hero, galeri, logo, pegawai, tentang, laporan)
│   └── js/
│       ├── supabase-config.js  # Konfigurasi publik Supabase (URL & anon key; disuntikkan saat build/server)
│       ├── supabase-client.js  # Inisialisasi client Supabase, validator file PDF/gambar, helper sesi & storage
│       ├── data.js             # Konfigurasi dasar & data referensi statis (fallback/awal)
│       ├── main.js             # Header, footer, navigasi, pencarian global, aksesibilitas, modal
│       ├── home.js             # Slider hero, layanan beranda, galeri & laporan beranda
│       ├── pages.js            # Script profil (Leaflet map), layanan, & form kontak
│       ├── publikasi.js        # Tab publikasi & detail berita
│       ├── reports-store.js    # Loader read-only laporan kinerja published
│       ├── faq.js              # Komponen FAQ accordion & filter kategori
│       ├── instagram-feed.js   # Integrasi Instagram resmi (@balmonsfrid_padang)
│       ├── admin-login.js      # Autentikasi login admin via Supabase Auth + verifikasi admin_profiles
│       └── admin-dashboard.js  # Logika penuh dashboard administrator
├── backend/
│   ├── supabase.js             # Client REST/Auth/Storage Supabase untuk server Node.js (service_role di server)
│   ├── mailer.js               # Pengirim email SMTP Node.js (opsional fallback lokal)
│   ├── security.js             # Utilitas validasi MIME/magic-bytes, multipart, & rate-limit
│   └── db.js                   # [LEGACY] Lapisan SQLite lama (tidak dipakai oleh server utama pasca-migrasi)
├── server.js                   # Server Node.js terintegrasi Supabase (menajikan web + API aman)
├── supabase/
│   ├── config.toml             # Konfigurasi Edge Functions Supabase
│   ├── migrations/
│   │   ├── 001_initial_schema.sql      # Skema awal (admin_profiles, laporan_kinerja, audit_logs, pengaduan, storage)
│   │   └── 002_admin_cms_and_rbac.sql  # RBAC lanjutan, CMS konten, pengaturan situs, bucket media-publik, analitik
│   └── functions/
│       ├── contact-submit/index.ts     # Edge Function simpan pengaduan + notifikasi Resend
│       ├── laporan-file/index.ts       # Edge Function proxy aman file PDF & cover laporan
│       └── admin-users/index.ts        # Edge Function manajemen pengguna admin (khusus super_admin)
├── scripts/
│   ├── migrate-sqlite-to-supabase.js   # Migrasi data dari SQLite lokal ke Supabase Cloud
│   ├── verify-project.js               # Pengujian otomatis sintaks, link, aset, keamanan, & server
│   ├── create-admin.js                 # [LEGACY] CLI admin SQLite lama
│   ├── backup-reports.js               # [LEGACY] CLI backup SQLite lama
│   └── restore-reports.js              # [LEGACY] CLI restore SQLite lama
├── api/ & config/ & database/          # [LEGACY] Endpoint PHP + MySQL opsional untuk hosting PHP
└── .github/workflows/deploy-pages.yml  # CI/CD GitHub Pages dengan injeksi secret publik Supabase
```

---

## 2. Alur Kerja Utama

### A. Alur Autentikasi & Hak Akses (RBAC)
1. Administrator membuka `admin/login.html` dan masuk menggunakan email & password melalui **Supabase Auth** (`signInWithPassword`).
2. `admin-login.js` memanggil `BalmonSupabase.verifyActiveAdminSession()` yang memverifikasi:
   - Token JWT valid (`auth.getUser()`).
   - Baris di `public.admin_profiles` ada, `is_active = true`, dan `role IN ('admin', 'super_admin')`.
3. Event login dicatat via RPC `record_admin_auth_event('LOGIN_SUCCESS')`.
4. Pada `admin/dashboard.html`, setiap perubahan status sesi (`onAuthStateChange`) dipantau; jika sesi kedaluwarsa atau dicabut, pengguna diarahkan ke `login.html?expired=1`.
5. **Penegakan Role di Backend**:
   - Semua tabel dilindungi **Row Level Security (RLS)** di PostgreSQL.
   - `super_admin` memiliki kewenangan penuh (termasuk Manajemen Pengguna via Edge Function `admin-users` / `/api/admin/users` dan Pengaturan Situs).
   - `admin` dapat mengelola laporan, pengaduan, konten publikasi, audit log, dan profil/password pribadinya sendiri, namun ditolak oleh backend jika mencoba mengakses manajemen pengguna atau pengaturan sistem tingkat atas.

### B. Alur Data Publik
- **Laporan Kinerja**: Diambil dari view `public.publikasi_laporan` (hanya `status_publikasi = 'published'`) dengan signed URL atau Edge Function `laporan-file`. Tidak ada data dummy.
- **Konten Publikasi (Berita, Galeri, Regulasi, FAQ) & Pengaturan Situs**: Diambil dari tabel Supabase (`konten_berita`, `galeri_kegiatan`, `regulasi_dokumen`, `faq_layanan`, `pengaturan_situs`) untuk status `published`, dengan fallback ke nilai referensi awal di `assets/js/data.js` apabila Supabase belum dikonfigurasi pada mode lokal statis.
- **Formulir Kontak & Pengaduan**: Dikirim ke Edge Function `contact-submit` (atau endpoint Node.js `/api/contact` yang juga terhubung ke Supabase `pengaduan`). Data tersimpan di tabel `public.pengaduan` dan dikelola melalui Dashboard Administrator.

### C. Mode Deployment yang Didukung
1. **GitHub Pages + Supabase Cloud (Direkomendasikan untuk produksi statis)**: Frontend statis dibangun oleh `.github/workflows/deploy-pages.yml`, hanya `SUPABASE_URL` dan `SUPABASE_ANON_KEY` yang disuntikkan ke `_site/assets/js/supabase-config.js`. Seluruh backend ditangani oleh Supabase PostgreSQL (RLS), Storage, Auth, dan Edge Functions.
2. **Node.js Server (`server.js`) + Supabase Cloud**: Cocok untuk pengembangan lokal maupun VPS/PaaS Node.js. `server.js` membaca `.env`, menyuntikkan konfigurasi publik ke `/assets/js/supabase-config.js` secara dinamis, dan menyediakan `/api/*` yang terhubung ke Supabase tanpa SQLite.
