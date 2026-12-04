# Panduan Penggantian Aset Gambar & Logo Resmi

Folder ini disiapkan untuk menyimpan seluruh aset visual resmi **Balai Monitoring Spektrum Frekuensi Radio dan Infrastruktur Digital Kelas II Padang**.

Saat ini seluruh gambar menggunakan **placeholder vektor (.svg)** agar tata letak website dapat berjalan dan diuji dengan rapi tanpa menggunakan logo atau foto instansi lain.

## Daftar File yang Perlu Diganti dengan Foto / Logo Asli

1. **Logo Resmi Instansi**
   - Lokasi placeholder: `assets/images/logo/logo-placeholder.svg`
   - Cara ganti: Simpan logo resmi (format PNG transparan atau SVG) di `assets/images/logo/`, lalu perbarui nilai `SITE_CONFIG.logoPath` di `assets/js/data.js`.

2. **Foto Gedung Kantor & Banner Beranda (`assets/images/hero/`)**
   - `gedung-balmon-padang.svg` -> Foto eksterior Gedung Kantor Balmon Kelas II Padang (rasio disarankan 16:9, minimal lebar 1600px).
   - `banner-monitoring.svg` -> Foto kegiatan monitoring spektrum frekuensi radio di lapangan.
   - `banner-unar.svg` -> Foto pelaksanaan Ujian Negara Amatir Radio (UNAR) / pelayanan publik.

3. **Foto Bagian Tentang Kami (`assets/images/tentang/`)**
   - `kegiatan-kantor.svg` -> Foto gedung kantor atau kegiatan pelayanan/pegawai Balmon Padang (rasio 4:3).

4. **Thumbnail Berita (`assets/images/berita/`)**
   - `berita-1.svg`, `berita-2.svg`, `berita-3.svg` -> Foto dokumentasi berita terkait (rasio 16:10).

5. **Galeri Kegiatan (`assets/images/galeri/`)**
   - `galeri-1.svg` s.d. `galeri-6.svg` -> Foto monitoring, pengukuran perangkat telekomunikasi, sosialisasi, dan kegiatan pegawai.

6. **Cover & File PDF Laporan Kinerja (`assets/images/laporan/` & `assets/docs/`)**
   - `cover-lakip-2025.svg`, `cover-lakip-2024.svg`, `cover-lakip-2023.svg` -> Cover laporan kinerja tahunan.
   - Simpan file PDF resmi di `assets/docs/` dan perbarui field `pdfUrl` di `assets/js/data.js`.

7. **Foto Pejabat dan Pegawai (`assets/images/pegawai/`)**
   - `kepala-balmon.jpg` -> Foto Kepala Balmon SFRID Kelas II Padang.
   - `kasubbag-tu.jpg` -> Foto Kepala Subbagian Tata Usaha.
   - `ketua-tim-sarpras.jpg` -> Foto Ketua Tim Sarana dan Prasarana Monitoring Layanan.
   - `ketua-tim-kualitas-layanan.jpg` -> Foto Ketua Tim Bidang Kualitas Layanan Infrastruktur Digital.
   - `ketua-tim-monitoring-penertiban.jpg` -> Foto Ketua Tim Monitoring dan Penertiban.
