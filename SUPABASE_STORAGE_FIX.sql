-- BalmonWeb: perbaikan idempoten Supabase Storage untuk laporan kinerja.
-- Jalankan setelah migration 004_full_integration_fix.sql.
-- Bucket tetap PRIVATE; akses publik dilakukan melalui signed URL dengan RLS.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'laporan-kinerja',
  'laporan-kinerja',
  false,
  52428800,
  ARRAY[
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
)
ON CONFLICT (id) DO UPDATE
SET
  name = EXCLUDED.name,
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Publik baca file laporan published" ON storage.objects;
CREATE POLICY "Publik baca file laporan published"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'laporan-kinerja'
    AND EXISTS (
      SELECT 1
      FROM public.laporan_kinerja lk
      WHERE lk.status_publikasi = 'published'
        AND (lk.storage_path = name OR lk.cover_storage_path = name)
    )
  );
