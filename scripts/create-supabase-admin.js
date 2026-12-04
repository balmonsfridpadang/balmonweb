#!/usr/bin/env node
/* ==========================================================================
   PROSEDUR PEMBUATAN AKUN ADMINISTRATOR PERTAMA DI SUPABASE
   - Membuat user di Supabase Auth (terenkripsi oleh Supabase Auth)
   - Mendaftarkan profil & role ('super_admin' / 'admin') ke public.admin_profiles
   - Membutuhkan SUPABASE_URL dan SUPABASE_SECRET_KEY (atau SUPABASE_SERVICE_ROLE_KEY) di .env

   Penggunaan:
     npm run create-admin
     node scripts/create-supabase-admin.js --email=admin@instansi.go.id --role=super_admin
   ========================================================================== */

"use strict";

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const sec = require("../backend/security");
const sb = require("../backend/supabase");

function loadDotEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!(k in process.env) || !process.env[k]) {
      process.env[k] = v;
    }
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

function parseArg(prefix) {
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length).trim() : "";
}

async function main() {
  loadDotEnv();

  if (!sb.isAdminApiReady()) {
    console.error("\n[GAGAL] SUPABASE_URL dan SUPABASE_SECRET_KEY (atau SUPABASE_SERVICE_ROLE_KEY) belum diisi pada file .env.");
    console.error("Silakan lengkapi kedua nilai tersebut dari Supabase Dashboard -> Project Settings -> API.\n");
    process.exit(1);
  }

  let email = (parseArg("--email=") || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  let username = (parseArg("--username=") || process.env.ADMIN_USERNAME || "").trim();
  let displayName = (parseArg("--name=") || process.env.ADMIN_DISPLAY_NAME || "").trim();
  let role = (parseArg("--role=") || process.env.ADMIN_ROLE || "").trim();
  let password = process.env.ADMIN_PASSWORD || "";

  if (!email || !username || !password) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    console.log("\n=== Pembuatan Akun Administrator Pertama (Supabase Auth) ===");
    console.log("Syarat password: minimal 12 karakter (huruf besar, huruf kecil, angka, simbol).\n");

    if (!email) {
      email = (await askQuestion(rl, "Email administrator: ")).trim().toLowerCase();
    }
    if (!username) {
      username = (await askQuestion(rl, "Username (4-32 karakter, huruf/angka/._-): ")).trim();
    }
    if (!displayName) {
      displayName = (await askQuestion(rl, "Nama tampilan (mis. Administrator Balmon Padang): ")).trim();
    }
    if (!role) {
      const rAns = (await askQuestion(rl, "Role [super_admin = Administrator penuh / admin = Pengelola] (default: super_admin): ")).trim();
      role = rAns === "admin" ? "admin" : "super_admin";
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

  role = role === "admin" ? "admin" : "super_admin";
  displayName = displayName || username;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    console.error("\n[GAGAL] Format email tidak valid.");
    process.exit(1);
  }
  if (!/^[a-zA-Z0-9._-]{4,32}$/.test(username)) {
    console.error("\n[GAGAL] Username harus 4-32 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).");
    process.exit(1);
  }
  const pwdErr = sec.validatePasswordStrength(password);
  if (pwdErr) {
    console.error(`\n[GAGAL] ${pwdErr}`);
    process.exit(1);
  }

  const created = await sb.supabaseRequest("/auth/v1/admin/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { username, display_name: displayName }
    })
  });

  const userId = created?.user?.id || created?.id;
  if (!userId) {
    throw new Error("Gagal memperoleh UUID user dari Supabase Auth.");
  }

  try {
    await sb.restInsert("admin_profiles", {
      id: userId,
      email,
      username,
      display_name: displayName,
      role,
      is_active: true
    });
  } catch (err) {
    await sb.supabaseRequest(`/auth/v1/admin/users/${encodeURIComponent(userId)}`, { method: "DELETE" }).catch(() => {});
    throw err;
  }

  await sb.addAuditLog({
    adminId: userId,
    adminUsername: username,
    action: "ADMIN_CREATED",
    targetType: "admin",
    targetId: userId,
    targetTitle: username,
    details: `Pembuatan akun ${role === "super_admin" ? "Administrator" : "Pengelola"} via CLI aman.`
  });

  console.log(`\n[BERHASIL] Akun ${role === "super_admin" ? "Administrator (super_admin)" : "Pengelola (admin)"} "${email}" berhasil dibuat di Supabase Auth & admin_profiles.\n`);
}

main().catch((err) => {
  console.error("\n[ERROR]", err?.message || err);
  process.exit(1);
});
