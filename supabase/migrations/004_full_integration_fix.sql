-- ============================================================================
-- SUPABASE POSTGRESQL MIGRATION 004 — INTEGRASI PENUH PORTAL ADMIN & PUBLIK
-- Jalankan di: Supabase Dashboard -> SQL Editor -> New query -> Run
-- Bersifat idempoten dan aman (tanpa DROP TABLE / TRUNCATE / hapus data).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PASTIKAN GRANT HAK AKSES SCHEMA, TABEL, VIEW, & SEQUENCE TERPENUHI
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

GRANT SELECT ON
  public.laporan_kinerja,
  public.publikasi_laporan,
  public.konten_berita,
  public.galeri_kegiatan,
  public.regulasi_dokumen,
  public.faq_layanan,
  public.pengaturan_situs
TO anon;

-- Pengunjung publik hanya boleh INSERT pengaduan baru (tidak bisa SELECT/UPDATE/DELETE)
GRANT INSERT ON public.pengaduan TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.laporan_kinerja,
  public.pengaduan,
  public.konten_berita,
  public.galeri_kegiatan,
  public.regulasi_dokumen,
  public.faq_layanan,
  public.pengaturan_situs
TO authenticated;

GRANT SELECT ON
  public.admin_profiles,
  public.audit_logs,
  public.publikasi_laporan
TO authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. PASTIKAN KOLOM METADATA LAPORAN KINERJA & VIEW PUBLIK LENGKAP
-- ----------------------------------------------------------------------------
ALTER TABLE public.laporan_kinerja
  ADD COLUMN IF NOT EXISTS periode text NOT NULL DEFAULT 'Tahunan',
  ADD COLUMN IF NOT EXISTS kategori text NOT NULL DEFAULT 'Laporan Kinerja',
  ADD COLUMN IF NOT EXISTS storage_bucket text NOT NULL DEFAULT 'laporan-kinerja',
  ADD COLUMN IF NOT EXISTS file_url text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_laporan_kategori
  ON public.laporan_kinerja (kategori);

CREATE INDEX IF NOT EXISTS idx_laporan_periode
  ON public.laporan_kinerja (periode);

DROP VIEW IF EXISTS public.publikasi_laporan;
CREATE OR REPLACE VIEW public.publikasi_laporan
WITH (security_invoker = true) AS
SELECT
  id,
  judul_laporan,
  tahun_laporan,
  periode,
  kategori,
  deskripsi,
  nama_file_asli,
  mime_type,
  ukuran_file,
  status_publikasi,
  storage_bucket,
  storage_path,
  file_url,
  cover_storage_path,
  cover_aspect_ratio,
  cover_fallback,
  created_at,
  updated_at
FROM public.laporan_kinerja
WHERE status_publikasi = 'published';

GRANT SELECT ON public.publikasi_laporan TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. PENGADUAN & KONTAK: KOLOM TELEPON OPSIONAL + POLICY INSERT ANON AMAN
-- ----------------------------------------------------------------------------
ALTER TABLE public.pengaduan
  ADD COLUMN IF NOT EXISTS telepon text,
  ADD COLUMN IF NOT EXISTS catatan_admin text NOT NULL DEFAULT '';

DROP POLICY IF EXISTS "Publik kirim pengaduan baru" ON public.pengaduan;
CREATE POLICY "Publik kirim pengaduan baru"
  ON public.pengaduan
  FOR INSERT
  TO anon
  WITH CHECK (
    status_pengaduan = 'Baru'
    AND email_terkirim = false
    AND COALESCE(catatan_admin, '') = ''
  );

-- ----------------------------------------------------------------------------
-- 4. KONFIGURASI BUCKET STORAGE 'laporan-kinerja' (MAKS 50 MB)
-- ----------------------------------------------------------------------------
UPDATE storage.buckets
SET
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip',
    'application/x-zip-compressed',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
WHERE id = 'laporan-kinerja';

