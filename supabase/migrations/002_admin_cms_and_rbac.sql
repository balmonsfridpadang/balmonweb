-- ============================================================================
-- SUPABASE POSTGRESQL MIGRATION 002 — RBAC, PENGADUAN, CMS KONTEN & PENGATURAN
-- Jalankan setelah 001_initial_schema.sql pada:
-- Supabase Dashboard -> SQL Editor -> New query -> Run
-- Bersifat idempoten (aman dijalankan ulang).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. FUNGSI RBAC (ROLE-BASED ACCESS CONTROL) & PROFIL ADMIN
-- ----------------------------------------------------------------------------
-- 1. FUNCTION: GET ADMIN ROLE
-- Mengambil role administrator yang sedang login.
-- Hanya administrator aktif yang mendapatkan role.

CREATE OR REPLACE FUNCTION public.get_admin_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT ap.role::text
    FROM public.admin_profiles AS ap
    WHERE ap.id = auth.uid()
      AND ap.is_active = true
    LIMIT 1;
$function$;


-- Batasi hak akses fungsi.
REVOKE ALL ON FUNCTION public.get_admin_role()
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_admin_role()
TO authenticated;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.admin_profiles AS ap
        WHERE ap.id = auth.uid()
          AND ap.is_active = true
          AND ap.role = 'super_admin'
    );
$function$;


-- Batasi hak akses fungsi.
REVOKE ALL ON FUNCTION public.is_super_admin()
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_super_admin()
TO authenticated;

