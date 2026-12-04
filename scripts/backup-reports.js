#!/usr/bin/env node
/* ==========================================================================
   BACKUP TERKOORDINASI: DATABASE SQLITE + PENYIMPANAN FILE PDF LAPORAN
   Penggunaan:
     node scripts/backup-reports.js
     node scripts/backup-reports.js --out=/path/to/backup_folder
   ========================================================================== */

"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");

function loadDotEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim();
    if (!(k in process.env)) process.env[k] = v;
  }
}

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

function copyDirRecursive(srcDir, destDir, baseRoot, fileManifest) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true, mode: 0o750 });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === ".htaccess" || entry.name.includes(".tmp-")) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath, baseRoot, fileManifest);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      const rel = path.relative(baseRoot, srcPath).replace(/\\/g, "/");
      fileManifest.push({
        relativePath: rel,
        size: fs.statSync(destPath).size,
        sha256: sha256File(destPath)
      });
    }
  }
}

function formatTimestampForDir(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    "-",
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join("");
}

function main() {
  loadDotEnv();

  const rootDir = path.join(__dirname, "..");
  const storageDir = path.resolve(process.env.STORAGE_DIR || path.join(rootDir, "storage_private"));
  const dbPath = path.resolve(process.env.DB_PATH || path.join(storageDir, "balmon.sqlite"));
  const backupRoot = path.resolve(process.env.BACKUP_DIR || path.join(storageDir, "backups"));

  const outArg = process.argv.find((a) => a.startsWith("--out="));
  const snapshotDir = outArg
    ? path.resolve(outArg.slice("--out=".length))
    : path.join(backupRoot, `backup-${formatTimestampForDir()}`);

  if (!fs.existsSync(dbPath)) {
    console.error(`[GAGAL] File database tidak ditemukan: ${dbPath}`);
    process.exit(1);
  }
  if (fs.existsSync(snapshotDir)) {
    console.error(`[GAGAL] Direktori tujuan backup sudah ada: ${snapshotDir}`);
    process.exit(1);
  }

  fs.mkdirSync(snapshotDir, { recursive: true, mode: 0o750 });
  const backupDbPath = path.join(snapshotDir, "balmon.sqlite");
  const backupStorageDir = path.join(snapshotDir, "storage");

  const db = new DatabaseSync(dbPath);
  try {
    const escapedTarget = backupDbPath.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escapedTarget}'`);
  } finally {
    db.close();
  }

  const fileManifest = [];
  for (const sub of ["reports", "covers", "pdfs"]) {
    copyDirRecursive(path.join(storageDir, sub), path.join(backupStorageDir, sub), storageDir, fileManifest);
  }

  // Verifikasi konsistensi metadata DB snapshot terhadap file yang ikut ter-backup
  const snapDb = new DatabaseSync(backupDbPath);
  const missingFiles = [];
  let reportRows = [];
  try {
    const hasTable = snapDb
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'laporan_kinerja'")
      .get();
    if (hasTable) {
      reportRows = snapDb
        .prepare("SELECT id, judul_laporan, tahun_laporan, storage_path, status_publikasi FROM laporan_kinerja")
        .all();
      for (const row of reportRows) {
        const expected = path.join(backupStorageDir, String(row.storage_path || "").replace(/\\/g, "/"));
        if (!row.storage_path || !fs.existsSync(expected)) {
          missingFiles.push({ id: row.id, title: row.judul_laporan, storagePath: row.storage_path });
        }
      }
    }
  } finally {
    snapDb.close();
  }

  const manifest = {
    createdAt: new Date().toISOString(),
    dbFile: "balmon.sqlite",
    dbSize: fs.statSync(backupDbPath).size,
    dbSha256: sha256File(backupDbPath),
    totalReportRecords: reportRows.length,
    totalStorageFiles: fileManifest.length,
    missingFiles,
    files: fileManifest
  };

  fs.writeFileSync(path.join(snapshotDir, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");

  console.log("\n=== BACKUP TERKOORDINASI BERHASIL ===");
  console.log(`Folder Backup  : ${snapshotDir}`);
  console.log(`Database       : ${backupDbPath} (${manifest.dbSize} bytes)`);
  console.log(`Total Laporan  : ${manifest.totalReportRecords} record`);
  console.log(`Total File     : ${manifest.totalStorageFiles} file (PDF + Cover)`);
  if (missingFiles.length > 0) {
    console.warn(`[PERINGATAN] Terdapat ${missingFiles.length} record laporan yang file fisiknya tidak ditemukan.`);
  }
  console.log("Simpan salinan folder backup ini di lokasi eksternal/terpisah dari server utama.\n");
}

try {
  main();
} catch (err) {
  console.error("[ERROR BACKUP]", err.message || err);
  process.exit(1);
}
