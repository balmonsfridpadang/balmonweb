# Catatan perbaikan BalmonWeb

Perubahan pada paket ini:
1. Menambahkan migrasi `supabase/migrations/005_storage_bucket_repair.sql` untuk membuat ulang bucket `laporan-kinerja` jika hilang. Bucket tetap PRIVATE.
2. Mengubah URL PDF dan cover menjadi signed URL, bukan `/object/public/...` yang salah untuk bucket private.
3. Upload laporan baru tidak lagi menyimpan `file_url` public URL yang menyesatkan.
4. Kartu publikasi tidak lagi mengulang logo Balmon sebagai cover palsu ketika gambar halaman pertama PDF tidak tersedia.
5. Fitur ekstraksi halaman pertama PDF menggunakan PDF.js dan tombol `Buat Cover` di dashboard admin sudah ada pada project; gunakan untuk membuat cover bagi laporan lama setelah file PDF tersedia.

## Langkah penerapan

1. Cadangkan project dan database Supabase terlebih dahulu.
2. Ganti file project lokal dengan isi ZIP hasil perbaikan ini (jangan menimpa `.env` lokal Anda jika ada).
3. Buka Supabase Dashboard > SQL Editor.
4. Jalankan isi file `SUPABASE_STORAGE_FIX.sql` satu kali.
5. Pastikan bucket `laporan-kinerja` muncul di Storage dan statusnya PRIVATE.
6. Jalankan `npm start`, buka `http://localhost:3000/admin/dashboard.html`, lalu uji satu laporan PDF.
7. Untuk setiap laporan lama yang PDF-nya masih ada di Storage: buka Kelola Laporan > tekan `Buat Cover`. Cover diambil dari halaman pertama PDF.
8. Untuk PDF yang menghasilkan `Object not found` atau file tidak ada di Storage, unggah ulang PDF asli melalui Tambah Laporan. Cover akan dibuat otomatis saat file dipilih.

PENTING: ZIP sumber tidak berisi file PDF laporan di `storage_private/reports`, `storage_private/pdfs`, atau `storage_private/covers`; database SQLite lokal juga tidak memiliki baris laporan. Karena itu paket kode ini tidak dapat memulihkan PDF lama yang memang sudah tidak ada. PDF tersebut harus diunggah ulang dari salinan asli.

## Validasi

- Jalankan `npm run verify` setelah dependensi project tersedia.
- Uji PDF publik dengan tombol Lihat dan Unduh.
- Uji cover baru dengan memastikan gambar kartu sama dengan halaman pertama PDF terkait.
