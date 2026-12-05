-- ============================================================================
-- SUPABASE POSTGRESQL MIGRATION — BALAI MONITOR SFRID KELAS II PADANG
-- Jalankan seluruh isi file ini pada:
-- Supabase Dashboard -> SQL Editor -> New query -> Run
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABEL IDENTITAS & ROLE ADMINISTRATOR (Terhubung ke auth.users)
--    Tidak ada akses INSERT/UPDATE/DELETE dari client/publik.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);

ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;

-- Fungsi aman untuk memeriksa apakah pengguna saat ini adalah administrator aktif
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND role IN ('admin', 'super_admin')
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO anon, authenticated;

DROP POLICY IF EXISTS "Admin dapat membaca profil administrator" ON public.admin_profiles;
CREATE POLICY "Admin dapat membaca profil administrator"
  ON public.admin_profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_active_admin());

-- ----------------------------------------------------------------------------
-- 2. TABEL LAPORAN KINERJA (Metadata Dokumen & Status Publikasi)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.laporan_kinerja (
  id text PRIMARY KEY DEFAULT ('rep-' || gen_random_uuid()::text),
  judul_laporan text NOT NULL CHECK (char_length(trim(judul_laporan)) BETWEEN 3 AND 250),
  tahun_laporan integer NOT NULL CHECK (tahun_laporan BETWEEN 1990 AND 2100),
  deskripsi text NOT NULL DEFAULT '' CHECK (char_length(deskripsi) <= 1000),
  nama_file_asli text NOT NULL,
  nama_file_storage text NOT NULL,
  storage_path text NOT NULL,
  mime_type text NOT NULL DEFAULT 'application/pdf',
  ukuran_file bigint NOT NULL CHECK (ukuran_file > 0),
  status_publikasi text NOT NULL DEFAULT 'draft' CHECK (status_publikasi IN ('draft', 'published')),
  uploaded_by uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  uploaded_by_username text NOT NULL DEFAULT '',
  cover_storage_path text NOT NULL DEFAULT '',
  cover_aspect_ratio text NOT NULL DEFAULT '3 / 4',
  cover_fallback boolean NOT NULL DEFAULT false,
  file_sha256 text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_laporan_unique_title_year
  ON public.laporan_kinerja (lower(judul_laporan), tahun_laporan);
CREATE INDEX IF NOT EXISTS idx_laporan_tahun
  ON public.laporan_kinerja (tahun_laporan DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_laporan_status
  ON public.laporan_kinerja (status_publikasi);
CREATE INDEX IF NOT EXISTS idx_laporan_status_tahun
  ON public.laporan_kinerja (status_publikasi, tahun_laporan DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_laporan_uploaded_by
  ON public.laporan_kinerja (uploaded_by);

ALTER TABLE public.laporan_kinerja ENABLE ROW LEVEL SECURITY;

-- Kebijakan RLS laporan_kinerja:
-- 1. Pengunjung umum (anon) hanya dapat membaca laporan berstatus 'published'
DROP POLICY IF EXISTS "Publik hanya membaca laporan published" ON public.laporan_kinerja;
CREATE POLICY "Publik hanya membaca laporan published"
  ON public.laporan_kinerja
  FOR SELECT
  TO anon, authenticated
  USING (status_publikasi = 'published');

-- 2. Administrator aktif dapat membaca seluruh laporan (termasuk draft)
DROP POLICY IF EXISTS "Admin membaca semua laporan" ON public.laporan_kinerja;
CREATE POLICY "Admin membaca semua laporan"
  ON public.laporan_kinerja
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

-- 3. Hanya administrator aktif yang boleh menambah, mengubah, dan menghapus laporan
DROP POLICY IF EXISTS "Admin menambah laporan" ON public.laporan_kinerja;
CREATE POLICY "Admin menambah laporan"
  ON public.laporan_kinerja
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin mengubah laporan" ON public.laporan_kinerja;
CREATE POLICY "Admin mengubah laporan"
  ON public.laporan_kinerja
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin menghapus laporan" ON public.laporan_kinerja;
CREATE POLICY "Admin menghapus laporan"
  ON public.laporan_kinerja
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());

-- View publik aman untuk informasi publikasi
DROP VIEW IF EXISTS public.publikasi_laporan;
CREATE OR REPLACE VIEW public.publikasi_laporan
WITH (security_invoker = true) AS
SELECT
  id,
  judul_laporan,
  tahun_laporan,
  deskripsi,
  nama_file_asli,
  mime_type,
  ukuran_file,
  status_publikasi,
  storage_path,
  cover_storage_path,
  cover_aspect_ratio,
  cover_fallback,
  created_at,
  updated_at
FROM public.laporan_kinerja
WHERE status_publikasi = 'published';

GRANT SELECT ON public.publikasi_laporan TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. TABEL AUDIT LOGS (Append-Only melalui Trigger & RPC Aman)
--    Tidak ada akses INSERT/UPDATE/DELETE langsung dari frontend.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  admin_id uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  admin_username text NOT NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  target_title text,
  details text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON public.audit_logs (created_at DESC);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin membaca audit logs" ON public.audit_logs;
CREATE POLICY "Admin membaca audit logs"
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

-- Trigger otomatis mengisi uploaded_by & updated_at pada laporan_kinerja
CREATE OR REPLACE FUNCTION public.handle_laporan_before_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.uploaded_by IS NULL THEN
      NEW.uploaded_by := auth.uid();
    END IF;
    IF coalesce(NEW.uploaded_by_username, '') = '' AND NEW.uploaded_by IS NOT NULL THEN
      SELECT username INTO v_username FROM public.admin_profiles WHERE id = NEW.uploaded_by;
      NEW.uploaded_by_username := coalesce(v_username, '');
    END IF;
    NEW.created_at := coalesce(NEW.created_at, now());
    NEW.updated_at := now();
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_laporan_before_write ON public.laporan_kinerja;
CREATE TRIGGER trg_laporan_before_write
  BEFORE INSERT OR UPDATE ON public.laporan_kinerja
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_laporan_before_write();

-- Trigger otomatis mencatat setiap mutasi laporan_kinerja ke audit_logs
CREATE OR REPLACE FUNCTION public.handle_laporan_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_username text := 'system';
  v_action text;
  v_details text;
BEGIN
  IF v_uid IS NOT NULL THEN
    SELECT username INTO v_username FROM public.admin_profiles WHERE id = v_uid;
  ELSIF TG_OP = 'DELETE' AND coalesce(OLD.uploaded_by_username, '') <> '' THEN
    v_username := OLD.uploaded_by_username;
  ELSIF TG_OP <> 'DELETE' AND coalesce(NEW.uploaded_by_username, '') <> '' THEN
    v_username := NEW.uploaded_by_username;
  END IF;
  v_username := coalesce(v_username, 'admin');

  IF TG_OP = 'INSERT' THEN
    v_action := 'CREATE_REPORT';
    v_details := format('Unggah laporan baru tahun %s (%s, %s bytes, status: %s).',
      NEW.tahun_laporan, NEW.nama_file_asli, NEW.ukuran_file, NEW.status_publikasi);
    INSERT INTO public.audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details)
    VALUES (v_uid, v_username, v_action, 'report', NEW.id, NEW.judul_laporan, v_details);
    RETURN NEW;

  ELSIF TG_OP = 'UPDATE' THEN
    -- Hindari log ganda saat insert internal draft -> published dalam milidetik yang sama
    IF OLD.status_publikasi = 'draft' AND NEW.status_publikasi = 'published'
       AND NEW.created_at = OLD.created_at AND (now() - OLD.created_at) < interval '5 seconds' THEN
      UPDATE public.audit_logs
      SET details = format('Unggah laporan baru tahun %s (%s, %s bytes, status: %s).',
        NEW.tahun_laporan, NEW.nama_file_asli, NEW.ukuran_file, NEW.status_publikasi)
      WHERE id = (
        SELECT id FROM public.audit_logs
        WHERE target_id = NEW.id AND action = 'CREATE_REPORT'
        ORDER BY id DESC LIMIT 1
      );
      RETURN NEW;
    END IF;

    IF NEW.file_sha256 IS DISTINCT FROM OLD.file_sha256 THEN
      v_action := 'REPLACE_PDF';
      v_details := format('Memperbarui metadata & mengganti file PDF (%s).', NEW.nama_file_asli);
    ELSE
      v_action := 'UPDATE_REPORT';
      v_details := format('Memperbarui metadata laporan (Tahun %s, status: %s).', NEW.tahun_laporan, NEW.status_publikasi);
    END IF;

    INSERT INTO public.audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details)
    VALUES (v_uid, v_username, v_action, 'report', NEW.id, NEW.judul_laporan, v_details);
    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'DELETE_REPORT';
    v_details := format('Menghapus laporan tahun %s (%s).', OLD.tahun_laporan, OLD.nama_file_asli);
    INSERT INTO public.audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details)
    VALUES (v_uid, v_username, v_action, 'report', OLD.id, OLD.judul_laporan, v_details);
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_laporan_audit ON public.laporan_kinerja;
CREATE TRIGGER trg_laporan_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.laporan_kinerja
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_laporan_audit();

