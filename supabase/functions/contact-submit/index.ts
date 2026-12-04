// Supabase Edge Function: Formulir Kontak & Pengaduan Pengunjung
// Menyimpan pengaduan ke tabel public.pengaduan + mengirim email notifikasi via Resend API (opsional)
// Deploy: supabase functions deploy contact-submit --no-verify-jwt

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ALLOWED_TOPICS = new Set([
  "Perizinan Spektrum Frekuensi Radio",
  "Penanganan Gangguan Frekuensi Radio",
  "Konsultasi dan Informasi",
  "Sertifikasi Operator Radio",
  "Ujian Negara Amatir Radio (UNAR)",
]);

const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:\s@"]+@[^\s@<>()[\]\\,;:\s@"]+\.[^\s@<>()[\]\\,;:\s@"]{2,}$/;
const PHONE_REGEX = /^[+0-9][0-9\s\-().]{6,22}$/;

function jsonResponse(status: number, payload: Record<string, unknown>) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function stripHeaders(val: unknown): string {
  return String(val ?? "").replace(/[\r\n\0]+/g, " ").trim();
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse(405, { ok: false, error: "Metode tidak diizinkan." });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse(400, { ok: false, error: "Format data formulir tidak valid." });
  }

  if (String(body.website_url ?? "").trim() !== "") {
    return jsonResponse(400, { ok: false, error: "Permintaan ditolak oleh sistem keamanan." });
  }

  const nama = stripHeaders(body.nama);
  const instansi = stripHeaders(body.instansi);
  const kontak = stripHeaders(body.email);
  const topikRaw = stripHeaders(body.topik);
  const pesan = String(body.pesan ?? "").replace(/\0/g, "").trim();

  if (nama.length < 2 || nama.length > 120) {
    return jsonResponse(400, { ok: false, error: "Nama lengkap wajib diisi (2 - 120 karakter)." });
  }
  if (instansi.length > 150) {
    return jsonResponse(400, { ok: false, error: "Nama instansi/organisasi maksimal 150 karakter." });
  }

  const isValidEmail = EMAIL_REGEX.test(kontak);
  const isValidPhone = PHONE_REGEX.test(kontak);
  if (!kontak || kontak.length > 160 || (!isValidEmail && !isValidPhone)) {
    return jsonResponse(400, {
      ok: false,
      error: "Masukkan alamat email yang valid atau nomor kontak aktif (min. 7 digit).",
    });
  }
  if (pesan.length > 3000) {
    return jsonResponse(400, { ok: false, error: "Uraian pesan/pertanyaan maksimal 3000 karakter." });
  }

  const topik = ALLOWED_TOPICS.has(topikRaw) ? topikRaw : "Konsultasi dan Informasi";
  const clientIp = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim().slice(0, 45);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { ok: false, error: "Konfigurasi backend belum tersedia." });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Rate limit berbasis database: maks 5 kiriman / 15 menit per IP
  const windowStart = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count: recentCount } = await adminClient
    .from("pengaduan")
    .select("id", { count: "exact", head: true })
    .eq("ip_address", clientIp)
    .gte("created_at", windowStart);

  if ((recentCount ?? 0) >= 5) {
    return jsonResponse(429, {
      ok: false,
      error: "Terlalu banyak pengiriman pesan. Silakan coba kembali beberapa saat lagi.",
    });
  }

  const { data: inserted, error: insertErr } = await adminClient
    .from("pengaduan")
    .insert({
      nama,
      instansi: instansi || null,
      email: kontak,
      topik,
      pesan: pesan || null,
      status_pengaduan: "Baru",
      email_terkirim: false,
      ip_address: clientIp,
    })
    .select("id")
    .single();

  if (insertErr || !inserted) {
    return jsonResponse(500, {
      ok: false,
      saved_to_db: false,
      email_sent: false,
      error: "Maaf, data pengaduan gagal disimpan ke database.",
    });
  }

  // Opsional: kirim notifikasi email melalui Resend API menggunakan Supabase Secrets
  const resendKey = Deno.env.get("RESEND_API_KEY") ?? "";
  const mailTo = Deno.env.get("CONTACT_NOTIFY_TO") ?? "";
  const mailFrom = Deno.env.get("CONTACT_MAIL_FROM") ?? "Website Balmon Padang <onboarding@resend.dev>";

  let emailSent = false;
  if (resendKey && mailTo) {
    try {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: mailFrom,
          to: [mailTo],
          reply_to: isValidEmail ? kontak : undefined,
          subject: `[FORMULIR WEBSITE BALMON] - ${topik}`,
          html: `<h2>Pengaduan / Konsultasi Baru #${inserted.id}</h2>
            <p><strong>Nama:</strong> ${escHtml(nama)}</p>
            <p><strong>Instansi:</strong> ${escHtml(instansi || "-")}</p>
            <p><strong>Kontak:</strong> ${escHtml(kontak)}</p>
            <p><strong>Topik:</strong> ${escHtml(topik)}</p>
            <p><strong>Pesan:</strong><br/>${escHtml(pesan || "(Tidak ada uraian tambahan)").replace(/\n/g, "<br/>")}</p>`,
        }),
      });
      if (emailRes.ok) {
        emailSent = true;
        await adminClient.from("pengaduan").update({ email_terkirim: true }).eq("id", inserted.id);
      }
    } catch {
      emailSent = false;
    }
  }

  return jsonResponse(200, {
    ok: true,
    saved_to_db: true,
    email_sent: emailSent,
    id_pengaduan: inserted.id,
    message: emailSent
      ? `Pengaduan Anda berhasil disimpan (ID #${inserted.id}) dan notifikasi email telah dikirim.`
      : `Pengaduan Anda berhasil disimpan ke sistem (ID #${inserted.id}). Terima kasih telah menghubungi Balmon Padang.`,
  });
});