-- ----------------------------------------------------------------------------
-- 5. KONFIGURASI WHATSAPP RESMI PADA PENGATURAN SITUS (JIKA MASIH KOSONG)
-- ----------------------------------------------------------------------------
INSERT INTO public.pengaturan_situs (key, label, value, description, is_public)
VALUES (
  'whatsapp_number',
  'Nomor WhatsApp Resmi',
  '6285335477338',
  'Nomor WhatsApp resmi layanan informasi Balai Monitor SFRID Kelas II Padang (format 628...).',
  true
)
ON CONFLICT (key) DO UPDATE
SET value = CASE
  WHEN COALESCE(trim(public.pengaturan_situs.value), '') = '' THEN EXCLUDED.value
  ELSE public.pengaturan_situs.value
END;

-- ----------------------------------------------------------------------------
-- 6. SEED 14 REGULASI TERVERIFIKASI (IDEMPOTEN, TIDAK MENIMPA DATA ADMIN)
-- ----------------------------------------------------------------------------
ALTER TABLE public.regulasi_dokumen
  DROP CONSTRAINT IF EXISTS regulasi_dokumen_judul_check;
ALTER TABLE public.regulasi_dokumen
  ADD CONSTRAINT regulasi_dokumen_judul_check CHECK (char_length(trim(judul)) BETWEEN 3 AND 500);

