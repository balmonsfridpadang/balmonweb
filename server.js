
/* ==========================================================================
   SERVER NODE.JS TERINTEGRASI SUPABASE — BALMON SFRID KELAS II PADANG
   - Menyajikan website publik & panel admin
   - Menyuntikkan konfigurasi PUBLIK Supabase (URL & Anon Key) dari .env
   - Seluruh operasi database & storage menggunakan Supabase PostgreSQL & Storage
   - Keamanan: Bearer JWT + verifikasi admin_profiles, RBAC super_admin,
     validasi MIME & signature PDF, rate limiting, & headers keamanan
   ========================================================================== */

"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");

// ==========================================================================
// 1. LOAD ENVIRONMENT VARIABLES
// Harus dijalankan sebelum memuat modul backend.
// ==========================================================================

function loadDotEnv() {
  const envPath = path.join(__dirname, ".env");

  if (!fs.existsSync(envPath)) {
    console.warn("[ENV] File .env tidak ditemukan:", envPath);
    return;
  }

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!trimmed || trimmed.startsWith("#")) continue;

    const eq = trimmed.indexOf("=");

    if (eq <= 0) continue;

    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();

    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }

    if (!(k in process.env)) {
      process.env[k] = v;
    }
  }

  console.log("[ENV] File .env berhasil diproses.");
}

// Jalankan sebelum require modul backend
loadDotEnv();

// ==========================================================================
// 2. LOAD BACKEND MODULES
// ==========================================================================

const sec = require("./backend/security");
const mailer = require("./backend/mailer");
const sb = require("./backend/supabase");

// ==========================================================================
// 3. SERVER CONFIGURATION
// ==========================================================================

const ROOT_DIR = __dirname;
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

const MAX_PDF_SIZE_MB = Math.max(
  1,
  Number(process.env.MAX_PDF_SIZE_MB || 50)
);

const MAX_PDF_SIZE_BYTES = MAX_PDF_SIZE_MB * 1024 * 1024;

const REQUEST_TIMEOUT_MS = Math.max(
  30000,
  Number(process.env.REQUEST_TIMEOUT_MS || 120000)
);

const TRUST_PROXY =
  String(process.env.TRUST_PROXY || "false").toLowerCase() === "true";

const ALLOWED_ORIGIN = String(
  process.env.ALLOWED_ORIGIN || ""
).trim();

// ==========================================================================
// 4. MIME TYPES
// ==========================================================================

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".ico": "image/x-icon"
};

// ==========================================================================
// 5. BLOCKED STATIC PREFIXES
// ==========================================================================

const BLOCKED_STATIC_PREFIXES = [
  "/api/",
  "/backend/",
  "/config/",
  "/database/",
  "/docs/",
  "/scripts/",
  "/storage_private/",
  "/storage/",
  "/supabase/",
  "/vendor/",
  "/backups/",
  "/.git",
  "/.github",
  "/.env",
  "/.htaccess",
  "/server.js",
  "/package",
  "/composer"
];

function applySecurityHeaders(res, isSensitive = false) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (isSensitive) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
  }
}

function getCorsHeaders(req) {
  const origin = req.headers.origin || "";
  if (!ALLOWED_ORIGIN) {
    return origin
      ? {
          "Access-Control-Allow-Origin": origin,
          "Vary": "Origin",
          "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept"
        }
      : {};
  }
  if (ALLOWED_ORIGIN === "*" || origin === ALLOWED_ORIGIN) {
    return {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN === "*" ? "*" : origin,
      "Vary": "Origin",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept"
    };
  }
  return {};
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  applySecurityHeaders(res, true);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    ...extraHeaders
  });
  res.end(body);
}

function sendRedirect(res, location) {
  applySecurityHeaders(res, true);
  res.writeHead(302, { Location: location });
  res.end();
}

function extractBearerToken(req) {
  const authHeader = String(req.headers.authorization || "");
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return "";
}

async function requireSupabaseAdmin(req, res, { requireSuperAdmin = false } = {}) {
  if (!sb.isAdminApiReady()) {
    sendJson(res, 503, { error: "Layanan Supabase backend belum dikonfigurasi pada server (.env)." });
    return null;
  }
  const token = extractBearerToken(req);
  if (!token) {
    sendJson(res, 401, { error: "Autentikasi diperlukan. Silakan login sebagai administrator." });
    return null;
  }

  const verified = await sb.verifyBearerAdmin(token);
  if (!verified) {
    sendJson(res, 401, { error: "Sesi tidak valid, telah kedaluwarsa, atau akun tidak aktif." });
    return null;
  }

  if (requireSuperAdmin && verified.profile.role !== "super_admin") {
    sendJson(res, 403, { error: "Akses ditolak. Fitur ini hanya tersedia untuk Super Admin." });
    return null;
  }

  return verified;
}

