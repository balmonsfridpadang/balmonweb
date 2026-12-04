#!/usr/bin/env node
/* ==========================================================================
   PEMULIHAN TERKOORDINASI: DATABASE SQLITE + PENYIMPANAN FILE PDF LAPORAN
   Catatan: Hentikan server.js terlebih dahulu sebelum menjalankan restore.
   Penggunaan:
     node scripts/restore-reports.js --from=/path/to/backup-YYYYMMDD-HHmmss --force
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

function copyDirSync(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true, mode: 0o750 });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
      try {
        fs.chmodSync(d, 0o640);
      } catch (_) {}
    }
  }
}

function rmDirContentsIfExists(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
}

function main() {
  loadDotEnv();

  const fromArg = process.argv.find((a) => a.startsWith("--from="));
  const force = process.argv.includes("--force");
  if (!fromArg) {
    console.error("Penggunaan: node scripts/restore-reports.js --from=<folder_backup> --force");
    process.exit(1);
  }

  const snapshotDir = path.resolve(fromArg.slice("--from=".length));
  const manifestPath = path.join(snapshotDir, "manifest.json");
  const backupDbPath = path.join(snapshotDir, "balmon.sqlite");
  const backupStorageDir = path.join(snapshotDir, "storage");

  if (!fs.existsSync(manifestPath) || !fs.existsSync(backupDbPath)) {
    console.error(`[GAGAL] Folder backup tidak valid (manifest.json atau balmon.sqlite tidak ditemukan): ${snapshotDir}`);
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (sha256File(backupDbPath) !== manifest.dbSha256) {
    console.error("[GAGAL] Checksum SHA-256 balmon.sqlite pada backup tidak cocok (file korup).");
    process.exit(1);
  }

  for (const item of manifest.files || []) {
    const fileFull = path.join(backupStorageDir, item.relativePath);
    if (!fs.existsSync(fileFull) || sha256File(fileFull) !== item.sha256) {
      console.error(`[GAGAL] Verifikasi checksum gagal untuk file backup: ${item.relativePath}`);
      process.exit(1);
    }
  }

  // Verifikasi integritas SQLite backup sebelum restore
  const verifyDb = new DatabaseSync(backupDbPath);
  try {
    const check = verifyDb.prepare("PRAGMA integrity_check").get();
    if (!check || check.integrity_check !== "ok") {
      console.error("[GAGAL] PRAGMA integrity_check pada backup database gagal.");
      process.exit(1);
    }
  } finally {
    verifyDb.close();
  }

  const rootDir = path.join(__dirname, "..");
  const storageDir = path.resolve(process.env.STORAGE_DIR || path.join(rootDir, "storage_private"));
  const dbPath = path.resolve(process.env.DB_PATH || path.join(storageDir, "balmon.sqlite"));
  const backupRoot = path.resolve(process.env.BACKUP_DIR || path.join(storageDir, "backups"));

  if (!force) {
    console.log("\n[SIMULASI VERIFIKASI BACKUP OK]");
    console.log(`Backup sumber  : ${snapshotDir}`);
    console.log(`Target DB      : ${dbPath}`);
    console.log(`Target Storage : ${storageDir}`);
    console.log("Tambahkan flag --force untuk mengeksekusi pemulihan (pastikan server.js sedang berhenti).\n");
    process.exit(0);
  }

  // Simpan safety backup kondisi saat ini sebelum ditimpa
  const safetyDir = path.join(backupRoot, `pre-restore-${Date.now()}`);
  fs.mkdirSync(safetyDir, { recursive: true, mode: 0o750 });
  if (fs.existsSync(dbPath)) {
    fs.copyFileSync(dbPath, path.join(safetyDir, "balmon.sqlite"));
  }
  for (const sub of ["reports", "covers", "pdfs"]) {
    copyDirSync(path.join(storageDir, sub), path.join(safetyDir, "storage", sub));
  }

  // Hapus file WAL/SHM lama agar SQLite membaca database hasil restore secara bersih
  for (const suffix of ["", "-wal", "-shm"]) {
    const target = `${dbPath}${suffix}`;
    if (fs.existsSync(target)) fs.unlinkSync(target);
  }

  fs.mkdirSync(path.dirname(dbPath), { recursive: true, mode: 0o750 });
  fs.copyFileSync(backupDbPath, dbPath);

  for (const sub of ["reports", "covers", "pdfs"]) {
    const targetSub = path.join(storageDir, sub);
    rmDirContentsIfExists(targetSub);
    const sourceSub = path.join(backupStorageDir, sub);
    if (fs.existsSync(sourceSub)) {
      copyDirSync(sourceSub, targetSub);
    } else if (sub !== "pdfs") {
      fs.mkdirSync(targetSub, { recursive: true, mode: 0o750 });
    }
  }

  console.log("\n=== PEMULIHAN (RESTORE) BERHASIL ===");
  console.log(`Dipulihkan dari : ${snapshotDir}`);
  console.log(`Safety backup   : ${safetyDir}`);
  console.log(`Database aktif  : ${dbPath}`);
  console.log(`File dipulihkan : ${(manifest.files || []).length} file\n`);
}

try {
  main();
} catch (err) {
  console.error("[ERROR RESTORE]", err.message || err);
  process.exit(1);
}