INSERT INTO public.regulasi_dokumen (id, judul, kategori, tahun, ringkasan, tautan_dokumen, status_publikasi, urutan)
VALUES
  ('reg-uu-36-1999', 'Undang-Undang Nomor 36 Tahun 1999 tentang Telekomunikasi', 'Undang-Undang', 1999, '[Status: Berlaku — sebagian diubah melalui UU No. 6 Tahun 2023] Payung hukum utama penyelenggaraan telekomunikasi di Indonesia, mencakup pengelolaan, penggunaan, pengawasan, dan pengendalian spektrum frekuensi radio serta orbit satelit.', 'https://jdih.komdigi.go.id/', 'published', 1),
  ('reg-uu-17-2003', 'Undang-Undang Nomor 17 Tahun 2003 tentang Keuangan Negara', 'Undang-Undang', 2003, '[Status: Berlaku] Pedoman pengelolaan keuangan negara, penyusunan anggaran, dan pertanggungjawaban pelaksanaan APBN pada satuan kerja unit pelaksana teknis pemerintah.', 'https://peraturan.go.id/', 'published', 2),
  ('reg-uu-11-2020', 'Undang-Undang Nomor 11 Tahun 2020 tentang Cipta Kerja (Dicabut oleh UU Nomor 6 Tahun 2023)', 'Undang-Undang', 2020, '[Status: Dicabut oleh Perppu No. 2 Tahun 2022 jo. UU No. 6 Tahun 2023] Ketentuan perubahan di sektor pos, telekomunikasi, dan penyiaran termasuk perizinan berusaha berbasis risiko dan tata kelola spektrum frekuensi radio kini mengacu pada UU Nomor 6 Tahun 2023.', 'https://peraturan.go.id/', 'published', 3),
  ('reg-pp-46-2021', 'Peraturan Pemerintah Nomor 46 Tahun 2021 tentang Pos, Telekomunikasi, dan Penyiaran', 'Peraturan Pemerintah', 2021, '[Status: Berlaku] Peraturan pelaksana yang mengatur penyelenggaraan pos, telekomunikasi, dan penyiaran, termasuk pemanfaatan spektrum frekuensi radio, standar perangkat telekomunikasi, serta pengawasan dan pengendaliannya.', 'https://jdih.komdigi.go.id/', 'published', 4),
  ('reg-pp-43-2023', 'Peraturan Pemerintah Nomor 43 Tahun 2023 tentang Jenis dan Tarif atas Jenis Penerimaan Negara Bukan Pajak yang Berlaku pada Kementerian Komunikasi dan Informatika', 'Peraturan Pemerintah', 2023, '[Status: Berlaku — mencabut PP No. 80 Tahun 2015] Mengatur jenis dan tarif PNBP di lingkungan kementerian, termasuk Biaya Hak Penggunaan (BHP) spektrum frekuensi radio, sertifikasi/pengujian perangkat, serta denda administratif.', 'https://jdih.komdigi.go.id/', 'published', 5),
  ('reg-pm-2-2011', 'Peraturan Menteri Komunikasi dan Informatika Nomor 2/PER/M.KOMINFO/03/2011 tentang Sertifikasi Radio Elektronika dan Operator Radio', 'Peraturan Menteri', 2011, '[Status: Berlaku] Mengatur persyaratan teknis, tata cara ujian, dan penerbitan sertifikat radio elektronika serta sertifikat operator radio.', 'https://jdih.komdigi.go.id/', 'published', 6),
  ('reg-pm-17-2018', 'Peraturan Menteri Komunikasi dan Informatika Nomor 17 Tahun 2018 tentang Kegiatan Amatir Radio dan Komunikasi Radio Antar Penduduk', 'Peraturan Menteri', 2018, '[Status: Berlaku] Mengatur penyelenggaraan kegiatan amatir radio, komunikasi radio antar penduduk (KRAP), pelaksanaan Ujian Negara Amatir Radio (UNAR), serta penerbitan IAR dan IKRAP.', 'https://jdih.komdigi.go.id/', 'published', 7),
  ('reg-pm-7-2021', 'Peraturan Menteri Komunikasi dan Informatika Nomor 7 Tahun 2021 tentang Penggunaan Spektrum Frekuensi Radio', 'Peraturan Menteri', 2021, '[Status: Berlaku — sebagian ketentuan Bab VIII dicabut oleh Permenkominfo No. 9 Tahun 2023] Mengatur tata cara perizinan penggunaan spektrum frekuensi radio (ISR dan izin pita), perpanjangan, perubahan data teknis, serta kewajiban pemegang izin.', 'https://jdih.komdigi.go.id/', 'published', 8),
  ('reg-pm-1-2025', 'Peraturan Menteri Komunikasi dan Digital Nomor 1 Tahun 2025 tentang Organisasi dan Tata Kerja Kementerian Komunikasi dan Digital', 'Peraturan Menteri', 2025, '[Status: Berlaku — mencabut Permenkominfo No. 12 Tahun 2021] Menetapkan struktur organisasi dan tata kerja Kementerian Komunikasi dan Digital, termasuk Direktorat Jenderal Infrastruktur Digital (DJID) sebagai unit pembina teknis Balai Monitor SFRID.', 'https://jdih.komdigi.go.id/', 'published', 9),
  ('reg-pedoman-6-2017', 'Pedoman Menteri Komunikasi dan Informatika Nomor 6 Tahun 2017 tentang Manajemen Risiko di Lingkungan Kementerian Komunikasi dan Informatika', 'Pedoman Menteri', 2017, '[Status: Berlaku] Acuan penerapan manajemen risiko pada satuan kerja di lingkungan kementerian guna mendukung pencapaian sasaran organisasi dan Sistem Pengendalian Intern Pemerintah (SPIP).', 'https://jdih.komdigi.go.id/', 'published', 10),
  ('reg-perdirjen-4-2018', 'Peraturan Direktur Jenderal Sumber Daya dan Perangkat Pos dan Informatika Nomor 4 Tahun 2018 tentang Manajemen Penegakan Hukum untuk Penyidik Pegawai Negeri Sipil di Lingkungan Direktorat Jenderal Sumber Daya dan Perangkat Pos dan Informatika', 'Peraturan Dirjen', 2018, '[Status: Berlaku] Pedoman tata kelola dan manajemen penegakan hukum bagi Penyidik Pegawai Negeri Sipil (PPNS) dalam penanganan pelanggaran penggunaan spektrum frekuensi radio dan perangkat telekomunikasi.', 'https://jdih.komdigi.go.id/', 'published', 11),
  ('reg-perdirjen-6-2020', 'Peraturan Direktur Jenderal Sumber Daya dan Perangkat Pos dan Informatika Nomor 6 Tahun 2020 tentang Monitoring dan Penanganan Gangguan Spektrum Frekuensi Radio', 'Peraturan Dirjen', 2020, '[Status: Berlaku] Pedoman teknis pelaksanaan monitoring spektrum, deteksi sumber pancaran, pengukuran parameter teknis, serta prosedur dan skala prioritas penanganan pengaduan gangguan frekuensi radio.', 'https://jdih.komdigi.go.id/', 'published', 12),
  ('reg-perdirjen-3-2024', 'Peraturan Direktur Jenderal Sumber Daya dan Perangkat Pos dan Informatika Nomor 3 Tahun 2024 tentang Tata Cara Pembinaan, Pengawasan, dan Pengenaan Sanksi Terhadap Pelanggaran Penggunaan Spektrum Frekuensi Radio dan Alat Telekomunikasi dan/atau Perangkat Telekomunikasi', 'Peraturan Dirjen', 2024, '[Status: Berlaku] Mengatur mekanisme pembinaan, pengawasan lapangan, penertiban, serta pengenaan sanksi administratif atas pelanggaran penggunaan spektrum frekuensi radio dan alat/perangkat telekomunikasi.', 'https://jdih.komdigi.go.id/', 'published', 13),
  ('reg-pm-11-2026', 'Peraturan Menteri Komunikasi dan Digital Nomor 11 Tahun 2026 tentang Organisasi dan Tata Kerja Unit Pelaksana Teknis Bidang Monitor Spektrum Frekuensi Radio dan Infrastruktur Digital', 'Peraturan Menteri', 2026, '[Status: Berlaku — mencabut Permenkominfo No. 1 Tahun 2022] Menetapkan kedudukan, tugas, fungsi, susunan organisasi, dan wilayah kerja Unit Pelaksana Teknis Balai Monitor SFRID di bawah Direktorat Jenderal Infrastruktur Digital.', 'https://jdih.komdigi.go.id/', 'published', 14)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6B. PULIHKAN PATH FOTO GALERI ASLI (.JPG/.JPEG) JIKA MASIH MENGGUNAKAN PLACEHOLDER .SVG
