-- ============================================================================
-- SUPABASE POSTGRESQL MIGRATION 003 — UPGRADE LAPORAN KINERJA & GRANTS
-- Jalankan setelah 001_initial_schema.sql dan 002_admin_cms_and_rbac.sql pada:
-- Supabase Dashboard -> SQL Editor -> New query -> Run
-- Bersifat idempoten (aman dijalankan ulang).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PASTIKAN GRANT HAK AKSES SCHEMA & TABEL TERPENUHI UNTUK ANON, AUTHENTICATED, SERVICE_ROLE
--    (RLS tetap menjadi penegak otorisasi baris data di PostgreSQL)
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

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. PENAMBAHAN KOLOM METADATA LAPORAN KINERJA (PERIODE, KATEGORI, BUCKET, URL)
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

-- Perbarui view publik aman agar menyertakan periode, kategori, storage_bucket, file_url
-- Tetap tidak mengekspos uploaded_by, uploaded_by_username, atau file_sha256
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
-- 3. KONFIGURASI BUCKET STORAGE 'laporan-kinerja' (MAKS 50 MB & MIME DOKUMEN RESMI)
--    Tidak mengubah status public/private bucket yang sudah dikonfigurasi di proyek.
-- ----------------------------------------------------------------------------
UPDATE storage.buckets
SET
  file_size_limit = 52428800, -- 50 MB per file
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

-- Aktifkan Supabase Realtime untuk tabel laporan_kinerja secara aman (idempoten)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.laporan_kinerja;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN OTHERS THEN NULL;
END $$;
