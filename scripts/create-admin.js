#!/usr/bin/env node
/* ==========================================================================
   PROSEDUR PEMBUATAN AKUN ADMINISTRATOR PERTAMA (AMAN & TERENKRIPSI ARGON2ID)
   Penggunaan:
     node scripts/create-admin.js
   Atau via environment variables:
     ADMIN_USERNAME=... ADMIN_PASSWORD=... node scripts/create-admin.js
   ========================================================================== */

"use strict";

const path = require("path");
const readline = require("readline");
const { initDb, addAuditLog } = require("../backend/db");
const { hashPassword, validatePasswordStrength } = require("../backend/security");

function loadDotEnv() {
  const fs = require("fs");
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

function askQuestion(rl, prompt) {
  return new Promise((resolve) => rl.question(prompt, resolve));
}

function askHiddenPassword(prompt) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    stdout.write(prompt);

    if (!stdin.isTTY) {
      const rl = readline.createInterface({ input: stdin, output: stdout });
      rl.question("", (ans) => {
        rl.close();
        resolve(ans);
      });
      return;
    }

    let password = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    function onData(ch) {
      if (ch === "\n" || ch === "\r" || ch === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\n");
        resolve(password);
      } else if (ch === "\u0003") {
        process.exit(1);
      } else if (ch === "\u007f" || ch === "\b") {
        if (password.length > 0) {
          password = password.slice(0, -1);
          stdout.write("\b \b");
        }
      } else {
        password += ch;
        stdout.write("*");
      }
    }
    stdin.on("data", onData);
  });
}

async function main() {
  loadDotEnv();
  const rootDir = path.join(__dirname, "..");
  const storageDir = path.resolve(process.env.STORAGE_DIR || path.join(rootDir, "storage_private"));
  const dbPath = path.resolve(process.env.DB_PATH || path.join(storageDir, "balmon.sqlite"));
  const db = initDb(dbPath);

  let username = (process.env.ADMIN_USERNAME || "").trim();
  let displayName = (process.env.ADMIN_DISPLAY_NAME || "").trim();
  let password = process.env.ADMIN_PASSWORD || "";

  if (!username || !password) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    console.log("\n=== Pembuatan Akun Administrator Balmon SFRID Kelas II Padang ===");
    console.log("Syarat password: minimal 12 karakter (huruf besar, huruf kecil, angka, simbol).\n");

    if (!username) {
      username = (await askQuestion(rl, "Username administrator (4-32 karakter, huruf/angka/._-): ")).trim();
    }
    if (!displayName) {
      displayName = (await askQuestion(rl, "Nama tampilan administrator (mis. Pengelola Website): ")).trim();
    }
    rl.close();

    if (!password) {
      password = await askHiddenPassword("Password administrator: ");
      const confirm = await askHiddenPassword("Ulangi password: ");
      if (password !== confirm) {
        console.error("\n[GAGAL] Konfirmasi password tidak cocok.");
        process.exit(1);
      }
    }
  }

  if (!/^[a-zA-Z0-9._-]{4,32}$/.test(username)) {
    console.error("\n[GAGAL] Username harus 4-32 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.");
    process.exit(1);
  }

  const strengthErr = validatePasswordStrength(password);
  if (strengthErr) {
    console.error(`\n[GAGAL] ${strengthErr}`);
    process.exit(1);
  }

  const existing = db.prepare("SELECT id FROM admins WHERE username = ?").get(username);
  if (existing) {
    console.error(`\n[GAGAL] Username "${username}" sudah terdaftar.`);
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();
  const finalDisplay = displayName || username;

  const info = db.prepare(`
    INSERT INTO admins (username, display_name, password_hash, role, is_active, created_at)
    VALUES (?, ?, ?, 'admin', 1, ?)
  `).run(username, finalDisplay, passwordHash, now);

  addAuditLog({
    adminId: Number(info.lastInsertRowid),
    adminUsername: username,
    action: "ADMIN_CREATED",
    targetType: "admin",
    targetId: String(info.lastInsertRowid),
    targetTitle: username,
    details: "Pembuatan akun administrator melalui CLI setup aman (Argon2id)."
  });

  console.log(`\n[BERHASIL] Akun administrator "${username}" berhasil dibuat dan di-hash dengan Argon2id.`);
  console.log(`Database: ${path.resolve(dbPath)}\n`);
}

main().catch((err) => {
  console.error("[ERROR]", err);
  process.exit(1);
});