function mapReportRow(row) {
  return {
    id: row.id,
    title: row.judul_laporan,
    year: String(row.tahun_laporan),
    periode: row.periode || "Tahunan",
    category: row.kategori || "Laporan Kinerja",
    summary: row.deskripsi || "",
    originalFilename: row.nama_file_asli,
    cover: row.cover_storage_path && !row.cover_fallback ? `/api/reports/${encodeURIComponent(row.id)}/cover` : "",
    coverAspectRatio: row.cover_aspect_ratio || "3 / 4",
    coverFallback: Boolean(row.cover_fallback || !row.cover_storage_path),
    pdfUrl: `/api/reports/${encodeURIComponent(row.id)}/file`,
    downloadUrl: `/api/reports/${encodeURIComponent(row.id)}/download`,
    mimeType: row.mime_type || "application/pdf",
    fileSize: Number(row.ukuran_file || 0),
    statusPublikasi: row.status_publikasi || "published",
    createdBy: row.uploaded_by_username || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isServerReport: true
  };
}

function serveStaticFile(reqPath, res, isAdminPage = false) {
  const cleanPath = reqPath === "/" ? "/index.html" : reqPath;
  const normalizedLower = cleanPath.toLowerCase();

  for (const blocked of BLOCKED_STATIC_PREFIXES) {
    if (normalizedLower === blocked || normalizedLower.startsWith(blocked)) {
      applySecurityHeaders(res, true);
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("403 Forbidden");
      return;
    }
  }

  const resolved = path.normalize(path.join(ROOT_DIR, cleanPath));
  if (!resolved.startsWith(ROOT_DIR)) {
    applySecurityHeaders(res, true);
    res.writeHead(403);
    res.end("403 Forbidden");
    return;
  }

  fs.stat(resolved, (err, stats) => {
    if (err || !stats.isFile()) {
      applySecurityHeaders(res, isAdminPage);
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    applySecurityHeaders(res, isAdminPage);
    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(resolved).pipe(res);
  });
}

async function parseJsonRequest(req, maxBytes = 64 * 1024) {
  const buf = await sec.collectRawBody(req, maxBytes);
  try {
    return JSON.parse(buf.toString("utf8") || "{}");
  } catch (_) {
    const err = new Error("Payload JSON tidak valid.");
    err.statusCode = 400;
    throw err;
  }
}

function validateReportMetadata(fields, defaultStatus = "published") {
  const title = String(fields.title || fields.judul_laporan || "").trim();
  const yearNum = Number(String(fields.year || fields.tahun_laporan || "").trim());
  const summary = String(fields.summary ?? fields.deskripsi ?? "").trim();
  const rawStatus = String(fields.status_publikasi || fields.statusPublikasi || defaultStatus).trim().toLowerCase();
  const statusPublikasi = rawStatus === "draft" ? "draft" : rawStatus === "published" ? "published" : null;

  if (title.length < 3 || title.length > 250) {
    return { error: "Judul laporan harus diisi antara 3 hingga 250 karakter." };
  }
  if (!Number.isInteger(yearNum) || yearNum < 1990 || yearNum > 2100) {
    return { error: "Tahun laporan tidak valid (gunakan angka 1990 - 2100)." };
  }
  if (summary.length > 1000) {
    return { error: "Deskripsi singkat maksimal 1000 karakter." };
  }
  if (!statusPublikasi) {
    return { error: "Status publikasi tidak valid (gunakan draft atau published)." };
  }
  return { title, year: yearNum, summary, statusPublikasi };
}

/* --------------------------------------------------------------------------
   HTTP Request Router
   -------------------------------------------------------------------------- */
const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(parsedUrl.pathname);
  const clientIp = sec.getClientIp(req, TRUST_PROXY);
  const corsHeaders = getCorsHeaders(req);

  if (pathname.startsWith("/api/") && req.method === "OPTIONS") {
    res.writeHead(204, { ...corsHeaders });
    res.end();
    return;
  }

  if (pathname.startsWith("/api/") && !sec.checkGeneralRateLimit(clientIp, 180, 60 * 1000)) {
    sendJson(res, 429, { error: "Terlalu banyak permintaan. Silakan coba lagi sesaat lagi." }, corsHeaders);
    return;
  }

  try {
    /* -------------------- DYNAMIC PUBLIC SUPABASE CONFIG -------------------- */
    if (pathname === "/assets/js/supabase-config.js" && req.method === "GET") {
      const pubCfg = sb.getPublicClientConfig();
      if (pubCfg.url || pubCfg.anonKey) {
        const js = [
          "// Served dynamically from server environment (public values only).",
          `window.BALMON_SUPABASE_CONFIG = Object.freeze(${JSON.stringify(pubCfg, null, 2)});`,
          ""
        ].join("\n");
        applySecurityHeaders(res, false);
        res.writeHead(200, {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "no-store"
        });
        res.end(js);
        return;
      }
      serveStaticFile("/assets/js/supabase-config.js", res, false);
      return;
    }

    /* -------------------- PUBLIC WHATSAPP CONFIG (SAFE, READ-ONLY) -------------------- */
    if (pathname === "/api/public-config" && req.method === "GET") {
      let whatsappNumber = "628116600111";
      let source = "default";
      if (sb.isPublicConfigured()) {
        try {
          const rows = await sb.restSelect(
            "pengaturan_situs",
            "select=key,value&key=eq.whatsapp_number&is_public=eq.true&limit=1",
            { useServiceRole: false }
          );
          const raw = Array.isArray(rows) && rows[0]?.value ? String(rows[0].value).trim() : "";
          const digits = raw.replace(/[^0-9]/g, "");
          const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
          if (/^628[0-9]{7,13}$/.test(normalized)) {
            whatsappNumber = normalized;
            source = "supabase";
          }
        } catch (_) {
          // Fallback aman ke nomor resmi default jika pembacaan database gagal
        }
      }
      sendJson(
        res,
        200,
        {
          whatsappNumber,
          whatsappUrl: `https://wa.me/${whatsappNumber}`,
          source
        },
        corsHeaders
      );
      return;
    }

    /* -------------------- HEALTH CHECK -------------------- */
    if (pathname === "/api/health" && req.method === "GET") {
      const publicConfigured = sb.isPublicConfigured();
      const adminReady = sb.isAdminApiReady();
      let dbConnected = false;

      if (adminReady || publicConfigured) {
        try {
          await sb.restSelect("laporan_kinerja", "select=id&limit=1", { useServiceRole: adminReady });
          dbConnected = true;
        } catch (err) {
  console.error("[SUPABASE HEALTH CHECK]", {
    message: err.message,
    statusCode: err.statusCode || null,
    code: err.body?.code || null,
    details: err.body?.details || null,
    hint: err.body?.hint || null
  });

  dbConnected = false;
}
      }

      sendJson(
        res,
        dbConnected || !publicConfigured ? 200 : 503,
        {
          ok: dbConnected,
          database: dbConnected ? "supabase_ok" : publicConfigured ? "supabase_unreachable" : "supabase_not_configured",
          supabasePublicConfigured: publicConfigured,
          supabaseAdminConfigured: adminReady,
          maxPdfSizeMb: MAX_PDF_SIZE_MB
        },
        corsHeaders
      );
      return;
    }

    /* -------------------- PUBLIC READ-ONLY REPORTS ROUTES -------------------- */
    if (pathname === "/api/reports" && req.method === "GET") {
      if (!sb.isPublicConfigured() && !sb.isAdminApiReady()) {
        sendJson(res, 200, { reports: [] }, corsHeaders);
        return;
      }
      const rows = await sb.restSelect(
        "laporan_kinerja",
        "status_publikasi=eq.published&order=tahun_laporan.desc,created_at.desc",
        { useServiceRole: sb.isAdminApiReady() }
      );
      sendJson(res, 200, { reports: (rows || []).map(mapReportRow) }, corsHeaders);
      return;
    }

    if (pathname.startsWith("/api/reports") && req.method !== "GET") {
      sendJson(res, 403, { error: "Akses ditolak. Pengelolaan laporan hanya tersedia melalui panel administrator terautentikasi." }, corsHeaders);
      return;
    }

    const downloadMatch = pathname.match(/^\/api\/reports\/([^/]+)\/download$/);
    const fileMatch = pathname.match(/^\/api\/reports\/([^/]+)\/file$/);
    if ((downloadMatch || fileMatch) && req.method === "GET") {
      if (!sb.isAdminApiReady()) {
        sendJson(res, 503, { error: "Supabase Storage backend belum dikonfigurasi." }, corsHeaders);
        return;
      }
      const reportId = decodeURIComponent((downloadMatch || fileMatch)[1]);
      const rows = await sb.restSelect(
        "laporan_kinerja",
        `id=eq.${encodeURIComponent(reportId)}&select=id,judul_laporan,nama_file_asli,storage_path,mime_type,status_publikasi&limit=1`,
        { useServiceRole: true }
      );
      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row || !row.storage_path) {
        sendJson(res, 404, { error: "Dokumen laporan tidak ditemukan." }, corsHeaders);
        return;
      }
      if (row.status_publikasi !== "published") {
        const auth = await sb.verifyBearerAdmin(extractBearerToken(req));
        if (!auth) {
          sendJson(res, 404, { error: "Dokumen laporan tidak ditemukan." }, corsHeaders);
          return;
        }
      }

      const fileObj = await sb.downloadStorageObject("laporan-kinerja", row.storage_path);
      const disposition = downloadMatch || parsedUrl.searchParams.get("disposition") === "attachment" ? "attachment" : "inline";
      const safeName = sec.sanitizeDownloadFilename(row.nama_file_asli || `${row.judul_laporan}.pdf`);
      applySecurityHeaders(res, false);
      res.writeHead(200, {
        ...corsHeaders,
        "Content-Type": "application/pdf",
        "Content-Length": fileObj.buffer.length,
        "Content-Disposition": `${disposition}; filename="${safeName}"`,
        "Content-Security-Policy": "sandbox",
        "Cache-Control": row.status_publikasi === "published" ? "public, max-age=300" : "private, no-store"
      });
      res.end(fileObj.buffer);
      return;
    }

    const coverMatch = pathname.match(/^\/api\/reports\/([^/]+)\/cover$/);
    if (coverMatch && req.method === "GET") {
      if (!sb.isAdminApiReady()) {
        sendJson(res, 404, { error: "Cover tidak tersedia." }, corsHeaders);
        return;
      }
      const reportId = decodeURIComponent(coverMatch[1]);
      const rows = await sb.restSelect(
        "laporan_kinerja",
        `id=eq.${encodeURIComponent(reportId)}&select=cover_storage_path,status_publikasi&limit=1`,
        { useServiceRole: true }
      );
      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row || !row.cover_storage_path) {
        sendJson(res, 404, { error: "Cover dokumen tidak tersedia." }, corsHeaders);
        return;
      }
      if (row.status_publikasi !== "published") {
        const auth = await sb.verifyBearerAdmin(extractBearerToken(req));
        if (!auth) {
          sendJson(res, 404, { error: "Cover dokumen tidak tersedia." }, corsHeaders);
          return;
        }
      }

      const covObj = await sb.downloadStorageObject("laporan-kinerja", row.cover_storage_path);
      const isPng = row.cover_storage_path.toLowerCase().endsWith(".png");
      applySecurityHeaders(res, false);
      res.writeHead(200, {
        ...corsHeaders,
        "Content-Type": isPng ? "image/png" : "image/jpeg",
        "Content-Length": covObj.buffer.length,
        "Cache-Control": row.status_publikasi === "published" ? "public, max-age=86400" : "private, no-store"
      });
      res.end(covObj.buffer);
      return;
    }

    /* -------------------- ADMIN PROTECTED API ROUTES (SUPABASE) -------------------- */
    if (pathname === "/api/admin/dashboard" && req.method === "GET") {
      const auth = await requireSupabaseAdmin(req, res);
      if (!auth) return;

      const [reports, pengaduan, logs, profiles] = await Promise.all([
        sb.restSelect("laporan_kinerja", "select=*&order=tahun_laporan.desc,created_at.desc"),
        sb.restSelect("pengaduan", "select=*&order=created_at.desc"),
        sb.restSelect("audit_logs", "select=*&order=id.desc&limit=100"),
        sb.restSelect("admin_profiles", "select=id,username,display_name,role,is_active")
      ]);

      const repList = Array.isArray(reports) ? reports : [];
      const pengList = Array.isArray(pengaduan) ? pengaduan : [];
      const logList = Array.isArray(logs) ? logs : [];
      const userList = Array.isArray(profiles) ? profiles : [];

      const publishedReports = repList.filter((r) => r.status_publikasi === "published").length;
      const draftReports = repList.filter((r) => r.status_publikasi === "draft").length;
      const totalSizeBytes = repList.reduce((acc, r) => acc + Number(r.ukuran_file || 0), 0);
      const latestYear = repList.length ? String(Math.max(...repList.map((r) => Number(r.tahun_laporan) || 0))) : "-";

      sendJson(
        res,
        200,
        {
          stats: {
            totalReports: repList.length,
            publishedReports,
            draftReports,
            latestYear,
            totalSizeBytes,
            totalPengaduan: pengList.length,
            pengaduanBaru: pengList.filter((p) => p.status_pengaduan === "Baru").length,
            totalUsers: userList.length,
            totalAuditLogs: logList.length
          },
          recentReports: repList.slice(0, 5).map(mapReportRow),
          recentLogs: logList.slice(0, 10)
        },
        corsHeaders
      );
      return;
    }

    if (pathname === "/api/admin/reports" && req.method === "GET") {
      const auth = await requireSupabaseAdmin(req, res);
      if (!auth) return;
      const rows = await sb.restSelect("laporan_kinerja", "select=*&order=tahun_laporan.desc,created_at.desc");
      sendJson(res, 200, { reports: (rows || []).map(mapReportRow) }, corsHeaders);
      return;
    }

    if (pathname === "/api/admin/audit-logs" && req.method === "GET") {
      const auth = await requireSupabaseAdmin(req, res);
      if (!auth) return;
      const logs = await sb.restSelect("audit_logs", "select=*&order=id.desc&limit=200");
      sendJson(res, 200, { logs: logs || [] }, corsHeaders);
      return;
    }

    if (pathname === "/api/admin/reports" && req.method === "POST") {
      const auth = await requireSupabaseAdmin(req, res);
      if (!auth) return;

      const { fields, files } = await sec.parseMultipartForm(req, MAX_PDF_SIZE_BYTES + 5 * 1024 * 1024);
      const meta = validateReportMetadata(fields, "published");
      if (meta.error) {
        sendJson(res, 400, { error: meta.error }, corsHeaders);
        return;
      }

      const pdfFile = files.pdf;
      const pdfErr = sec.validatePdfUpload(pdfFile);
      if (pdfErr) {
        sendJson(res, 400, { error: pdfErr }, corsHeaders);
        return;
      }
      if (pdfFile.data.length > MAX_PDF_SIZE_BYTES) {
        sendJson(res, 413, { error: `Ukuran file PDF melebihi batas maksimal ${MAX_PDF_SIZE_MB} MB.` }, corsHeaders);
        return;
      }

      const fileSha256 = crypto.createHash("sha256").update(pdfFile.data).digest("hex");
      const existingRows = await sb.restSelect("laporan_kinerja", "select=id,judul_laporan,tahun_laporan,file_sha256");
      const dup = (existingRows || []).find(
        (r) => r.file_sha256 === fileSha256 || (String(r.judul_laporan).toLowerCase() === meta.title.toLowerCase() && Number(r.tahun_laporan) === meta.year)
      );
      if (dup) {
        sendJson(res, 409, { error: `Dokumen duplikat terdeteksi ("${dup.judul_laporan}").` }, corsHeaders);
        return;
      }

      const reportId = `rep-${crypto.randomUUID()}`;
      const storedPdfName = `${crypto.randomUUID()}.pdf`;
      const pdfStoragePath = `reports/${meta.year}/${storedPdfName}`;
      const uploadedPaths = [];

      let coverStoragePath = "";
      let coverFallback = true;
      const coverAspectRatio = String(fields.coverAspectRatio || "3 / 4").slice(0, 32);

      try {
        await sb.uploadStorageObject("laporan-kinerja", pdfStoragePath, pdfFile.data, "application/pdf");
        uploadedPaths.push(pdfStoragePath);

        if (files.cover && files.cover.data && files.cover.data.length > 0) {
          const covVal = sec.validateCoverImageUpload(files.cover);
          if (!covVal.valid) {
            throw Object.assign(new Error(covVal.error), { statusCode: 400 });
          }
          coverStoragePath = `covers/${meta.year}/${crypto.randomUUID()}.${covVal.ext}`;
          await sb.uploadStorageObject("laporan-kinerja", coverStoragePath, files.cover.data, covVal.ext === "png" ? "image/png" : "image/jpeg");
          uploadedPaths.push(coverStoragePath);
          coverFallback = false;
        }

        const inserted = await sb.restInsert("laporan_kinerja", {
          id: reportId,
          judul_laporan: meta.title,
          tahun_laporan: meta.year,
          deskripsi: meta.summary,
          nama_file_asli: sec.sanitizeDownloadFilename(pdfFile.filename || `${meta.title}.pdf`),
          nama_file_storage: storedPdfName,
          storage_path: pdfStoragePath,
          mime_type: "application/pdf",
          ukuran_file: pdfFile.data.length,
          status_publikasi: meta.statusPublikasi,
          uploaded_by: auth.profile.id,
          uploaded_by_username: auth.profile.username,
          cover_storage_path: coverStoragePath,
          cover_aspect_ratio: coverAspectRatio,
          cover_fallback: coverFallback,
          file_sha256: fileSha256
        });

        const row = Array.isArray(inserted) ? inserted[0] : inserted;
        sendJson(res, 201, { report: mapReportRow(row) }, corsHeaders);
      } catch (err) {
        if (uploadedPaths.length) {
          await sb.deleteStorageObjects("laporan-kinerja", uploadedPaths).catch(() => {});
        }
        throw err;
      }
      return;
    }

    const adminReportMatch = pathname.match(/^\/api\/admin\/reports\/([^/]+)$/);
    if (adminReportMatch && req.method === "DELETE") {
      const auth = await requireSupabaseAdmin(req, res);
      if (!auth) return;

      const reportId = decodeURIComponent(adminReportMatch[1]);
      const rows = await sb.restSelect("laporan_kinerja", `id=eq.${encodeURIComponent(reportId)}&limit=1`);
      const existing = Array.isArray(rows) ? rows[0] : null;
      if (!existing) {
        sendJson(res, 404, { error: "Laporan tidak ditemukan." }, corsHeaders);
        return;
      }

      await sb.restDelete("laporan_kinerja", `id=eq.${encodeURIComponent(reportId)}`);
      await sb.deleteStorageObjects("laporan-kinerja", [existing.storage_path, existing.cover_storage_path]).catch(() => {});
      sendJson(res, 200, { deleted: true }, corsHeaders);
      return;
    }

    if (pathname === "/api/admin/storage-cleanup" && req.method === "POST") {
      const auth = await requireSupabaseAdmin(req, res);
      if (!auth) return;

      const body = await parseJsonRequest(req, 16 * 1024);
      const rawPaths = Array.isArray(body.paths) ? body.paths : [];
      const safePaths = rawPaths
        .map((p) => String(p || "").trim())
        .filter((p) => /^(reports|covers)\/[a-zA-Z0-9._\-\/]+$/.test(p) && !p.includes(".."));

      if (!safePaths.length) {
        sendJson(res, 400, { ok: false, error: "Daftar path cleanup tidak valid." }, corsHeaders);
        return;
      }

      await sb.deleteStorageObjects("laporan-kinerja", safePaths);
      sendJson(res, 200, { ok: true, cleaned: safePaths.length }, corsHeaders);
      return;
    }

    /* -------------------- ADMIN USERS MANAGEMENT (SUPER_ADMIN ONLY) -------------------- */
    if (pathname === "/api/admin/users") {
      const auth = await requireSupabaseAdmin(req, res, { requireSuperAdmin: true });
      if (!auth) return;

      if (req.method === "GET") {
        const users = await sb.restSelect(
          "admin_profiles",
          "select=id,email,username,display_name,role,is_active,created_at,last_login_at&order=created_at.desc"
        );
        sendJson(res, 200, { ok: true, users: users || [] }, corsHeaders);
        return;
      }

      const body = await parseJsonRequest(req, 32 * 1024);

      if (req.method === "POST") {
        const email = String(body.email || "").trim().toLowerCase();
        const username = String(body.username || "").trim();
        const displayName = String(body.display_name || "").trim();
        const password = String(body.password || "");
        const role = body.role === "super_admin" ? "super_admin" : "admin";
        const isActive = body.is_active !== false;

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          sendJson(res, 400, { ok: false, error: "Format email administrator tidak valid." }, corsHeaders);
          return;
        }
        if (!/^[a-zA-Z0-9._-]{4,32}$/.test(username)) {
          sendJson(res, 400, { ok: false, error: "Username harus 4-32 karakter (huruf, angka, titik, _, -)." }, corsHeaders);
          return;
        }
        if (displayName.length < 3 || displayName.length > 100) {
          sendJson(res, 400, { ok: false, error: "Nama tampilan harus 3-100 karakter." }, corsHeaders);
          return;
        }
        const pwdErr = sec.validatePasswordStrength(password);
        if (pwdErr) {
          sendJson(res, 400, { ok: false, error: pwdErr }, corsHeaders);
          return;
        }

        const authCreated = await sb.supabaseRequest("/auth/v1/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            email_confirm: true,
            ban_duration: isActive ? "none" : "876000h",
            user_metadata: { username, display_name: displayName }
          })
        });

        const newUserId = authCreated?.user?.id || authCreated?.id;
        try {
          const inserted = await sb.restInsert("admin_profiles", {
            id: newUserId,
            email,
            username,
            display_name: displayName,
            role,
            is_active: isActive
          });
          await sb.addAuditLog({
            adminId: auth.profile.id,
            adminUsername: auth.profile.username,
            action: "CREATE_ADMIN_USER",
            targetType: "admin",
            targetId: newUserId,
            targetTitle: username,
            details: `Menambahkan akun administrator baru (${email}, role: ${role}).`
          });
          sendJson(res, 201, { ok: true, user: Array.isArray(inserted) ? inserted[0] : inserted }, corsHeaders);
        } catch (err) {
          await sb.supabaseRequest(`/auth/v1/admin/users/${encodeURIComponent(newUserId)}`, { method: "DELETE" }).catch(() => {});
          throw err;
        }
        return;
      }

      if (req.method === "PATCH") {
        const targetId = String(body.id || "").trim();
        if (!targetId) {
          sendJson(res, 400, { ok: false, error: "ID pengguna wajib disertakan." }, corsHeaders);
          return;
        }

        const existingRows = await sb.restSelect("admin_profiles", `id=eq.${encodeURIComponent(targetId)}&limit=1`);
        const targetUser = Array.isArray(existingRows) ? existingRows[0] : null;
        if (!targetUser) {
          sendJson(res, 404, { ok: false, error: "Pengguna tidak ditemukan." }, corsHeaders);
          return;
        }

        const username = body.username !== undefined ? String(body.username).trim() : targetUser.username;
        const displayName = body.display_name !== undefined ? String(body.display_name).trim() : targetUser.display_name;
        const role = body.role !== undefined ? (body.role === "super_admin" ? "super_admin" : "admin") : targetUser.role;
        const isActive = body.is_active !== undefined ? Boolean(body.is_active) : targetUser.is_active;
        const newPassword = body.password !== undefined ? String(body.password) : "";

        if (!/^[a-zA-Z0-9._-]{4,32}$/.test(username)) {
          sendJson(res, 400, { ok: false, error: "Username tidak valid." }, corsHeaders);
          return;
        }
        if (displayName.length < 3 || displayName.length > 100) {
          sendJson(res, 400, { ok: false, error: "Nama tampilan tidak valid." }, corsHeaders);
          return;
        }
        if (newPassword) {
          const pwdErr = sec.validatePasswordStrength(newPassword);
          if (pwdErr) {
            sendJson(res, 400, { ok: false, error: pwdErr }, corsHeaders);
            return;
          }
        }
        if (targetId === auth.profile.id && (!isActive || role !== "super_admin")) {
          sendJson(res, 400, { ok: false, error: "Tidak dapat menonaktifkan atau menurunkan role akun sendiri." }, corsHeaders);
          return;
        }

        const authUpdates = {
          ban_duration: isActive ? "none" : "876000h",
          user_metadata: { username, display_name: displayName }
        };
        if (newPassword) authUpdates.password = newPassword;

        await sb.supabaseRequest(`/auth/v1/admin/users/${encodeURIComponent(targetId)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(authUpdates)
        });

        const updated = await sb.restUpdate("admin_profiles", `id=eq.${encodeURIComponent(targetId)}`, {
          username,
          display_name: displayName,
          role,
          is_active: isActive
        });

        await sb.addAuditLog({
          adminId: auth.profile.id,
          adminUsername: auth.profile.username,
          action: "UPDATE_ADMIN_USER",
          targetType: "admin",
          targetId,
          targetTitle: username,
          details: `Memperbarui pengguna ${targetUser.email} (role: ${role}, aktif: ${isActive}).`
        });

        sendJson(res, 200, { ok: true, user: Array.isArray(updated) ? updated[0] : updated }, corsHeaders);
        return;
      }

      if (req.method === "DELETE") {
        const targetId = String(body.id || parsedUrl.searchParams.get("id") || "").trim();
        if (!targetId || targetId === auth.profile.id) {
          sendJson(res, 400, { ok: false, error: "ID pengguna tidak valid atau merupakan akun Anda sendiri." }, corsHeaders);
          return;
        }
        const existingRows = await sb.restSelect("admin_profiles", `id=eq.${encodeURIComponent(targetId)}&limit=1`);
        const targetUser = Array.isArray(existingRows) ? existingRows[0] : null;
        if (!targetUser) {
          sendJson(res, 404, { ok: false, error: "Pengguna tidak ditemukan." }, corsHeaders);
          return;
        }
        await sb.supabaseRequest(`/auth/v1/admin/users/${encodeURIComponent(targetId)}`, { method: "DELETE" });
        await sb.addAuditLog({
          adminId: auth.profile.id,
          adminUsername: auth.profile.username,
          action: "DELETE_ADMIN_USER",
          targetType: "admin",
          targetId,
          targetTitle: targetUser.username,
          details: `Menghapus akun administrator ${targetUser.email}.`
        });
        sendJson(res, 200, { ok: true, deleted: true }, corsHeaders);
        return;
      }
    }

    /* -------------------- PUBLIC CONTACT FORM ROUTE -------------------- */
    if (pathname === "/api/contact" && req.method === "POST") {
      const rate = mailer.checkContactRateLimit(clientIp, 5, 15 * 60 * 1000);
      if (!rate.allowed) {
        sendJson(
          res,
          429,
          { ok: false, error: "Terlalu banyak pengiriman pesan. Silakan coba kembali beberapa saat lagi." },
          { ...corsHeaders, "Retry-After": String(rate.retryAfterSeconds) }
        );
        return;
      }

      const body = await parseJsonRequest(req, 32 * 1024);
      const validation = mailer.validateContactPayload(body);
      if (validation.error) {
        sendJson(res, 400, { ok: false, error: validation.error }, corsHeaders);
        return;
      }

      let idPengaduan = null;
      let savedToDb = false;

      if (sb.isAdminApiReady()) {
        try {
          const baseRow = {
            nama: validation.data.nama,
            instansi: validation.data.instansi === "-" ? null : validation.data.instansi,
            email: validation.data.kontak,
            topik: validation.data.topik,
            pesan: validation.data.pesan || null,
            status_pengaduan: "Baru",
            email_terkirim: false,
            ip_address: clientIp.slice(0, 45)
          };
          let inserted;
          try {
            inserted = await sb.restInsert("pengaduan", {
              ...baseRow,
              ...(validation.data.telepon ? { telepon: validation.data.telepon } : {})
            });
          } catch (colErr) {
            if (validation.data.telepon && /telepon/i.test(colErr.message || "")) {
              inserted = await sb.restInsert("pengaduan", baseRow);
            } else {
              throw colErr;
            }
          }
          const row = Array.isArray(inserted) ? inserted[0] : inserted;
          idPengaduan = row?.id || null;
          savedToDb = Boolean(idPengaduan);
        } catch (dbErr) {
          console.error("[Contact Supabase DB Error]", dbErr.message);
        }
      }

      let emailSent = false;
      if (mailer.isMailConfigured()) {
        try {
          await mailer.sendSmtpEmail(validation.data);
          emailSent = true;
          if (savedToDb && idPengaduan) {
            await sb.restUpdate("pengaduan", `id=eq.${idPengaduan}`, { email_terkirim: true }).catch(() => {});
          }
        } catch (mailErr) {
          console.error("[Contact SMTP Error]", mailErr.message);
        }
      }

      if (!savedToDb && !emailSent) {
        sendJson(
          res,
          503,
          {
            ok: false,
            saved_to_db: false,
            email_sent: false,
            error: "Layanan penyimpanan pengaduan dan email belum dikonfigurasi. Silakan hubungi email resmi upt_padang@postel.go.id."
          },
          corsHeaders
        );
        return;
      }

      sendJson(
        res,
        200,
        {
          ok: true,
          saved_to_db: savedToDb,
          email_sent: emailSent,
          id_pengaduan: idPengaduan,
          message: savedToDb
            ? emailSent
              ? `Pengaduan Anda berhasil disimpan (ID #${idPengaduan}) dan notifikasi email telah dikirim.`
              : `Pengaduan Anda berhasil disimpan ke sistem (ID #${idPengaduan}). Terima kasih telah menghubungi Balmon Padang.`
            : "Pesan Anda berhasil dikirim melalui email. Terima kasih telah menghubungi Balmon Padang."
        },
        corsHeaders
      );
      return;
    }

    /* -------------------- ADMIN PAGES -------------------- */
    if (pathname === "/admin" || pathname === "/admin/") {
      sendRedirect(res, "/admin/login.html");
      return;
    }

    if (pathname === "/admin/dashboard.html" || pathname === "/admin/login.html") {
      serveStaticFile(pathname, res, true);
      return;
    }

    /* -------------------- STATIC PUBLIC WEBSITE FILES -------------------- */
    serveStaticFile(pathname, res, false);
  } catch (err) {
    const status = err.statusCode || 500;
    sendJson(res, status, { error: err.message || "Terjadi kesalahan pada server." }, corsHeaders);
  }
});

server.requestTimeout = REQUEST_TIMEOUT_MS;
server.headersTimeout = Math.min(60000, REQUEST_TIMEOUT_MS);

server.on("error", (err) => {
  if (err && err.code === "EADDRINUSE") {
    console.error(`[ERROR] Port ${PORT} sudah digunakan oleh proses lain.`);
  } else if (err && err.code === "EACCES") {
    console.error(`[ERROR] Tidak memiliki izin untuk menggunakan port ${PORT}.`);
  } else {
    console.error("[ERROR SERVER]", err?.message || err);
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`Server Balmon SFRID Kelas II Padang berjalan di http://localhost:${PORT}`);
});
