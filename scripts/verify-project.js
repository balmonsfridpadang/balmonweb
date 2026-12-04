#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { spawn, execFileSync } = require("child_process");

const ROOT_DIR = path.resolve(__dirname, "..");

function assert(cond, msg) {
  if (!cond) {
    throw new Error(msg);
  }
}

function collectFiles(dir, extFilter, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "vendor", "storage_private"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, extFilter, out);
    } else if (extFilter.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function checkJsSyntax() {
  const jsFiles = collectFiles(ROOT_DIR, /\.js$/i);
  for (const file of jsFiles) {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  }
  console.log(`[PASS] Syntax check lolos untuk ${jsFiles.length} file JavaScript.`);
}

function checkSecurityAndSqliteRemoval() {
  const serverText = fs.readFileSync(path.join(ROOT_DIR, "server.js"), "utf8");
  const secText = fs.readFileSync(path.join(ROOT_DIR, "backend", "security.js"), "utf8");
  assert(!/node:sqlite|backend\/db|\.\/db/.test(serverText), "server.js masih memiliki referensi SQLite!");
  assert(!/node:sqlite|\.\/db/.test(secText), "backend/security.js masih memiliki referensi SQLite!");

  const frontendDirs = [
    ...collectFiles(path.join(ROOT_DIR, "assets"), /\.(js|css)$/i),
    ...collectFiles(path.join(ROOT_DIR, "admin"), /\.html$/i),
    ...fs.readdirSync(ROOT_DIR).filter((f) => f.endsWith(".html")).map((f) => path.join(ROOT_DIR, f))
  ];

  for (const file of frontendDirs) {
    const txt = fs.readFileSync(file, "utf8");
    assert(!/SUPABASE_SERVICE_ROLE_KEY|service_role/i.test(txt), `KEBOCORAN KUNCI di frontend: ${file}`);
  }

  const allCode = [
    ...collectFiles(ROOT_DIR, /\.(js|ts|php|html|sql|toml|yml|md)$/i)
  ];
  for (const file of allCode) {
    if (file.endsWith("verify-project.js")) continue;
    const txt = fs.readFileSync(file, "utf8");
    assert(!/wulandaririz/i.test(txt), `Email pribadi masih ditemukan di: ${file}`);
  }

  console.log("[PASS] Pemeriksaan keamanan kredensial, email, & penghapusan SQLite dari runtime server lolos.");
}

function checkHtmlLinksAndAssets() {
  const htmlFiles = [
    ...fs.readdirSync(ROOT_DIR).filter((f) => f.endsWith(".html")).map((f) => path.join(ROOT_DIR, f)),
    ...collectFiles(path.join(ROOT_DIR, "admin"), /\.html$/i)
  ];

  let checkedRefs = 0;
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    const baseDir = path.dirname(file);
    const matches = [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)];
    for (const m of matches) {
      const ref = m[1];
      if (!ref || /^(https?:|mailto:|tel:|#|javascript:|instagram:|fb:)/i.test(ref)) continue;
      const cleanRef = ref.split("?")[0].split("#")[0];
      if (!cleanRef) continue;
      const resolved = path.resolve(baseDir, cleanRef);
      assert(fs.existsSync(resolved), `Broken asset/link "${ref}" pada ${path.relative(ROOT_DIR, file)}`);
      checkedRefs++;
    }
  }

  // Periksa seluruh path gambar lokal pada assets/js/data.js
  const dataJs = fs.readFileSync(path.join(ROOT_DIR, "assets", "js", "data.js"), "utf8");
  const imgMatches = [...dataJs.matchAll(/"(assets\/images\/[^"]+)"/g)];
  let missingStaffPhotos = 0;
  for (const m of imgMatches) {
    const rel = m[1];
    const resolved = path.resolve(ROOT_DIR, rel);
    if (rel.startsWith("assets/images/pegawai/")) {
      if (!fs.existsSync(resolved)) missingStaffPhotos++;
      checkedRefs++;
      continue;
    }
    assert(fs.existsSync(resolved), `Broken image path di data.js: ${rel}`);
    checkedRefs++;
  }
  if (missingStaffPhotos > 0) {
    console.log(`[INFO] ${missingStaffPhotos} foto opsional pegawai belum diisi (menggunakan fallback avatar SVG otomatis).`);
  }

  console.log(`[PASS] Seluruh ${checkedRefs} referensi link & aset lokal pada HTML dan data.js valid.`);
}

async function testLiveServer() {
  const testPort = 3499;
  const child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(testPort), HOST: "127.0.0.1" },
    stdio: ["ignore", "pipe", "pipe"]
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timeout menunggu server.js startup")), 6000);
    child.stdout.on("data", (chunk) => {
      if (String(chunk).includes(String(testPort))) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.on("data", (chunk) => {
      clearTimeout(timer);
      reject(new Error(`Server stderr: ${String(chunk)}`));
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Server exited prematurely with code ${code}`));
    });
  });

  try {
    const base = `http://127.0.0.1:${testPort}`;
    const publicPages = [
      "/",
      "/index.html",
      "/profil.html",
      "/layanan.html",
      "/publikasi.html",
      "/kontak.html",
      "/berita-detail.html",
      "/admin/login.html",
      "/admin/dashboard.html",
      "/assets/js/supabase-config.js"
    ];

    for (const p of publicPages) {
      const r = await fetch(`${base}${p}`);
      assert(r.status === 200, `Expected HTTP 200 for ${p}, got ${r.status}`);
      if (p === "/assets/js/supabase-config.js") {
        const cfgText = await r.text();
        assert(cfgText.includes("https://jfhaddhkhvgbtcvqwkpx.supabase.co"), "Project URL Supabase harus disuntikkan ke supabase-config.js");
        assert(!/service_role|SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY/i.test(cfgText), "Secret key tidak boleh muncul di supabase-config.js");
      }
      if (p === "/admin/login.html") {
        const loginHtml = await r.text();
        assert(loginHtml.includes("Administrator Balmon SFRID Kelas II Padang"), "Judul halaman login harus sesuai");
        assert(loginHtml.includes("Portal Pengelolaan Dokumen Laporan Kinerja Resmi"), "Subjudul halaman login harus sesuai");
        assert(loginHtml.includes('id="admin-username"') && loginHtml.includes('id="admin-password"') && loginHtml.includes('id="toggle-password-btn"'), "Elemen form login harus lengkap");
      }
    }

    const healthRes = await fetch(`${base}/api/health`);
    const healthJson = await healthRes.json();
    assert(healthRes.status === 200, `Expected /api/health 200, got ${healthRes.status}`);
    assert("database" in healthJson, "/api/health harus mengembalikan field database");

    const repRes = await fetch(`${base}/api/reports`);
    assert(repRes.status === 200, `Expected GET /api/reports 200, got ${repRes.status}`);

    const postRepRes = await fetch(`${base}/api/reports`, { method: "POST" });
    assert(postRepRes.status === 403, `Expected POST /api/reports 403, got ${postRepRes.status}`);

    for (const protectedPath of ["/api/admin/dashboard", "/api/admin/reports", "/api/admin/audit-logs", "/api/admin/users"]) {
      const r = await fetch(`${base}${protectedPath}`);
      assert(r.status === 401 || r.status === 503, `Endpoint ${protectedPath} harus menolak akses anonim (got ${r.status})`);
    }

    for (const blockedPath of ["/server.js", "/backend/supabase.js", "/.env.example", "/storage_private/balmon.sqlite"]) {
      const r = await fetch(`${base}${blockedPath}`);
      assert(r.status === 403, `File sensitif ${blockedPath} harus diblokir 403 (got ${r.status})`);
    }

    const botContactRes = await fetch(`${base}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nama: "Bot Test",
        email: "bot@example.com",
        topik: "Konsultasi dan Informasi",
        website_url: "http://spam.example.com"
      })
    });
    assert(botContactRes.status === 400, `Honeypot contact harus mengembalikan 400 (got ${botContactRes.status})`);

    console.log("[PASS] Pengujian HTTP server, proteksi endpoint, & blokir file sensitif lolos seluruhnya.");
  } finally {
    child.kill("SIGTERM");
  }
}

async function main() {
  console.log("=== BalmonWeb Verification Suite ===");
  checkJsSyntax();
  checkSecurityAndSqliteRemoval();
  checkHtmlLinksAndAssets();
  await testLiveServer();
  console.log("=== SEMUA PENGUJIAN LOKAL BERHASIL ===");
}

main().catch((err) => {
  console.error("[FAIL]", err.message || err);
  process.exit(1);
});
