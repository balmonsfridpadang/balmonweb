#!/usr/bin/env node
"use strict";

/**
 * Skrip Migrasi Data SQLite Lokal + Storage File ke Supabase Cloud
 * - Membaca database SQLite lama secara READ-ONLY (tidak menghapus atau mengubah data lama)
 * - Mengunggah file PDF & gambar cover ke Supabase Private Storage bucket `laporan-kinerja`
 * - Memigrasikan metadata ke tabel PostgreSQL `public.laporan_kinerja`
 * - Opsional membuat / menautkan akun admin pertama di Supabase Auth + `public.admin_profiles`
 *
 * Penggunaan:
 *   node scripts/migrate-sqlite-to-supabase.js --dry-run
 *   node scripts/migrate-sqlite-to-supabase.js --admin-email=admin@balmon.go.id --admin-password=PasswordKuat123!
 */

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");

const ROOT_DIR = path.resolve(__dirname, "..");

function loadDotEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    dbPath: "",
    storageDir: "",
    adminEmail: "",
    adminPassword: "",
    adminUsername: "",
    adminDisplayName: "Administrator Balmon Padang"
  };

  for (const arg of argv) {
    if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg.startsWith("--db=")) {
      opts.dbPath = arg.slice(5).trim();
    } else if (arg.startsWith("--storage-dir=")) {
      opts.storageDir = arg.slice(14).trim();
    } else if (arg.startsWith("--admin-email=")) {
      opts.adminEmail = arg.slice(14).trim();
    } else if (arg.startsWith("--admin-password=")) {
      opts.adminPassword = arg.slice(17);
    } else if (arg.startsWith("--admin-username=")) {
      opts.adminUsername = arg.slice(17).trim();
    } else if (arg.startsWith("--admin-name=")) {
      opts.adminDisplayName = arg.slice(13).trim();
    }
  }

  return opts;
}

