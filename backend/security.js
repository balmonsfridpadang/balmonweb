/* ==========================================================================
   SECURITY HELPERS: ARGON2ID, SESSIONS, CSRF, RATE LIMIT, MULTIPART & MAGIC BYTES
   ========================================================================== */

"use strict";

const crypto = require("crypto");

const SESSION_COOKIE_NAME = "balmon_admin_sid";

const ARGON2_PARAMS = {
  memory: 19456, // 19 MiB (OWASP recommended baseline)
  passes: 2,
  parallelism: 1,
  tagLength: 32
};

function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16);
    crypto.argon2(
      "argon2id",
      {
        message: password,
        nonce: salt,
        ...ARGON2_PARAMS
      },
      (err, derivedKey) => {
        if (err) return reject(err);
        const encoded = [
          "$argon2id",
          "v=19",
          `m=${ARGON2_PARAMS.memory},t=${ARGON2_PARAMS.passes},p=${ARGON2_PARAMS.parallelism}`,
          salt.toString("base64"),
          derivedKey.toString("base64")
        ].join("$");
        resolve(encoded);
      }
    );
  });
}

function verifyPassword(password, storedHash) {
  return new Promise((resolve) => {
    if (!password || !storedHash || typeof storedHash !== "string") {
      return resolve(false);
    }
    const parts = storedHash.split("$");
    // ["", "argon2id", "v=19", "m=...,t=...,p=...", "<saltB64>", "<hashB64>"]
    if (parts.length !== 6 || parts[1] !== "argon2id") {
      return resolve(false);
    }

    const paramPairs = Object.fromEntries(
      parts[3].split(",").map((kv) => {
        const [k, v] = kv.split("=");
        return [k, Number(v)];
      })
    );
    const salt = Buffer.from(parts[4], "base64");
    const expected = Buffer.from(parts[5], "base64");

    if (!salt.length || !expected.length || !paramPairs.m || !paramPairs.t || !paramPairs.p) {
      return resolve(false);
    }

    crypto.argon2(
      "argon2id",
      {
        message: password,
        nonce: salt,
        memory: paramPairs.m,
        passes: paramPairs.t,
        parallelism: paramPairs.p,
        tagLength: expected.length
      },
      (err, derived) => {
        if (err || !derived || derived.length !== expected.length) {
          return resolve(false);
        }
        try {
          return resolve(crypto.timingSafeEqual(derived, expected));
        } catch (_) {
          return resolve(false);
        }
      }
    );
  });
}

function validatePasswordStrength(password) {
  if (typeof password !== "string" || password.length < 12) {
    return "Password minimal 12 karakter.";
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^a-zA-Z0-9]/.test(password)) {
    return "Password harus mengandung huruf besar, huruf kecil, angka, dan simbol.";
  }
  return null;
}

function hashToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const out = {};
  header.split(";").forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx <= 0) return;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch (_) {
      out[key] = val;
    }
  });
  return out;
}

function isRequestSecure(req, config = {}) {
  if (config.cookieSecure === true) return true;
  if (req.socket && req.socket.encrypted) return true;
  if (config.trustProxy && String(req.headers["x-forwarded-proto"] || "").toLowerCase() === "https") {
    return true;
  }
  return false;
}

function buildSessionCookie(token, maxAgeSeconds, secure) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

function buildClearSessionCookie(secure) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0"
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

