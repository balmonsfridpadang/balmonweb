/* ==========================================================================
   SMTP MAILER & CONTACT FORM VALIDATOR (PURE NODE.JS NET/TLS)
   - Mendukung TLS (465), STARTTLS (587), AUTH LOGIN, HTML Email, & Reply-To
   - Menggunakan variabel lingkungan MAIL_HOST, MAIL_PORT, MAIL_USERNAME,
     MAIL_PASSWORD, MAIL_ENCRYPTION, MAIL_FROM, MAIL_TO
   ========================================================================== */

"use strict";

const net = require("net");
const tls = require("tls");
const crypto = require("crypto");

const ALLOWED_TOPICS = new Set([
  "Perizinan Spektrum Frekuensi Radio",
  "Penanganan Gangguan Frekuensi Radio",
  "Konsultasi dan Informasi",
  "Sertifikasi Operator Radio",
  "Ujian Negara Amatir Radio (UNAR)"
]);

const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:\s@"]+@[^\s@<>()[\]\\,;:\s@"]+\.[^\s@<>()[\]\\,;:\s@"]{2,}$/;
const PHONE_REGEX = /^[+0-9][0-9\s\-().]{6,22}$/;

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripHeaderInjection(str) {
  return String(str || "").replace(/[\r\n\0]+/g, " ").trim();
}

function getMailConfig() {
  return {
    host: String(process.env.MAIL_HOST || "").trim(),
    port: Number(process.env.MAIL_PORT || 587),
    username: String(process.env.MAIL_USERNAME || "").trim(),
    password: String(process.env.MAIL_PASSWORD || ""),
    encryption: String(process.env.MAIL_ENCRYPTION || "starttls").trim().toLowerCase(),
    from: String(process.env.MAIL_FROM || process.env.MAIL_USERNAME || "").trim(),
    to: String(process.env.CONTACT_NOTIFY_TO || process.env.MAIL_TO || "").trim(),
    allowUnauthTest: String(process.env.ALLOW_UNAUTH_LOCAL_SMTP || "false").toLowerCase() === "true"
  };
}

function isMailConfigured(cfg = getMailConfig()) {
  if (!cfg.host || !cfg.port || !cfg.to || !cfg.from) return false;
  if (!cfg.allowUnauthTest && (!cfg.username || !cfg.password)) return false;
  return true;
}

function validateContactPayload(body) {
  if (!body || typeof body !== "object") {
    return { error: "Format data formulir tidak valid." };
  }

  // Honeypot check: bot biasanya mengisi field tersembunyi ini
  if (String(body.website_url || "").trim() !== "") {
    return { isBot: true, error: "Permintaan ditolak oleh filter keamanan." };
  }

  const nama = stripHeaderInjection(body.nama);
  const instansi = stripHeaderInjection(body.instansi);
  const kontak = stripHeaderInjection(body.email);
  const telepon = stripHeaderInjection(body.telepon);
  const topikRaw = stripHeaderInjection(body.topik);
  const pesan = String(body.pesan || "").replace(/\0/g, "").trim();

  if (nama.length < 2 || nama.length > 120) {
    return { error: "Nama lengkap wajib diisi (2 - 120 karakter)." };
  }
  if (instansi.length > 150) {
    return { error: "Nama instansi/organisasi maksimal 150 karakter." };
  }

  const isValidEmail = EMAIL_REGEX.test(kontak);
  const isValidPhone = PHONE_REGEX.test(kontak);
  if (!kontak || kontak.length > 160 || (!isValidEmail && !isValidPhone)) {
    return { error: "Masukkan alamat email yang valid atau nomor kontak aktif (min. 7 digit)." };
  }
  if (telepon && (telepon.length > 30 || !PHONE_REGEX.test(telepon))) {
    return { error: "Format nomor telepon/WhatsApp tidak valid (min. 7 digit)." };
  }

  const topik = ALLOWED_TOPICS.has(topikRaw) ? topikRaw : "Konsultasi dan Informasi";

  if (pesan.length > 3000) {
    return { error: "Uraian pesan/pertanyaan maksimal 3000 karakter." };
  }

  return {
    data: {
      nama,
      instansi: instansi || "-",
      kontak,
      telepon: telepon || "",
      isValidEmail,
      topik,
      pesan
    }
  };
}

function buildHtmlEmail({ nama, instansi, kontak, topik, pesan, sentAtLabel }) {
  const safePesanHtml = pesan
    ? escapeHtml(pesan).replace(/\r?\n/g, "<br/>")
    : '<span style="color:#64748b;font-style:italic;">(Tidak ada uraian pesan tambahan dari pengirim)</span>';
  return `<!DOCTYPE html>
<html lang="id">
<head><meta charset="UTF-8"><title>Formulir Website Balmon Padang</title></head>
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
    <tr>
      <td style="background:#0b1f3a;padding:22px 28px;border-bottom:4px solid #0ea5e9;">
        <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#38bdf8;font-weight:700;">Balai Monitor SFRID Kelas II Padang</div>
        <h1 style="margin:6px 0 0;font-size:19px;color:#ffffff;font-weight:700;">Pesan &amp; Konsultasi Pengunjung Website</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;">
        <p style="margin:0 0 16px;font-size:14px;color:#475569;">Berikut rincian pesan yang dikirimkan melalui Formulir Pesan &amp; Konsultasi website resmi:</p>
        <table role="presentation" width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:14px;">
          <tr style="border-bottom:1px solid #e2e8f0;">
            <td width="175" style="color:#64748b;font-weight:600;">Nama Lengkap</td>
            <td style="color:#0f172a;font-weight:600;">${escapeHtml(nama)}</td>
          </tr>
          <tr style="border-bottom:1px solid #e2e8f0;">
            <td style="color:#64748b;font-weight:600;">Instansi / Organisasi</td>
            <td style="color:#0f172a;">${escapeHtml(instansi)}</td>
          </tr>
          <tr style="border-bottom:1px solid #e2e8f0;">
            <td style="color:#64748b;font-weight:600;">Email / Kontak Balasan</td>
            <td style="color:#1659b5;font-weight:600;">${escapeHtml(kontak)}</td>
          </tr>
          <tr style="border-bottom:1px solid #e2e8f0;">
            <td style="color:#64748b;font-weight:600;">Topik Layanan</td>
            <td style="color:#0f172a;">${escapeHtml(topik)}</td>
          </tr>
          <tr style="border-bottom:1px solid #e2e8f0;">
            <td style="color:#64748b;font-weight:600;">Waktu Pengiriman</td>
            <td style="color:#0f172a;">${escapeHtml(sentAtLabel)}</td>
          </tr>
        </table>
        <div style="margin-top:20px;padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #1d6fd8;border-radius:8px;">
          <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#64748b;font-weight:700;margin-bottom:8px;">Uraian Pesan / Pertanyaan</div>
          <div style="font-size:14px;line-height:1.65;color:#0f172a;">${safePesanHtml}</div>
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:14px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        Email ini dikirim otomatis oleh sistem Formulir Kontak Website Balai Monitor SFRID Kelas II Padang.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function encodeMimeHeader(text) {
  const clean = stripHeaderInjection(text);
  if (/^[\x20-\x7E]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

function extractEmailAddress(addr) {
  const match = String(addr || "").match(/<([^>]+)>/);
  return (match ? match[1] : String(addr || "")).trim();
}

function createSmtpSession(socket) {
  let buffer = "";
  let closed = false;
  let waitingResolve = null;
  let waitingReject = null;

  function onData(chunk) {
    buffer += chunk.toString("utf8");
    const lines = buffer.split(/\r\n/);
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (!line) continue;
      // Multi-line SMTP reply continues while 4th char is '-'
      if (/^\d{3}-/.test(line)) {
        if (!socket._smtpLines) socket._smtpLines = [];
        socket._smtpLines.push(line);
        continue;
      }
      if (/^\d{3}(\s|$)/.test(line)) {
        const collected = [...(socket._smtpLines || []), line];
        socket._smtpLines = [];
        const code = Number(line.slice(0, 3));
        const res = { code, text: collected.join("\n") };
        if (waitingResolve) {
          const r = waitingResolve;
          waitingResolve = null;
          waitingReject = null;
          r(res);
        }
      }
    }
  }

  function onError(err) {
    if (waitingReject) {
      const rj = waitingReject;
      waitingResolve = null;
      waitingReject = null;
      rj(err);
    }
  }

  function onClose() {
    closed = true;
    if (waitingReject) {
      const rj = waitingReject;
      waitingResolve = null;
      waitingReject = null;
      rj(new Error("Koneksi SMTP terputus."));
    }
  }

  socket.on("data", onData);
  socket.on("error", onError);
  socket.on("close", onClose);

  function readReply(timeoutMs = 15000) {
    if (closed) return Promise.reject(new Error("Socket SMTP sudah tertutup."));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waitingResolve = null;
        waitingReject = null;
        reject(new Error("Timeout menunggu respons server SMTP."));
      }, timeoutMs);
      waitingResolve = (val) => {
        clearTimeout(timer);
        resolve(val);
      };
      waitingReject = (err) => {
        clearTimeout(timer);
        reject(err);
      };
    });
  }

  async function command(line, expectedCodes) {
    const wait = readReply();
    socket.write(`${line}\r\n`);
    const reply = await wait;
    const valid = Array.isArray(expectedCodes) ? expectedCodes : [expectedCodes];
    if (!valid.includes(reply.code)) {
      throw new Error(`SMTP error (${reply.code}): ${reply.text}`);
    }
    return reply;
  }

  function detach() {
    socket.removeListener("data", onData);
    socket.removeListener("error", onError);
    socket.removeListener("close", onClose);
  }

  return { readReply, command, detach };
}

async function sendSmtpEmail(payload) {
  const cfg = getMailConfig();
  if (!isMailConfigured(cfg)) {
    const err = new Error("Konfigurasi SMTP belum diatur pada server (.env).");
    err.statusCode = 503;
    throw err;
  }

  const sentAtLabel = new Date().toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "full",
    timeStyle: "medium"
  }) + " WIB";

  const subject = `[FORMULIR WEBSITE BALMON] - ${payload.topik}`;
  const htmlBody = buildHtmlEmail({ ...payload, sentAtLabel });
  const fromEnvelope = extractEmailAddress(cfg.from);
  const toEnvelope = extractEmailAddress(cfg.to);

  const implicitTls = cfg.encryption === "ssl" || cfg.encryption === "tls" || cfg.port === 465;
  let socket = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timeout koneksi ke server SMTP.")), 15000);
    const sock = implicitTls
      ? tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host }, () => {
          clearTimeout(timer);
          resolve(sock);
        })
      : net.connect({ host: cfg.host, port: cfg.port }, () => {
          clearTimeout(timer);
          resolve(sock);
        });
    sock.once("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
  });

  let smtp = createSmtpSession(socket);

  try {
    const greet = await smtp.readReply();
    if (greet.code !== 220) {
      throw new Error(`Greeting SMTP tidak valid (${greet.code})`);
    }

    const ehloDomain = "balmon-padang.local";
    await smtp.command(`EHLO ${ehloDomain}`, 250);

    if (!implicitTls && cfg.encryption === "starttls") {
      await smtp.command("STARTTLS", 220);
      smtp.detach();
      socket = await new Promise((resolve, reject) => {
        const tlsSock = tls.connect({ socket, servername: cfg.host }, () => resolve(tlsSock));
        tlsSock.once("error", reject);
      });
      smtp = createSmtpSession(socket);
      await smtp.command(`EHLO ${ehloDomain}`, 250);
    }

    if (cfg.username && cfg.password) {
      await smtp.command("AUTH LOGIN", 334);
      await smtp.command(Buffer.from(cfg.username, "utf8").toString("base64"), 334);
      await smtp.command(Buffer.from(cfg.password, "utf8").toString("base64"), 235);
    }

    await smtp.command(`MAIL FROM:<${fromEnvelope}>`, 250);
    await smtp.command(`RCPT TO:<${toEnvelope}>`, [250, 251]);
    await smtp.command("DATA", 354);

    const headers = [
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${crypto.randomUUID()}@balmonpadang.local>`,
      `From: ${encodeMimeHeader("Website Balmon SFRID Padang")} <${fromEnvelope}>`,
      `To: <${toEnvelope}>`,
      ...(payload.isValidEmail ? [`Reply-To: ${encodeMimeHeader(payload.nama)} <${payload.kontak}>`] : []),
      `Subject: ${encodeMimeHeader(subject)}`,
      "MIME-Version: 1.0",
      "Content-Type: text/html; charset=UTF-8",
      "Content-Transfer-Encoding: base64"
    ];

    const bodyBase64 = Buffer.from(htmlBody, "utf8").toString("base64").replace(/.{1,76}/g, "$&\r\n");
    const rawData = `${headers.join("\r\n")}\r\n\r\n${bodyBase64}\r\n.`;
    // Dot-stuffing not needed on base64 lines, ensure single CRLF.CRLF termination
    await smtp.command(rawData, 250);
    await smtp.command("QUIT", [221, 250]).catch(() => {});
  } finally {
    try { socket.end(); } catch (_) {}
  }
}

/* Rate limiter khusus pengiriman formulir kontak (maks 5 kirim / 15 menit per IP) */
const contactRateMap = new Map();
function checkContactRateLimit(ip, maxRequests = 5, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const rec = contactRateMap.get(ip);
  if (!rec || now - rec.start > windowMs) {
    contactRateMap.set(ip, { start: now, count: 1 });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  rec.count += 1;
  if (contactRateMap.size > 5000) contactRateMap.clear();
  if (rec.count > maxRequests) {
    return { allowed: false, retryAfterSeconds: Math.ceil((rec.start + windowMs - now) / 1000) };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

module.exports = {
  getMailConfig,
  isMailConfigured,
  validateContactPayload,
  buildHtmlEmail,
  sendSmtpEmail,
  checkContactRateLimit
};
