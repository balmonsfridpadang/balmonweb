/* ==========================================================================
   KONFIGURASI PUBLIK SUPABASE — BALAI MONITOR SFRID KELAS II PADANG
   - Hanya berisi Project URL & Anon/Publishable Key (aman untuk frontend
     selama seluruh kebijakan RLS di Supabase aktif).
   - DILARANG keras menaruh kunci rahasia backend atau password di file ini.
   - Saat dijalankan lewat server.js atau GitHub Pages, nilai otomatis disuntikkan.
   ========================================================================== */

window.BALMON_SUPABASE_CONFIG = {
  url: "https://jfhaddhkhvgbtcvqwkpx.supabase.co",
  anonKey: "sb_publishable_a6O6rGz1mZQwUYmB5pWpfQ_KNeGkBNS",
  bucket: "laporan-kinerja",
  mediaBucket: "media-publik",
  // Set true setelah men-deploy Edge Function `laporan-file` di Supabase
  useEdgeFileProxy: false,
  contactFunctionName: "contact-submit",
  usersFunctionName: "admin-users"
};