-- ----------------------------------------------------------------------------
UPDATE public.galeri_kegiatan
SET gambar_url = CASE id
  WHEN 'galeri-1' THEN 'assets/images/galeri/galeri-1-monitoring.jpg'
  WHEN 'galeri-2' THEN 'assets/images/galeri/galeri-2-pengukuran.jpg'
  WHEN 'galeri-3' THEN 'assets/images/galeri/galeri-3-sosialisasi.jpg'
  WHEN 'galeri-4' THEN 'assets/images/galeri/galeri-4-kegiatan-pegawai.jpg'
  WHEN 'galeri-5' THEN 'assets/images/galeri/galeri-5-infrastruktur.jpg'
  WHEN 'galeri-6' THEN 'assets/images/hero/banner-unar.jpeg'
  ELSE gambar_url
END
WHERE id IN ('galeri-1', 'galeri-2', 'galeri-3', 'galeri-4', 'galeri-5', 'galeri-6')
  AND COALESCE(gambar_storage_path, '') = ''
  AND gambar_url LIKE 'assets/images/galeri/galeri-%.svg';

-- ----------------------------------------------------------------------------
-- 7. AKTIFKAN SUPABASE REALTIME SECARA AMAN (IDEMPOTEN)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.laporan_kinerja;
EXCEPTION WHEN duplicate_object THEN NULL; WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.pengaduan;
EXCEPTION WHEN duplicate_object THEN NULL; WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.regulasi_dokumen;
EXCEPTION WHEN duplicate_object THEN NULL; WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.pengaturan_situs;
EXCEPTION WHEN duplicate_object THEN NULL; WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.konten_berita;
EXCEPTION WHEN duplicate_object THEN NULL; WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.galeri_kegiatan;
EXCEPTION WHEN duplicate_object THEN NULL; WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.faq_layanan;
EXCEPTION WHEN duplicate_object THEN NULL; WHEN OTHERS THEN NULL;
END $$;