-- RPC aman untuk mencatat login & logout administrator terverifikasi
CREATE OR REPLACE FUNCTION public.record_admin_auth_event(p_action text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_username text;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_action NOT IN ('LOGIN_SUCCESS', 'LOGOUT') THEN
    RAISE EXCEPTION 'Invalid action';
  END IF;

  SELECT username INTO v_username FROM public.admin_profiles WHERE id = v_uid;

  IF p_action = 'LOGIN_SUCCESS' THEN
    UPDATE public.admin_profiles SET last_login_at = now() WHERE id = v_uid;
  END IF;

  INSERT INTO public.audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details)
  VALUES (
    v_uid,
    coalesce(v_username, 'admin'),
    p_action,
    'session',
    v_uid::text,
    coalesce(v_username, 'admin'),
    CASE WHEN p_action = 'LOGIN_SUCCESS'
      THEN 'Login administrator berhasil melalui Supabase Auth.'
      ELSE 'Administrator melakukan logout.'
    END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_admin_auth_event(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_admin_auth_event(text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. TABEL PENGADUAN (Migrasi dari MySQL db_balmon.pengaduan)
--    Ditulis secara aman melalui Edge Function contact-submit (service_role).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pengaduan (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama text NOT NULL CHECK (char_length(trim(nama)) BETWEEN 2 AND 120),
  instansi text,
  email text NOT NULL CHECK (char_length(trim(email)) <= 160),
  topik text NOT NULL,
  pesan text CHECK (pesan IS NULL OR char_length(pesan) <= 3000),
  tanggal_pengaduan timestamptz NOT NULL DEFAULT now(),
  status_pengaduan text NOT NULL DEFAULT 'Baru' CHECK (status_pengaduan IN ('Baru', 'Diproses', 'Selesai')),
  email_terkirim boolean NOT NULL DEFAULT false,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pengaduan_status ON public.pengaduan (status_pengaduan);
CREATE INDEX IF NOT EXISTS idx_pengaduan_tanggal ON public.pengaduan (tanggal_pengaduan DESC);

ALTER TABLE public.pengaduan ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin membaca pengaduan" ON public.pengaduan;
CREATE POLICY "Admin membaca pengaduan"
  ON public.pengaduan
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "Admin memperbarui status pengaduan" ON public.pengaduan;
CREATE POLICY "Admin memperbarui status pengaduan"
  ON public.pengaduan
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- ----------------------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKET 'laporan-kinerja' (PRIVAT) & KEBIJAKAN RLS
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'laporan-kinerja',
  'laporan-kinerja',
  false,
  20971520, -- 20 MB per file
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png'];

-- Kebijakan Storage RLS pada storage.objects:
-- 1. Publik (anon) hanya boleh membaca file PDF/cover dari laporan berstatus 'published'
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

-- 2. Administrator aktif boleh membaca seluruh file di bucket (termasuk draft)
DROP POLICY IF EXISTS "Admin baca semua file laporan" ON storage.objects;
CREATE POLICY "Admin baca semua file laporan"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'laporan-kinerja'
    AND public.is_active_admin()
  );

-- 3. Hanya administrator aktif yang boleh mengunggah, memperbarui, dan menghapus file
DROP POLICY IF EXISTS "Admin upload file laporan" ON storage.objects;
CREATE POLICY "Admin upload file laporan"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'laporan-kinerja'
    AND public.is_active_admin()
  );

DROP POLICY IF EXISTS "Admin update file laporan" ON storage.objects;
CREATE POLICY "Admin update file laporan"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'laporan-kinerja'
    AND public.is_active_admin()
  )
  WITH CHECK (
    bucket_id = 'laporan-kinerja'
    AND public.is_active_admin()
  );

DROP POLICY IF EXISTS "Admin hapus file laporan" ON storage.objects;
CREATE POLICY "Admin hapus file laporan"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'laporan-kinerja'
    AND public.is_active_admin()
  );
