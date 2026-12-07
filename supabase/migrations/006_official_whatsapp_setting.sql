-- ============================================================================
-- MIGRATION 006: INTEGRASI NOMOR WHATSAPP RESMI (official_whatsapp_number)
-- Menggunakan tabel pengaturan_situs yang sudah ada beserta kebijakan RLS-nya.
-- ============================================================================

INSERT INTO public.pengaturan_situs (key, label, value, description, is_public)
VALUES (
  'official_whatsapp_number',
  'Nomor WhatsApp Resmi (Utama)',
  '628116600111',
  'Nomor WhatsApp resmi layanan informasi Balai Monitor SFRID Kelas II Padang (format 628xxxxxxxxxx tanpa +, spasi, atau tanda hubung).',
  true
)
ON CONFLICT (key) DO UPDATE
SET
  value = EXCLUDED.value,
  is_public = true,
  updated_at = NOW();

UPDATE public.pengaturan_situs
SET
  value = '628116600111',
  is_public = true,
  updated_at = NOW()
WHERE key = 'whatsapp_number'
  AND (
    COALESCE(trim(value), '') = ''
    OR regexp_replace(value, '[^0-9]', '', 'g') IN ('6285335477338', '085335477338')
  );
