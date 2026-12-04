/* ==========================================================================
   DATABASE LAYER (SQLite via node:sqlite + Prepared Statements)
   ========================================================================== */

"use strict";

const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

let dbInstance = null;

function initDb(dbPath) {
  if (dbInstance) return dbInstance;

  const resolvedPath = path.resolve(dbPath);
  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });

  const db = new DatabaseSync(resolvedPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL UNIQUE,
      admin_id INTEGER NOT NULL,
      csrf_token TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      created_at TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS laporan_kinerja (
      id TEXT PRIMARY KEY,
      judul_laporan TEXT NOT NULL,
      tahun_laporan INTEGER NOT NULL,
      deskripsi TEXT NOT NULL DEFAULT '',
      nama_file_asli TEXT NOT NULL,
      nama_file_storage TEXT NOT NULL,
      storage_path TEXT NOT NULL,
      mime_type TEXT NOT NULL DEFAULT 'application/pdf',
      ukuran_file INTEGER NOT NULL,
      status_publikasi TEXT NOT NULL DEFAULT 'draft' CHECK (status_publikasi IN ('draft', 'published')),
      uploaded_by INTEGER,
      uploaded_by_username TEXT,
      cover_storage_path TEXT NOT NULL DEFAULT '',
      cover_aspect_ratio TEXT NOT NULL DEFAULT '3 / 4',
      cover_fallback INTEGER NOT NULL DEFAULT 0,
      file_sha256 TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (uploaded_by) REFERENCES admins(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_laporan_tahun ON laporan_kinerja(tahun_laporan);
    CREATE INDEX IF NOT EXISTS idx_laporan_status ON laporan_kinerja(status_publikasi);
    CREATE INDEX IF NOT EXISTS idx_laporan_status_tahun ON laporan_kinerja(status_publikasi, tahun_laporan DESC, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_laporan_uploaded_by ON laporan_kinerja(uploaded_by);

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER,
      admin_username TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT,
      target_title TEXT,
      details TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);

    CREATE TABLE IF NOT EXISTS login_attempts (
      attempt_key TEXT PRIMARY KEY,
      count INTEGER NOT NULL DEFAULT 0,
      first_attempt_at INTEGER NOT NULL,
      blocked_until INTEGER NOT NULL DEFAULT 0
    );
  `);

  migrateLegacyReportsTable(db);

  // Pertahankan kompatibilitas baca pada nama `reports` sebagai VIEW di atas `laporan_kinerja`
  db.exec(`
    CREATE VIEW IF NOT EXISTS reports AS
    SELECT
      id,
      judul_laporan AS title,
      tahun_laporan AS year,
      deskripsi AS summary,
      nama_file_asli AS original_filename,
      nama_file_storage AS stored_pdf_name,
      cover_storage_path AS stored_cover_name,
      cover_aspect_ratio,
      cover_fallback,
      ukuran_file AS file_size,
      file_sha256,
      uploaded_by AS created_by_admin_id,
      uploaded_by_username AS created_by_username,
      status_publikasi,
      created_at,
      updated_at
    FROM laporan_kinerja;
  `);

  dbInstance = db;
  return db;
}

function migrateLegacyReportsTable(db) {
  const legacyTable = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'reports'")
    .get();
  if (!legacyTable) return;

  const legacyRows = db.prepare("SELECT * FROM reports").all();
  db.exec("BEGIN IMMEDIATE");
  try {
    if (legacyRows.length > 0) {
      const insertStmt = db.prepare(`
        INSERT OR IGNORE INTO laporan_kinerja (
          id, judul_laporan, tahun_laporan, deskripsi,
          nama_file_asli, nama_file_storage, storage_path, mime_type, ukuran_file,
          status_publikasi, uploaded_by, uploaded_by_username,
          cover_storage_path, cover_aspect_ratio, cover_fallback, file_sha256,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'application/pdf', ?, 'published', ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const row of legacyRows) {
        const pdfName = path.basename(String(row.stored_pdf_name || ""));
        const coverName = row.stored_cover_name ? path.basename(String(row.stored_cover_name)) : "";
        const storagePath = pdfName ? `pdfs/${pdfName}` : "";
        const coverStoragePath = coverName ? `covers/${coverName}` : "";
        insertStmt.run(
          row.id,
          row.title,
          row.year,
          row.summary || "",
          row.original_filename || `${row.title}.pdf`,
          pdfName,
          storagePath,
          Number(row.file_size || 0),
          row.created_by_admin_id ?? null,
          row.created_by_username || null,
          coverStoragePath,
          row.cover_aspect_ratio || "3 / 4",
          Number(row.cover_fallback || 0),
          row.file_sha256 || "",
          row.created_at || new Date().toISOString(),
          row.updated_at || new Date().toISOString()
        );
      }
    }
    db.exec("DROP TABLE reports");
    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch (_) {}
    throw err;
  }
}

function getDb() {
  if (!dbInstance) {
    throw new Error("Database belum diinisialisasi.");
  }
  return dbInstance;
}

function addAuditLog({ adminId = null, adminUsername, action, targetType, targetId = null, targetTitle = null, details = "", ipAddress = "" }) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO audit_logs (admin_id, admin_username, action, target_type, target_id, target_title, details, ip_address, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    adminId,
    String(adminUsername || "system"),
    String(action),
    String(targetType),
    targetId ? String(targetId) : null,
    targetTitle ? String(targetTitle) : null,
    String(details || ""),
    String(ipAddress || ""),
    new Date().toISOString()
  );
}

module.exports = {
  initDb,
  getDb,
  addAuditLog
};