function getClientIp(req, trustProxy = false) {
  if (trustProxy && req.headers["x-forwarded-for"]) {
    return String(req.headers["x-forwarded-for"]).split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function verifyCsrfToken(session, providedToken) {
  if (!session || !session.csrf_token || !providedToken || typeof providedToken !== "string") {
    return false;
  }
  const a = Buffer.from(session.csrf_token, "utf8");
  const b = Buffer.from(providedToken, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/* --------------------------------------------------------------------------
   Login Brute-Force Protection (In-Memory Sliding Window)
   -------------------------------------------------------------------------- */
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILS = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000;
const loginAttemptsMap = new Map();

function checkLoginRateLimit(key) {
  const now = Date.now();
  const row = loginAttemptsMap.get(key);
  if (!row) return { blocked: false, retryAfterSeconds: 0 };

  if (row.blocked_until && row.blocked_until > now) {
    return {
      blocked: true,
      retryAfterSeconds: Math.ceil((row.blocked_until - now) / 1000)
    };
  }

  if (now - row.first_attempt_at > LOGIN_WINDOW_MS) {
    loginAttemptsMap.delete(key);
  }
  return { blocked: false, retryAfterSeconds: 0 };
}

function recordLoginFailure(key) {
  const now = Date.now();
  const row = loginAttemptsMap.get(key);

  if (!row || now - row.first_attempt_at > LOGIN_WINDOW_MS) {
    loginAttemptsMap.set(key, { count: 1, first_attempt_at: now, blocked_until: 0 });
    if (loginAttemptsMap.size > 5000) loginAttemptsMap.clear();
    return;
  }

  const nextCount = row.count + 1;
  const blockedUntil = nextCount >= LOGIN_MAX_FAILS ? now + LOGIN_LOCK_MS : 0;
  loginAttemptsMap.set(key, { count: nextCount, first_attempt_at: row.first_attempt_at, blocked_until: blockedUntil });
}

function clearLoginFailures(key) {
  loginAttemptsMap.delete(key);
}

/* --------------------------------------------------------------------------
   General API Rate Limiter (In-Memory Sliding Window)
   -------------------------------------------------------------------------- */
const apiHits = new Map();
function checkGeneralRateLimit(ip, limit = 120, windowMs = 60 * 1000) {
  const now = Date.now();
  const entry = apiHits.get(ip);
  if (!entry || now - entry.start > windowMs) {
    apiHits.set(ip, { start: now, count: 1 });
    return true;
  }
  entry.count += 1;
  if (apiHits.size > 5000) apiHits.clear();
  return entry.count <= limit;
}

/* --------------------------------------------------------------------------
   File Signature & MIME Validation (PDF & Cover Image)
   -------------------------------------------------------------------------- */
function validatePdfUpload(fileObj) {
  if (!fileObj || !Buffer.isBuffer(fileObj.data) || fileObj.data.length === 0) {
    return "File PDF tidak ditemukan atau kosong.";
  }

  const ext = String(fileObj.filename || "").toLowerCase();
  if (!ext.endsWith(".pdf")) {
    return "Ekstensi file ditolak. Hanya file berformat .pdf yang diizinkan.";
  }

  const mime = String(fileObj.contentType || "").toLowerCase();
  const allowedMimes = ["application/pdf", "application/x-pdf"];
  if (!allowedMimes.includes(mime)) {
    return "Tipe MIME file ditolak. File harus berupa application/pdf.";
  }

  const buf = fileObj.data;
  if (buf.length < 16) {
    return "Ukuran file PDF tidak valid.";
  }

  // Must start with PDF magic header: %PDF-
  const headerAscii = buf.subarray(0, 5).toString("ascii");
  if (headerAscii !== "%PDF-") {
    return "Signature file tidak valid. Dokumen bukan file PDF asli (%PDF- tidak ditemukan).";
  }

  // Reject disguised HTML/PHP/Script payloads at start of file
  const headLower = buf.subarray(0, Math.min(512, buf.length)).toString("utf8").toLowerCase();
  if (headLower.includes("<?php") || headLower.includes("<html") || headLower.includes("<script")) {
    return "Konten file mencurigakan terdeteksi dan ditolak oleh sistem keamanan.";
  }

  // Verify %%EOF exists near the tail of the PDF
  const tailSlice = buf.subarray(Math.max(0, buf.length - 2048)).toString("latin1");
  if (!tailSlice.includes("%%EOF")) {
    return "Struktur akhir PDF (%%EOF) tidak valid atau file rusak.";
  }

  return null;
}

function validateCoverImageUpload(fileObj) {
  if (!fileObj || !Buffer.isBuffer(fileObj.data) || fileObj.data.length === 0) {
    return { valid: false, ext: "", error: "Gambar cover kosong." };
  }
  if (fileObj.data.length > 4 * 1024 * 1024) {
    return { valid: false, ext: "", error: "Ukuran gambar cover melebihi 4 MB." };
  }

  const buf = fileObj.data;
  const mime = String(fileObj.contentType || "").toLowerCase();

  // JPEG magic bytes: FF D8 FF
  if (mime === "image/jpeg" || mime === "image/jpg") {
    if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return { valid: true, ext: "jpg", error: null };
    }
  }

  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  if (mime === "image/png") {
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (buf.length >= 8 && buf.subarray(0, 8).equals(pngSig)) {
      return { valid: true, ext: "png", error: null };
    }
  }

  return { valid: false, ext: "", error: "Format atau signature gambar cover tidak valid (hanya JPEG/PNG)." };
}

/* --------------------------------------------------------------------------
   Pure Node.js Multipart/Form-Data Parser
   -------------------------------------------------------------------------- */
function collectRawBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        const err = new Error(`Ukuran permintaan melebihi batas maksimal ${Math.round(maxBytes / (1024 * 1024))} MB.`);
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function parseMultipartForm(req, maxBytes) {
  const ct = String(req.headers["content-type"] || "");
  const boundaryMatch = ct.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!boundaryMatch) {
    const err = new Error("Header Content-Type harus multipart/form-data dengan boundary yang valid.");
    err.statusCode = 400;
    throw err;
  }

  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const raw = await collectRawBody(req, maxBytes);

  const boundaryBuf = Buffer.from(`--${boundary}`, "latin1");
  const fields = {};
  const files = {};

  let pos = raw.indexOf(boundaryBuf);
  while (pos !== -1) {
    const nextPos = raw.indexOf(boundaryBuf, pos + boundaryBuf.length);
    if (nextPos === -1) break;

    let part = raw.subarray(pos + boundaryBuf.length, nextPos);
    // Strip leading CRLF and trailing CRLF
    if (part.subarray(0, 2).toString("latin1") === "\r\n") part = part.subarray(2);
    if (part.subarray(part.length - 2).toString("latin1") === "\r\n") part = part.subarray(0, part.length - 2);

    const headerEnd = part.indexOf(Buffer.from("\r\n\r\n", "latin1"));
    if (headerEnd !== -1) {
      const headerStr = part.subarray(0, headerEnd).toString("utf8");
      const content = part.subarray(headerEnd + 4);

      const dispMatch = headerStr.match(/Content-Disposition:\s*form-data;([^\r\n]+)/i);
      if (dispMatch) {
        const disp = dispMatch[1];
        const nameMatch = disp.match(/\bname="([^"]+)"/i);
        const fileMatch = disp.match(/\bfilename="([^"]*)"/i);
        const typeMatch = headerStr.match(/Content-Type:\s*([^\r\n;]+)/i);

        if (nameMatch) {
          const fieldName = nameMatch[1];
          if (fileMatch) {
            files[fieldName] = {
              filename: fileMatch[1],
              contentType: typeMatch ? typeMatch[1].trim() : "application/octet-stream",
              data: content
            };
          } else {
            fields[fieldName] = content.toString("utf8");
          }
        }
      }
    }

    pos = nextPos;
  }

  return { fields, files };
}

function sanitizeDownloadFilename(name, fallback = "laporan-kinerja.pdf") {
  const clean = String(name || fallback)
    .replace(/[^\w.\-\s()]/g, "_")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return fallback;
  return clean.toLowerCase().endsWith(".pdf") ? clean : `${clean}.pdf`;
}

module.exports = {
  SESSION_COOKIE_NAME,
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
  hashToken,
  parseCookies,
  isRequestSecure,
  buildSessionCookie,
  buildClearSessionCookie,
  getClientIp,
  verifyCsrfToken,
  checkLoginRateLimit,
  recordLoginFailure,
  clearLoginFailures,
  checkGeneralRateLimit,
  validatePdfUpload,
  validateCoverImageUpload,
  collectRawBody,
  parseMultipartForm,
  sanitizeDownloadFilename
};
