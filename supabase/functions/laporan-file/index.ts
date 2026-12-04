// Supabase Edge Function: Pengiriman aman PDF & Cover berdasarkan ID laporan
// Deploy: supabase functions deploy laporan-file --no-verify-jwt

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function sanitizeFilename(name: string, fallback = "laporan-kinerja.pdf"): string {
  const clean = String(name || fallback)
    .split(/[\\/]/)
    .pop()!
    .replace(/[^\w.\-\s()]/g, "_")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return fallback;
  return /\.(pdf|docx?|xlsx?|zip)$/i.test(clean) ? clean : `${clean}.pdf`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Server configuration missing" }), {
      status: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const url = new URL(req.url);
  const reportId = (url.searchParams.get("id") ?? "").trim();
  const asset = url.searchParams.get("asset") === "cover" ? "cover" : "pdf";
  const disposition = url.searchParams.get("disposition") === "attachment" ? "attachment" : "inline";

  if (!reportId) {
    return new Response(JSON.stringify({ error: "Parameter id laporan wajib disertakan." }), {
      status: 400,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: report, error: dbErr } = await adminClient
    .from("laporan_kinerja")
    .select("id, judul_laporan, nama_file_asli, storage_path, cover_storage_path, mime_type, status_publikasi")
    .eq("id", reportId)
    .maybeSingle();

  if (dbErr || !report) {
    return new Response(JSON.stringify({ error: "Dokumen laporan tidak ditemukan." }), {
      status: 404,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  // Dokumen draft hanya dapat diakses oleh administrator terautentikasi yang aktif
  if (report.status_publikasi !== "published") {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    let isAuthorizedAdmin = false;

    if (token) {
      const { data: userData } = await adminClient.auth.getUser(token);
      if (userData?.user?.id) {
        const { data: profile } = await adminClient
          .from("admin_profiles")
          .select("id, is_active, role")
          .eq("id", userData.user.id)
          .maybeSingle();
        if (profile && profile.is_active && (profile.role === "admin" || profile.role === "super_admin")) {
          isAuthorizedAdmin = true;
        }
      }
    }

    if (!isAuthorizedAdmin) {
      return new Response(JSON.stringify({ error: "Dokumen laporan tidak ditemukan atau belum dipublikasikan." }), {
        status: 404,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }
  }

  const targetPath = asset === "cover" ? report.cover_storage_path : report.storage_path;
  if (!targetPath) {
    return new Response(JSON.stringify({ error: "File tidak tersedia." }), {
      status: 404,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const { data: blob, error: dlErr } = await adminClient.storage
    .from("laporan-kinerja")
    .download(targetPath);

  if (dlErr || !blob) {
    return new Response(JSON.stringify({ error: "File tidak ditemukan di Supabase Storage." }), {
      status: 404,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const headers = new Headers(CORS_HEADERS);
  headers.set("X-Content-Type-Options", "nosniff");

  if (asset === "cover") {
    const lowerPath = targetPath.toLowerCase();
    const coverMime = lowerPath.endsWith(".webp")
      ? "image/webp"
      : lowerPath.endsWith(".png")
        ? "image/png"
        : "image/jpeg";
    headers.set("Content-Type", coverMime);
    headers.set("Cache-Control", report.status_publikasi === "published" ? "public, max-age=86400" : "private, no-store");
  } else {
    const safeName = sanitizeFilename(report.nama_file_asli || `${report.judul_laporan}.pdf`);
    const safeMime = String(report.mime_type || "application/pdf");
    headers.set("Content-Type", safeMime);
    headers.set("Content-Disposition", `${disposition}; filename="${safeName}"`);
    headers.set("Content-Security-Policy", "sandbox");
    headers.set("Cache-Control", report.status_publikasi === "published" ? "public, max-age=300" : "private, no-store");
  }

  return new Response(blob, { status: 200, headers });
});