-- Perbarui RPC pencatatan aktivitas autentikasi agar mendukung CHANGE_PASSWORD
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

  IF p_action NOT IN ('LOGIN_SUCCESS', 'LOGOUT', 'CHANGE_PASSWORD') THEN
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
    CASE p_action
      WHEN 'LOGIN_SUCCESS' THEN 'Login administrator berhasil melalui Supabase Auth.'
      WHEN 'CHANGE_PASSWORD' THEN 'Administrator mengubah kata sandi akunnya.'
      ELSE 'Administrator melakukan logout.'
    END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_admin_auth_event(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_admin_auth_event(text) TO authenticated;

-- RPC aman bagi admin untuk mengubah profil pribadinya sendiri (tanpa bisa eskalasi role/is_active)
CREATE OR REPLACE FUNCTION public.update_my_admin_profile(p_display_name text, p_username text)
RETURNS public.admin_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_name text := trim(coalesce(p_display_name, ''));
  v_clean_user text := trim(coalesce(p_username, ''));
  v_row public.admin_profiles;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF char_length(v_clean_name) < 3 OR char_length(v_clean_name) > 100 THEN
    RAISE EXCEPTION 'Nama tampilan harus antara 3 hingga 100 karakter.';
  END IF;

  IF v_clean_user !~ '^[a-zA-Z0-9._-]{4,32}$' THEN
    RAISE EXCEPTION 'Username harus 4-32 karakter (huruf, angka, titik, garis bawah, tanda hubung).';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.admin_profiles
    WHERE lower(username) = lower(v_clean_user) AND id <> v_uid
  ) THEN
    RAISE EXCEPTION 'Username "%" sudah digunakan oleh administrator lain.', v_clean_user;
  END IF;

  UPDATE public.admin_profiles
  SET display_name = v_clean_name,
      username = v_clean_user
  WHERE id = v_uid
  RETURNING * INTO v_row;

  INSERT INTO public.audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details)
  VALUES (
    v_uid,
    v_clean_user,
    'UPDATE_PROFILE',
    'admin',
    v_uid::text,
    v_clean_user,
    format('Memperbarui profil pribadi (%s).', v_clean_name)
  );

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.update_my_admin_profile(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_my_admin_profile(text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. PENYEMPURNAAN TABEL PENGADUAN (MANAJEMEN STATUS, CATATAN ADMIN & AUDIT)
-- ----------------------------------------------------------------------------
ALTER TABLE public.pengaduan
  ADD COLUMN IF NOT EXISTS catatan_admin text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS handled_by uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS handled_by_username text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DROP POLICY IF EXISTS "Admin menghapus pengaduan" ON public.pengaduan;
CREATE POLICY "Admin menghapus pengaduan"
  ON public.pengaduan
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());

CREATE OR REPLACE FUNCTION public.handle_pengaduan_before_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_username text;
BEGIN
  NEW.updated_at := now();
  IF v_uid IS NOT NULL THEN
    NEW.handled_by := v_uid;
    SELECT username INTO v_username FROM public.admin_profiles WHERE id = v_uid;
    NEW.handled_by_username := coalesce(v_username, NEW.handled_by_username);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pengaduan_before_update ON public.pengaduan;
CREATE TRIGGER trg_pengaduan_before_update
  BEFORE UPDATE ON public.pengaduan
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_pengaduan_before_update();

CREATE OR REPLACE FUNCTION public.handle_pengaduan_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_username text := 'admin';
BEGIN
  IF v_uid IS NOT NULL THEN
    SELECT username INTO v_username FROM public.admin_profiles WHERE id = v_uid;
    v_username := coalesce(v_username, 'admin');
  END IF;

  IF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details)
    VALUES (
      v_uid,
      v_username,
      'UPDATE_COMPLAINT',
      'pengaduan',
      NEW.id::text,
      format('#%s - %s', NEW.id, NEW.nama),
      format('Status pengaduan diubah dari "%s" menjadi "%s".', OLD.status_pengaduan, NEW.status_pengaduan)
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details)
    VALUES (
      v_uid,
      v_username,
      'DELETE_COMPLAINT',
      'pengaduan',
      OLD.id::text,
      format('#%s - %s', OLD.id, OLD.nama),
      format('Menghapus data pengaduan topik "%s".', OLD.topik)
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_pengaduan_audit ON public.pengaduan;
CREATE TRIGGER trg_pengaduan_audit
  AFTER UPDATE OR DELETE ON public.pengaduan
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_pengaduan_audit();

-- ----------------------------------------------------------------------------
-- 3. FUNGSI TRIGGER AUDIT & TIMESTAMP GENERIK UNTUK MODUL KONTEN
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_content_before_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.created_by IS NULL THEN
      NEW.created_by := auth.uid();
    END IF;
    NEW.created_at := coalesce(NEW.created_at, now());
    NEW.updated_at := now();
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_content_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_username text := 'system';
  v_title text;
  v_id text;
  v_action text;
BEGIN
  IF v_uid IS NOT NULL THEN
    SELECT username INTO v_username FROM public.admin_profiles WHERE id = v_uid;
  END IF;
  v_username := coalesce(v_username, 'system');

  IF TG_OP = 'INSERT' THEN
    v_id := NEW.id::text;
    v_title := coalesce(to_jsonb(NEW)->>'judul', to_jsonb(NEW)->>'pertanyaan', to_jsonb(NEW)->>'key', v_id);
    v_action := 'CREATE_' || upper(TG_ARGV[0]);
    INSERT INTO public.audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details)
    VALUES (v_uid, v_username, v_action, TG_ARGV[0], v_id, left(v_title, 180), format('Menambahkan %s baru.', TG_ARGV[0]));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    v_id := NEW.id::text;
    v_title := coalesce(to_jsonb(NEW)->>'judul', to_jsonb(NEW)->>'pertanyaan', to_jsonb(NEW)->>'key', v_id);
    v_action := 'UPDATE_' || upper(TG_ARGV[0]);
    INSERT INTO public.audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details)
    VALUES (v_uid, v_username, v_action, TG_ARGV[0], v_id, left(v_title, 180), format('Memperbarui %s.', TG_ARGV[0]));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    v_id := OLD.id::text;
    v_title := coalesce(to_jsonb(OLD)->>'judul', to_jsonb(OLD)->>'pertanyaan', to_jsonb(OLD)->>'key', v_id);
    v_action := 'DELETE_' || upper(TG_ARGV[0]);
    INSERT INTO public.audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details)
    VALUES (v_uid, v_username, v_action, TG_ARGV[0], v_id, left(v_title, 180), format('Menghapus %s.', TG_ARGV[0]));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. TABEL KONTEN BERITA & INFORMASI (public.konten_berita)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.konten_berita (
  id text PRIMARY KEY DEFAULT ('news-' || gen_random_uuid()::text),
  judul text NOT NULL CHECK (char_length(trim(judul)) BETWEEN 3 AND 500),
  kategori text NOT NULL DEFAULT 'Informasi Resmi' CHECK (char_length(trim(kategori)) BETWEEN 2 AND 80),
  ringkasan text NOT NULL DEFAULT '' CHECK (char_length(ringkasan) <= 600),
  isi_konten text NOT NULL DEFAULT '' CHECK (char_length(isi_konten) <= 20000),
  penulis text NOT NULL DEFAULT 'Humas Balmon Padang' CHECK (char_length(trim(penulis)) BETWEEN 2 AND 120),
  tanggal_publikasi date NOT NULL DEFAULT CURRENT_DATE,
  gambar_url text NOT NULL DEFAULT '',
  gambar_storage_path text NOT NULL DEFAULT '',
  status_publikasi text NOT NULL DEFAULT 'draft' CHECK (status_publikasi IN ('draft', 'published')),
  created_by uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_konten_berita_status_tgl
  ON public.konten_berita (status_publikasi, tanggal_publikasi DESC, created_at DESC);

ALTER TABLE public.konten_berita ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Publik baca berita published" ON public.konten_berita;
CREATE POLICY "Publik baca berita published"
  ON public.konten_berita FOR SELECT TO anon, authenticated
  USING (status_publikasi = 'published');

DROP POLICY IF EXISTS "Admin baca semua berita" ON public.konten_berita;
CREATE POLICY "Admin baca semua berita"
  ON public.konten_berita FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "Admin tambah berita" ON public.konten_berita;
CREATE POLICY "Admin tambah berita"
  ON public.konten_berita FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin ubah berita" ON public.konten_berita;
CREATE POLICY "Admin ubah berita"
  ON public.konten_berita FOR UPDATE TO authenticated
  USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin hapus berita" ON public.konten_berita;
CREATE POLICY "Admin hapus berita"
  ON public.konten_berita FOR DELETE TO authenticated
  USING (public.is_active_admin());

DROP TRIGGER IF EXISTS trg_konten_berita_before_write ON public.konten_berita;
CREATE TRIGGER trg_konten_berita_before_write
  BEFORE INSERT OR UPDATE ON public.konten_berita
  FOR EACH ROW EXECUTE FUNCTION public.handle_content_before_write();

DROP TRIGGER IF EXISTS trg_konten_berita_audit ON public.konten_berita;
CREATE TRIGGER trg_konten_berita_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.konten_berita
  FOR EACH ROW EXECUTE FUNCTION public.handle_content_audit('berita');

-- ----------------------------------------------------------------------------
-- 5. TABEL GALERI KEGIATAN (public.galeri_kegiatan)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.galeri_kegiatan (
  id text PRIMARY KEY DEFAULT ('gal-' || gen_random_uuid()::text),
  judul text NOT NULL CHECK (char_length(trim(judul)) BETWEEN 3 AND 200),
  kategori text NOT NULL DEFAULT 'Monitoring' CHECK (char_length(trim(kategori)) BETWEEN 2 AND 80),
  tahun integer NOT NULL DEFAULT 2026 CHECK (tahun BETWEEN 1990 AND 2100),
  deskripsi text NOT NULL DEFAULT '' CHECK (char_length(deskripsi) <= 1000),
  gambar_url text NOT NULL DEFAULT '',
  gambar_storage_path text NOT NULL DEFAULT '',
  urutan integer NOT NULL DEFAULT 0,
  status_publikasi text NOT NULL DEFAULT 'published' CHECK (status_publikasi IN ('draft', 'published')),
  created_by uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_galeri_status_urutan
  ON public.galeri_kegiatan (status_publikasi, urutan ASC, tahun DESC, created_at DESC);

ALTER TABLE public.galeri_kegiatan ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Publik baca galeri published" ON public.galeri_kegiatan;
CREATE POLICY "Publik baca galeri published"
  ON public.galeri_kegiatan FOR SELECT TO anon, authenticated
  USING (status_publikasi = 'published');

DROP POLICY IF EXISTS "Admin baca semua galeri" ON public.galeri_kegiatan;
CREATE POLICY "Admin baca semua galeri"
  ON public.galeri_kegiatan FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "Admin tambah galeri" ON public.galeri_kegiatan;
CREATE POLICY "Admin tambah galeri"
  ON public.galeri_kegiatan FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin ubah galeri" ON public.galeri_kegiatan;
CREATE POLICY "Admin ubah galeri"
  ON public.galeri_kegiatan FOR UPDATE TO authenticated
  USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin hapus galeri" ON public.galeri_kegiatan;
CREATE POLICY "Admin hapus galeri"
  ON public.galeri_kegiatan FOR DELETE TO authenticated
  USING (public.is_active_admin());

DROP TRIGGER IF EXISTS trg_galeri_before_write ON public.galeri_kegiatan;
CREATE TRIGGER trg_galeri_before_write
  BEFORE INSERT OR UPDATE ON public.galeri_kegiatan
  FOR EACH ROW EXECUTE FUNCTION public.handle_content_before_write();

DROP TRIGGER IF EXISTS trg_galeri_audit ON public.galeri_kegiatan;
CREATE TRIGGER trg_galeri_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.galeri_kegiatan
  FOR EACH ROW EXECUTE FUNCTION public.handle_content_audit('galeri');

-- ----------------------------------------------------------------------------
-- 6. TABEL REGULASI & DOKUMEN HUKUM (public.regulasi_dokumen)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.regulasi_dokumen (
  id text PRIMARY KEY DEFAULT ('reg-' || gen_random_uuid()::text),
  judul text NOT NULL CHECK (char_length(trim(judul)) BETWEEN 3 AND 500),
  kategori text NOT NULL DEFAULT 'Peraturan' CHECK (char_length(trim(kategori)) BETWEEN 2 AND 80),
  tahun integer NOT NULL DEFAULT 2025 CHECK (tahun BETWEEN 1945 AND 2100),
  ringkasan text NOT NULL DEFAULT '' CHECK (char_length(ringkasan) <= 1000),
  tautan_dokumen text NOT NULL DEFAULT '',
  urutan integer NOT NULL DEFAULT 0,
  status_publikasi text NOT NULL DEFAULT 'published' CHECK (status_publikasi IN ('draft', 'published')),
  created_by uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_regulasi_status_tahun
  ON public.regulasi_dokumen (status_publikasi, urutan ASC, tahun DESC);

ALTER TABLE public.regulasi_dokumen ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Publik baca regulasi published" ON public.regulasi_dokumen;
CREATE POLICY "Publik baca regulasi published"
  ON public.regulasi_dokumen FOR SELECT TO anon, authenticated
  USING (status_publikasi = 'published');

DROP POLICY IF EXISTS "Admin baca semua regulasi" ON public.regulasi_dokumen;
CREATE POLICY "Admin baca semua regulasi"
  ON public.regulasi_dokumen FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "Admin tambah regulasi" ON public.regulasi_dokumen;
CREATE POLICY "Admin tambah regulasi"
  ON public.regulasi_dokumen FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin ubah regulasi" ON public.regulasi_dokumen;
CREATE POLICY "Admin ubah regulasi"
  ON public.regulasi_dokumen FOR UPDATE TO authenticated
  USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin hapus regulasi" ON public.regulasi_dokumen;
CREATE POLICY "Admin hapus regulasi"
  ON public.regulasi_dokumen FOR DELETE TO authenticated
  USING (public.is_active_admin());

DROP TRIGGER IF EXISTS trg_regulasi_before_write ON public.regulasi_dokumen;
CREATE TRIGGER trg_regulasi_before_write
  BEFORE INSERT OR UPDATE ON public.regulasi_dokumen
  FOR EACH ROW EXECUTE FUNCTION public.handle_content_before_write();

DROP TRIGGER IF EXISTS trg_regulasi_audit ON public.regulasi_dokumen;
CREATE TRIGGER trg_regulasi_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.regulasi_dokumen
  FOR EACH ROW EXECUTE FUNCTION public.handle_content_audit('regulasi');

-- ----------------------------------------------------------------------------
-- 7. TABEL FAQ LAYANAN (public.faq_layanan)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.faq_layanan (
  id text PRIMARY KEY DEFAULT ('faq-' || gen_random_uuid()::text),
  kategori text NOT NULL DEFAULT 'Informasi Umum Balmon',
  pertanyaan text NOT NULL CHECK (char_length(trim(pertanyaan)) BETWEEN 5 AND 500),
  jawaban text NOT NULL CHECK (char_length(trim(jawaban)) BETWEEN 5 AND 4000),
  sumber jsonb NOT NULL DEFAULT '[]'::jsonb,
  urutan integer NOT NULL DEFAULT 0,
  status_publikasi text NOT NULL DEFAULT 'published' CHECK (status_publikasi IN ('draft', 'published')),
  created_by uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_faq_status_urutan
  ON public.faq_layanan (status_publikasi, urutan ASC, created_at ASC);

ALTER TABLE public.faq_layanan ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Publik baca faq published" ON public.faq_layanan;
CREATE POLICY "Publik baca faq published"
  ON public.faq_layanan FOR SELECT TO anon, authenticated
  USING (status_publikasi = 'published');

DROP POLICY IF EXISTS "Admin baca semua faq" ON public.faq_layanan;
CREATE POLICY "Admin baca semua faq"
  ON public.faq_layanan FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "Admin tambah faq" ON public.faq_layanan;
CREATE POLICY "Admin tambah faq"
  ON public.faq_layanan FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin ubah faq" ON public.faq_layanan;
CREATE POLICY "Admin ubah faq"
  ON public.faq_layanan FOR UPDATE TO authenticated
  USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admin hapus faq" ON public.faq_layanan;
CREATE POLICY "Admin hapus faq"
  ON public.faq_layanan FOR DELETE TO authenticated
  USING (public.is_active_admin());

DROP TRIGGER IF EXISTS trg_faq_before_write ON public.faq_layanan;
CREATE TRIGGER trg_faq_before_write
  BEFORE INSERT OR UPDATE ON public.faq_layanan
  FOR EACH ROW EXECUTE FUNCTION public.handle_content_before_write();

DROP TRIGGER IF EXISTS trg_faq_audit ON public.faq_layanan;
CREATE TRIGGER trg_faq_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.faq_layanan
  FOR EACH ROW EXECUTE FUNCTION public.handle_content_audit('faq');

-- ----------------------------------------------------------------------------
-- 8. TABEL PENGATURAN SITUS (public.pengaturan_situs)
--    Hanya Super Admin yang dapat mengubah pengaturan sistem/situs.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pengaturan_situs (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  label text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  is_public boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.pengaturan_situs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Publik baca pengaturan publik" ON public.pengaturan_situs;
CREATE POLICY "Publik baca pengaturan publik"
  ON public.pengaturan_situs FOR SELECT TO anon, authenticated
  USING (is_public = true);

DROP POLICY IF EXISTS "Admin baca semua pengaturan" ON public.pengaturan_situs;
CREATE POLICY "Admin baca semua pengaturan"
  ON public.pengaturan_situs FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "Super admin ubah pengaturan" ON public.pengaturan_situs;
CREATE POLICY "Super admin ubah pengaturan"
  ON public.pengaturan_situs FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

INSERT INTO public.pengaturan_situs (key, value, label, description, is_public)
VALUES
  ('official_email', 'upt_padang@postel.go.id', 'Email Resmi Instansi', 'Alamat email resmi yang tampil di header, footer, dan halaman kontak.', true),
  ('office_address', 'Kota Padang, Provinsi Sumatera Barat', 'Alamat Kantor', 'Alamat resmi kantor Balai Monitor SFRID Kelas II Padang.', true),
  ('service_hours', 'Senin – Kamis: 08.00 – 16.00 WIB | Jumat: 08.00 – 16.30 WIB', 'Jam Pelayanan', 'Jadwal jam pelayanan publik instansi.', true),
  ('whatsapp_number', '', 'Nomor WhatsApp Resmi', 'Format 628xxxxxxxxxx (kosongkan jika tidak ditampilkan).', true),
  ('instagram_handle', '@balmonsfrid_padang', 'Handle Instagram Resmi', 'Username akun Instagram resmi instansi.', true),
  ('instagram_url', 'https://www.instagram.com/balmonsfrid_padang/', 'URL Instagram Resmi', 'Tautan profil Instagram resmi instansi.', true),
  ('facebook_url', 'https://www.facebook.com/profile.php?id=100069122885383', 'URL Facebook Resmi', 'Tautan halaman Facebook resmi instansi.', true),
  ('sp4n_lapor_url', 'https://www.lapor.go.id', 'Tautan SP4N-LAPOR!', 'Portal pengaduan layanan publik nasional.', true),
  ('announcement_banner', '', 'Teks Pengumuman Darurat / Info Penting', 'Opsional: tampil sebagai pengumuman resmi apabila diisi.', true)
ON CONFLICT (key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 9. BUCKET STORAGE PUBLIK UNTUK GAMBAR KONTEN (media-publik)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media-publik',
  'media-publik',
  true,
  5242880, -- 5 MB per gambar
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE
SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];

DROP POLICY IF EXISTS "Publik baca media publik" ON storage.objects;
CREATE POLICY "Publik baca media publik"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'media-publik');

DROP POLICY IF EXISTS "Admin upload media publik" ON storage.objects;
CREATE POLICY "Admin upload media publik"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'media-publik' AND public.is_active_admin());

DROP POLICY IF EXISTS "Admin update media publik" ON storage.objects;
CREATE POLICY "Admin update media publik"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'media-publik' AND public.is_active_admin())
  WITH CHECK (bucket_id = 'media-publik' AND public.is_active_admin());

DROP POLICY IF EXISTS "Admin hapus media publik" ON storage.objects;
CREATE POLICY "Admin hapus media publik"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'media-publik' AND public.is_active_admin());

-- ----------------------------------------------------------------------------
-- 10. SEED DATA AWAL REFERENSI GALERI & REGULASI (IDEMPOTEN)
-- ----------------------------------------------------------------------------
INSERT INTO public.galeri_kegiatan (id, judul, kategori, tahun, deskripsi, gambar_url, urutan, status_publikasi)
VALUES
  ('galeri-1', 'Operasional Monitoring Spektrum Frekuensi Radio', 'Monitoring', 2026, 'Dokumentasi kegiatan pemantauan sinyal menggunakan stasiun pemantau frekuensi radio.', 'assets/images/galeri/galeri-1-monitoring.jpg', 1, 'published'),
  ('galeri-2', 'Pengukuran Parameter Teknis Perangkat', 'Pengukuran', 2026, 'Dokumentasi pengujian dan inspeksi parameter teknis perangkat telekomunikasi.', 'assets/images/galeri/galeri-2-pengukuran.jpg', 2, 'published'),
  ('galeri-3', 'Sosialisasi Regulasi Telekomunikasi', 'Sosialisasi', 2026, 'Dokumentasi sosialisasi penggunaan spektrum frekuensi radio kepada masyarakat.', 'assets/images/galeri/galeri-3-sosialisasi.jpg', 3, 'published'),
  ('galeri-4', 'Kegiatan Internal & Pembinaan Pegawai', 'Kegiatan Pegawai', 2025, 'Dokumentasi rapat koordinasi dan kegiatan pegawai Balmon SFRID Kelas II Padang.', 'assets/images/galeri/galeri-4-kegiatan-pegawai.jpg', 4, 'published'),
  ('galeri-5', 'Pemeriksaan Infrastruktur Menara Telekomunikasi', 'Infrastruktur', 2025, 'Dokumentasi peninjauan infrastruktur dan stasiun pemancar radio.', 'assets/images/galeri/galeri-5-infrastruktur.jpg', 5, 'published'),
  ('galeri-6', 'Pelaksanaan Ujian Negara Amatir Radio', 'Layanan Publik', 2026, 'Dokumentasi pelaksanaan UNAR bagi calon amatir radio di wilayah kerja.', 'assets/images/hero/banner-unar.jpeg', 6, 'published')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.regulasi_dokumen (id, judul, kategori, tahun, ringkasan, tautan_dokumen, urutan, status_publikasi)
VALUES
  ('reg-1', 'Undang-Undang Nomor 36 Tahun 1999 tentang Telekomunikasi', 'Undang-Undang', 1999, 'Payung hukum penyelenggaraan telekomunikasi dan pengelolaan spektrum frekuensi radio di Indonesia.', 'https://jdih.komdigi.go.id/', 1, 'published'),
  ('reg-2', 'Peraturan Pemerintah Nomor 46 Tahun 2021 tentang Pos, Telekomunikasi, dan Penyiaran', 'Peraturan Pemerintah', 2021, 'Ketentuan teknis perizinan penggunaan spektrum frekuensi radio, standar perangkat, dan pengawasan.', 'https://jdih.komdigi.go.id/', 2, 'published'),
  ('reg-3', 'Jaringan Dokumentasi dan Informasi Hukum (JDIH) Kementerian Komunikasi dan Digital', 'Portal Regulasi Resmi', 2025, 'Akses himpunan peraturan menteri dan regulasi terbaru terkait spektrum frekuensi radio serta infrastruktur digital.', 'https://jdih.komdigi.go.id/', 3, 'published')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.faq_layanan (id, kategori, pertanyaan, jawaban, sumber, urutan, status_publikasi)
VALUES
  ('faq-1', 'Informasi Umum Balmon', 'Apa tugas dan fungsi Balai Monitor Spektrum Frekuensi Radio?', 'Balai Monitor Spektrum Frekuensi Radio merupakan Unit Pelaksana Teknis di bawah Direktorat Jenderal Infrastruktur Digital (DJID) Kementerian Komunikasi dan Digital RI yang bertugas melaksanakan pengawasan dan pengendalian penggunaan spektrum frekuensi radio. Kegiatannya meliputi pengamatan, deteksi sumber pancaran, monitoring, pengukuran, penertiban, serta pelayanan pengaduan gangguan spektrum frekuensi radio.', '[{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"},{"label":"JDIH Komdigi","url":"https://jdih.komdigi.go.id/"}]'::jsonb, 1, 'published'),
  ('faq-2', 'Informasi Umum Balmon', 'Bagaimana masyarakat dapat memperoleh informasi pelayanan Balmon Padang?', 'Masyarakat dapat memperoleh informasi pelayanan melalui website resmi Balai Monitor SFRID Kelas II Padang, email resmi upt_padang@postel.go.id, akun media sosial resmi Instagram (@balmonsfrid_padang) dan Facebook (Balmon Padang), serta kanal pelayanan resmi Direktorat Jenderal Infrastruktur Digital Kementerian Komunikasi dan Digital RI.', '[{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"},{"label":"Instagram @balmonsfrid_padang","url":"https://www.instagram.com/balmonsfrid_padang/"}]'::jsonb, 2, 'published'),
  ('faq-3', 'Persyaratan Layanan', 'Apa saja persyaratan untuk melaporkan gangguan frekuensi radio?', 'Persyaratan laporan pengaduan gangguan spektrum frekuensi radio meliputi: (1) Nama pelapor, (2) Nomor kontak pelapor, (3) Alamat pelapor, (4) Lokasi stasiun yang mengalami gangguan, (5) Frekuensi yang terganggu, (6) Sifat gangguan, (7) Tanggal dan waktu terjadinya gangguan, (8) Nomor atau salinan Izin Stasiun Radio (ISR) apabila dipersyaratkan, serta (9) Bukti pendukung berupa foto, video, atau rekaman suara.', '[{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"}]'::jsonb, 3, 'published'),
  ('faq-4', 'Persyaratan Layanan', 'Apa persyaratan untuk mengikuti Ujian Negara Amatir Radio (UNAR)?', 'Persyaratan administrasi yang perlu dipersiapkan antara lain: (1) Memiliki akun pada sistem e-Licensing resmi (https://iar-ikrap.postel.go.id), (2) Pas foto terbaru dengan latar belakang merah, (3) Foto atau hasil pemindaian KTP yang masih berlaku, (4) Surat rekomendasi organisasi untuk peserta ujian kenaikan tingkat apabila dipersyaratkan, serta (5) Surat pernyataan tidak keberatan dari orang tua/wali atau keterangan kepala sekolah bagi peserta yang belum berusia 17 tahun. Persyaratan akhir wajib disesuaikan dengan ketentuan dan pengumuman resmi penyelenggaraan UNAR terbaru.', '[{"label":"Portal e-Licensing IAR & IKRAP","url":"https://iar-ikrap.postel.go.id"},{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"}]'::jsonb, 4, 'published'),
  ('faq-5', 'Perizinan Spektrum Frekuensi Radio', 'Apa yang dimaksud dengan spektrum frekuensi radio?', 'Spektrum frekuensi radio merupakan sumber daya alam terbatas yang digunakan untuk penyelenggaraan komunikasi radio dan berbagai layanan telekomunikasi nirkabel. Karena sifatnya yang terbatas dan dapat saling mengganggu jika digunakan tanpa pengaturan, penggunaannya perlu diatur dan diawasi agar tertib, efisien, serta tidak menimbulkan gangguan yang merugikan.', '[{"label":"JDIH Komdigi (UU No. 36/1999 & PP No. 46/2021)","url":"https://jdih.komdigi.go.id/"},{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"}]'::jsonb, 5, 'published'),
  ('faq-6', 'Perizinan Spektrum Frekuensi Radio', 'Apa yang dimaksud dengan Izin Stasiun Radio (ISR)?', 'Izin Stasiun Radio (ISR) merupakan izin penggunaan spektrum frekuensi radio dalam bentuk kanal frekuensi radio tertentu untuk mengoperasikan stasiun radio sesuai ketentuan peraturan perundang-undangan yang berlaku di Indonesia.', '[{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"},{"label":"JDIH Komdigi","url":"https://jdih.komdigi.go.id/"}]'::jsonb, 6, 'published'),
  ('faq-7', 'Perizinan Spektrum Frekuensi Radio', 'Mengapa penggunaan frekuensi radio harus memiliki izin?', 'Penggunaan spektrum frekuensi radio perlu diatur dan memiliki izin agar tidak terjadi interferensi (gangguan) yang merugikan—terutama pada frekuensi keselamatan jiwa seperti penerbangan, maritim, dan kebencanaan—serta menjaga ketertiban penggunaan frekuensi dan memastikan pemanfaatan sumber daya frekuensi secara efisien.', '[{"label":"JDIH Komdigi","url":"https://jdih.komdigi.go.id/"},{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"}]'::jsonb, 7, 'published'),
  ('faq-8', 'Penanganan Gangguan Frekuensi Radio', 'Apa yang harus dilakukan apabila mengalami gangguan frekuensi radio?', 'Pengguna frekuensi radio yang mengalami gangguan (interferensi) dapat menyampaikan pengaduan melalui kanal pelayanan resmi Direktorat Jenderal Infrastruktur Digital (DJID) atau Balai Monitor terkait (termasuk email resmi upt_padang@postel.go.id maupun portal pengaduan resmi). Pengaduan perlu dilengkapi informasi identitas pelapor, lokasi gangguan, frekuensi yang terganggu, waktu kejadian, sifat gangguan, nomor/salinan ISR (bila dipersyaratkan), serta bukti pendukung.', '[{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"}]'::jsonb, 8, 'published'),
  ('faq-9', 'Sertifikasi dan Ujian Negara Amatir Radio (UNAR)', 'Apa itu Ujian Negara Amatir Radio (UNAR)?', 'Ujian Negara Amatir Radio (UNAR) merupakan ujian resmi yang diselenggarakan oleh pemerintah dan harus diikuti oleh pemohon Izin Amatir Radio (IAR) sesuai ketentuan peraturan perundang-undangan yang berlaku. Ujian ini digunakan untuk menguji pengetahuan teknis, regulasi, dan kemampuan calon amatir radio (tingkat Siaga, Penggalang, dan Penegak).', '[{"label":"Portal e-Licensing IAR & IKRAP","url":"https://iar-ikrap.postel.go.id"},{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"}]'::jsonb, 9, 'published'),
  ('faq-10', 'Sertifikasi dan Ujian Negara Amatir Radio (UNAR)', 'Bagaimana cara mendaftar UNAR?', 'Pendaftaran UNAR dilakukan secara daring melalui sistem e-Licensing perizinan resmi pada tautan https://iar-ikrap.postel.go.id. Calon peserta membuat akun e-Licensing, melengkapi data serta dokumen persyaratan, dan memantau jadwal, verifikasi berkas, serta prosedur ujian melalui sistem tersebut maupun pengumuman resmi Balai Monitor setempat.', '[{"label":"Portal e-Licensing IAR & IKRAP","url":"https://iar-ikrap.postel.go.id"},{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"}]'::jsonb, 10, 'published'),
  ('faq-11', 'Sertifikasi dan Ujian Negara Amatir Radio (UNAR)', 'Apakah mengikuti UNAR dikenakan biaya?', 'Informasi mengenai biaya UNAR maupun tarif Penerimaan Negara Bukan Pajak (PNBP) mengacu sepenuhnya pada ketentuan peraturan perundang-undangan PNBP terbaru serta pengumuman resmi penyelenggaraan UNAR yang berlaku pada saat pendaftaran. Masyarakat diimbau memeriksa ketentuan terbaru melalui portal resmi https://iar-ikrap.postel.go.id atau pengumuman resmi Balai Monitor sebelum melakukan pendaftaran.', '[{"label":"Portal e-Licensing IAR & IKRAP","url":"https://iar-ikrap.postel.go.id"},{"label":"JDIH Komdigi","url":"https://jdih.komdigi.go.id/"}]'::jsonb, 11, 'published'),
  ('faq-12', 'Sertifikasi dan Ujian Negara Amatir Radio (UNAR)', 'Apa yang dimaksud dengan sertifikasi operator radio dan apa perbedaannya dengan Izin Amatir Radio (IAR)?', 'Sertifikasi operator radio adalah pembuktian kompetensi atau kewenangan resmi seseorang dalam mengoperasikan perangkat komunikasi radio pada dinas radio tertentu (misalnya dinas bergerak maritim, penerbangan, atau darat) sesuai standar dan ketentuan peraturan yang berlaku. Hal ini BERBEDA dengan Izin Amatir Radio (IAR): IAR merupakan izin perorangan untuk menyelenggarakan kegiatan amatir radio yang bersifat non-komersial (eksperimen, latih diri, dan komunikasi antar-amatir radio) setelah lulus UNAR, sedangkan sertifikasi operator radio berkaitan dengan kualifikasi kecakapan operator pada layanan komunikasi radio dinas/operasional tertentu.', '[{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"},{"label":"JDIH Komdigi","url":"https://jdih.komdigi.go.id/"}]'::jsonb, 12, 'published'),
  ('faq-13', 'Infrastruktur Digital', 'Apa peran Direktorat Jenderal Infrastruktur Digital (DJID) dan Balai Monitor terkait perangkat dan infrastruktur digital?', 'Direktorat Jenderal Infrastruktur Digital (DJID) Kementerian Komunikasi dan Digital merumuskan dan melaksanakan kebijakan di bidang infrastruktur digital, termasuk penataan spektrum frekuensi radio serta standardisasi dan sertifikasi alat/perangkat telekomunikasi. Sebagai Unit Pelaksana Teknis di daerah, Balai Monitor SFRID Kelas II Padang melaksanakan pengawasan teknis penggunaan spektrum frekuensi radio dan kepatuhan penggunaan perangkat telekomunikasi tersertifikasi di wilayah Provinsi Sumatera Barat.', '[{"label":"Portal Resmi DJID Komdigi","url":"https://infradigital.komdigi.go.id/"},{"label":"JDIH Komdigi","url":"https://jdih.komdigi.go.id/"}]'::jsonb, 13, 'published')
ON CONFLICT (id) DO NOTHING;