function resolveLocalFile(storageDir, relPath) {
  if (!relPath) return "";
  const cleanRel = String(relPath).replace(/^[\\/]+/, "");
  const candidates = [
    path.resolve(storageDir, cleanRel),
    path.resolve(ROOT_DIR, cleanRel),
    path.resolve(storageDir, "reports", path.basename(cleanRel)),
    path.resolve(storageDir, "pdfs", path.basename(cleanRel)),
    path.resolve(storageDir, "covers", path.basename(cleanRel))
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return "";
}

function computeSha256(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function inferCoverMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  return "image/jpeg";
}

function encodeStoragePath(storagePath) {
  return String(storagePath)
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

class SupabaseAdminApi {
  constructor(url, serviceRoleKey) {
    this.baseUrl = String(url || "").trim().replace(/\/+$/, "");
    this.key = String(serviceRoleKey || "").trim();
  }

  headers(extra = {}) {
    return {
      apikey: this.key,
      Authorization: `Bearer ${this.key}`,
      ...extra
    };
  }

  async requestJson(endpointPath, options = {}) {
    const res = await fetch(`${this.baseUrl}${endpointPath}`, {
      ...options,
      headers: this.headers(options.headers || {})
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch (_) {
      json = { raw: text };
    }
    if (!res.ok) {
      const msg = json?.msg || json?.message || json?.error_description || json?.error || `HTTP ${res.status}`;
      const err = new Error(`${endpointPath} -> ${msg}`);
      err.status = res.status;
      err.body = json;
      throw err;
    }
    return json;
  }

  async uploadObject(bucket, objectPath, fileBuffer, contentType) {
    const encoded = encodeStoragePath(objectPath);
    const res = await fetch(`${this.baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encoded}`, {
      method: "POST",
      headers: this.headers({
        "Content-Type": contentType,
        "x-upsert": "true"
      }),
      body: fileBuffer
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Gagal upload Storage ${bucket}/${objectPath} (HTTP ${res.status}): ${txt}`);
    }
  }

  async findAuthUserByEmail(email) {
    const targetLower = String(email).trim().toLowerCase();
    for (let page = 1; page <= 10; page++) {
      const data = await this.requestJson(`/auth/v1/admin/users?page=${page}&per_page=100`, {
        method: "GET"
      });
      const users = Array.isArray(data?.users) ? data.users : [];
      const found = users.find((u) => String(u.email || "").toLowerCase() === targetLower);
      if (found) return found;
      if (users.length < 100) break;
    }
    return null;
  }

  async ensureAdminUser({ email, password, username, displayName }) {
    let user = await this.findAuthUserByEmail(email);
    if (!user) {
      if (!password || password.length < 8) {
        throw new Error(
          "User Auth belum ada di Supabase. Berikan --admin-password=<minimal 8 karakter> untuk membuat user admin."
        );
      }
      const created = await this.requestJson("/auth/v1/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            username,
            display_name: displayName
          }
        })
      });
      user = created?.user || created;
    }

    if (!user?.id) {
      throw new Error("Gagal memperoleh UUID user dari Supabase Auth.");
    }

    await this.requestJson("/rest/v1/admin_profiles?on_conflict=id", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation"
      },
      body: JSON.stringify([
        {
          id: user.id,
          email,
          username: username || email.split("@")[0],
          display_name: displayName,
          role: "super_admin",
          is_active: true
        }
      ])
    });

    return user;
  }
}

async function main() {
  loadDotEnv(path.join(ROOT_DIR, ".env"));
  const opts = parseArgs(process.argv.slice(2));

  const storageDir = path.resolve(ROOT_DIR, opts.storageDir || process.env.STORAGE_DIR || "./storage_private");
  const dbPath = path.resolve(ROOT_DIR, opts.dbPath || process.env.DB_PATH || "./storage_private/balmon.sqlite");

  console.log("=== Migrasi SQLite -> Supabase Balmon Padang ===");
  console.log("Mode         :", opts.dryRun ? "DRY-RUN (Simulasi tanpa menulis ke cloud)" : "EKSEKUSI LIVE KE SUPABASE");
  console.log("SQLite Path  :", dbPath);
  console.log("Storage Dir  :", storageDir);

  if (!fs.existsSync(dbPath)) {
    throw new Error(`File database SQLite tidak ditemukan: ${dbPath}`);
  }

  const db = new DatabaseSync(dbPath, { readOnly: true });
  const hasTable = (name) =>
    Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type IN ('table','view') AND name = ?").get(name));

  const reports = hasTable("laporan_kinerja")
    ? db.prepare("SELECT * FROM laporan_kinerja ORDER BY tahun_laporan DESC, created_at DESC").all()
    : [];
  const admins = hasTable("admins")
    ? db.prepare("SELECT id, username, display_name, role, is_active, created_at FROM admins").all()
    : [];
  const auditCountRow = hasTable("audit_logs")
    ? db.prepare("SELECT COUNT(*) AS cnt FROM audit_logs").get()
    : { cnt: 0 };

  console.log(`Ringkasan SQLite: ${reports.length} laporan_kinerja | ${admins.length} admins | ${auditCountRow?.cnt || 0} audit_logs`);

  const preparedReports = reports.map((row) => {
    const localPdfPath = resolveLocalFile(storageDir, row.storage_path || row.nama_file_storage);
    const localCoverPath = !row.cover_fallback ? resolveLocalFile(storageDir, row.cover_storage_path) : "";
    const actualSha = localPdfPath ? computeSha256(localPdfPath) : row.file_sha256 || "";
    const actualSize = localPdfPath ? fs.statSync(localPdfPath).size : Number(row.ukuran_file || 0);
    const year = String(row.tahun_laporan || new Date().getFullYear());
    const storageFileName = row.nama_file_storage || (localPdfPath ? path.basename(localPdfPath) : `${crypto.randomUUID()}.pdf`);
    const targetPdfPath = `reports/${year}/${storageFileName}`;
    const targetCoverPath = localCoverPath ? `covers/${year}/${path.basename(localCoverPath)}` : "";

    return {
      row,
      localPdfPath,
      localCoverPath,
      actualSha,
      actualSize,
      storageFileName,
      targetPdfPath,
      targetCoverPath
    };
  });

  for (const item of preparedReports) {
    console.log(
      ` - [${item.row.status_publikasi}] (${item.row.tahun_laporan}) "${item.row.judul_laporan}" | PDF: ${
        item.localPdfPath ? path.basename(item.localPdfPath) : "TIDAK DITEMUKAN"
      } (${item.actualSize} B) | Cover: ${item.localCoverPath ? path.basename(item.localCoverPath) : "fallback"}`
    );
  }

  if (opts.dryRun) {
    console.log("Dry-run selesai. Database SQLite dan file lokal tidak diubah sama sekali.");
    return;
  }

  const supabaseUrl = (process.env.SUPABASE_URL || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!supabaseUrl || !serviceRoleKey || serviceRoleKey.includes("YOUR_SUPABASE")) {
    throw new Error(
      "SUPABASE_URL dan SUPABASE_SECRET_KEY (atau SUPABASE_SERVICE_ROLE_KEY) wajib diisi di environment / file .env untuk menjalankan migrasi live."
    );
  }

  const api = new SupabaseAdminApi(supabaseUrl, serviceRoleKey);
  let migratedAdminUser = null;

  if (opts.adminEmail) {
    const sqliteAdmin = admins[0] || {};
    migratedAdminUser = await api.ensureAdminUser({
      email: opts.adminEmail,
      password: opts.adminPassword,
      username: opts.adminUsername || sqliteAdmin.username || "adminbalmon",
      displayName: opts.adminDisplayName || sqliteAdmin.display_name || "Administrator Balmon Padang"
    });
    console.log(`Admin Supabase siap: ${migratedAdminUser.email} (ID: ${migratedAdminUser.id})`);
  }

  const existingRows = await api.requestJson(
    "/rest/v1/laporan_kinerja?select=id,judul_laporan,tahun_laporan,file_sha256",
    { method: "GET" }
  );
  const existingHashes = new Set((existingRows || []).map((r) => r.file_sha256).filter(Boolean));
  const existingTitleYears = new Set(
    (existingRows || []).map((r) => `${String(r.judul_laporan).trim().toLowerCase()}::${r.tahun_laporan}`)
  );

  let insertedCount = 0;
  let skippedCount = 0;

  for (const item of preparedReports) {
    if (!item.localPdfPath) {
      console.warn(`SKIP [${item.row.judul_laporan}]: File PDF lokal tidak ditemukan.`);
      skippedCount++;
      continue;
    }

    const tyKey = `${String(item.row.judul_laporan || "").trim().toLowerCase()}::${item.row.tahun_laporan}`;
    if ((item.actualSha && existingHashes.has(item.actualSha)) || existingTitleYears.has(tyKey)) {
      console.log(`SKIP (sudah ada di Supabase): ${item.row.judul_laporan} (${item.row.tahun_laporan})`);
      skippedCount++;
      continue;
    }

    const pdfBuf = fs.readFileSync(item.localPdfPath);
    await api.uploadObject("laporan-kinerja", item.targetPdfPath, pdfBuf, "application/pdf");

    let uploadedCoverPath = "";
    if (item.localCoverPath && item.targetCoverPath) {
      const covBuf = fs.readFileSync(item.localCoverPath);
      await api.uploadObject("laporan-kinerja", item.targetCoverPath, covBuf, inferCoverMime(item.localCoverPath));
      uploadedCoverPath = item.targetCoverPath;
    }

    const payload = {
      judul_laporan: item.row.judul_laporan,
      tahun_laporan: Number(item.row.tahun_laporan),
      deskripsi: item.row.deskripsi || "",
      nama_file_asli: item.row.nama_file_asli,
      nama_file_storage: item.storageFileName,
      storage_path: item.targetPdfPath,
      mime_type: item.row.mime_type || "application/pdf",
      ukuran_file: item.actualSize,
      status_publikasi: item.row.status_publikasi === "draft" ? "draft" : "published",
      uploaded_by: migratedAdminUser ? migratedAdminUser.id : null,
      uploaded_by_username: migratedAdminUser?.email || item.row.uploaded_by_username || "adminbalmon",
      cover_storage_path: uploadedCoverPath,
      cover_aspect_ratio: item.row.cover_aspect_ratio || "3 / 4",
      cover_fallback: uploadedCoverPath ? false : true,
      file_sha256: item.actualSha || null,
      created_at: item.row.created_at || new Date().toISOString(),
      updated_at: item.row.updated_at || new Date().toISOString()
    };

    await api.requestJson("/rest/v1/laporan_kinerja", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify(payload)
    });

    if (item.actualSha) existingHashes.add(item.actualSha);
    existingTitleYears.add(tyKey);
    insertedCount++;
    console.log(`MIGRATED: ${item.row.judul_laporan} (${item.row.tahun_laporan})`);
  }

  const finalRows = await api.requestJson("/rest/v1/laporan_kinerja?select=id", { method: "GET" });
  console.log("=== Selesai ===");
  console.log(`Berhasil dimigrasikan : ${insertedCount}`);
  console.log(`Dilewati              : ${skippedCount}`);
  console.log(`Total di Supabase DB  : ${Array.isArray(finalRows) ? finalRows.length : "?"} baris`);
  console.log("Catatan: Database SQLite lokal & folder storage_private tetap utuh sebagai cadangan.");
}

main().catch((err) => {
  console.error("Error migrasi:", err?.message || err);
  process.exit(1);
});
