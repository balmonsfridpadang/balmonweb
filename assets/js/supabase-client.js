/* ==========================================================================
   SUPABASE FRONTEND CLIENT & SECURITY VALIDATORS
   - Menangani koneksi Supabase Auth, PostgreSQL (RLS), dan Storage
   - Validasi file PDF & media gambar (ekstensi, MIME, magic bytes, SHA-256)
   - Helper autentikasi admin, RBAC, & pemuatan konten publik
   ========================================================================== */

(function () {
  "use strict";

  let cachedClient = null;

  function getConfig() {
    const cfg = window.BALMON_SUPABASE_CONFIG || {};
    return {
      url: String(cfg.url || "").trim().replace(/\/+$/, ""),
      anonKey: String(cfg.anonKey || "").trim(),
      bucket: String(cfg.bucket || "laporan-kinerja").trim(),
      mediaBucket: String(cfg.mediaBucket || "media-publik").trim(),
      useEdgeFileProxy: Boolean(cfg.useEdgeFileProxy),
      contactFunctionName: String(cfg.contactFunctionName || "contact-submit").trim(),
      usersFunctionName: String(cfg.usersFunctionName || "admin-users").trim()
    };
  }

  function isConfigured() {
    const cfg = getConfig();
    if (!cfg.url || !cfg.anonKey) return false;
    if (cfg.url.includes("__SUPABASE_") || cfg.anonKey.includes("__SUPABASE_") || cfg.url.includes("PROJECT_REF")) {
      return false;
    }
    return /^https?:\/\//i.test(cfg.url);
  }

  function getClient() {
    if (cachedClient) return cachedClient;
    if (!isConfigured()) return null;
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      throw new Error("Library Supabase JS belum dimuat.");
    }
    const cfg = getConfig();
    cachedClient = window.supabase.createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false
      }
    });
    return cachedClient;
  }

  async function computeSha256Hex(fileOrBlob) {
    const buf = await fileOrBlob.arrayBuffer();
    if (window.crypto && window.crypto.subtle) {
      const digest = await window.crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    throw new Error("Browser tidak mendukung Web Crypto SHA-256 (gunakan HTTPS atau localhost).");
  }

  const REPORT_EXT_MIME_MAP = {
    pdf: ["application/pdf", "application/x-pdf"],
    doc: ["application/msword"],
    docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    xls: ["application/vnd.ms-excel"],
    xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
    zip: ["application/zip", "application/x-zip-compressed", "multipart/x-zip"]
  };

  const DANGEROUS_EXT_RE = /\.(exe|bat|cmd|js|mjs|cjs|msi|sh|ps1|vbs|vbe|php|phtml|html|htm|svg|jar|dll|scr|com|pif|reg|wsf|hta)(?:\.|$)/i;

  function getFileExtension(name) {
    const base = String(name || "").trim().split(/[\\/]/).pop() || "";
    const idx = base.lastIndexOf(".");
    return idx > 0 ? base.slice(idx + 1).toLowerCase() : "";
  }

  async function validateReportFile(file, maxMb = 50) {
    if (!file) return { valid: false, ext: "", mime: "", error: "File dokumen tidak ditemukan." };

    const rawName = String(file.name || "");
    if (!rawName || DANGEROUS_EXT_RE.test(rawName)) {
      return { valid: false, ext: "", mime: "", error: "Nama atau ekstensi file berbahaya ditolak oleh sistem keamanan." };
    }

    const ext = getFileExtension(rawName);
    if (!Object.prototype.hasOwnProperty.call(REPORT_EXT_MIME_MAP, ext)) {
      return {
        valid: false,
        ext: "",
        mime: "",
        error: "Format file tidak didukung. Gunakan PDF, DOC, DOCX, XLS, XLSX, atau ZIP."
      };
    }

    const rawMime = String(file.type || "").toLowerCase();
    const allowedMimes = REPORT_EXT_MIME_MAP[ext];
    if (rawMime && rawMime !== "application/octet-stream" && !allowedMimes.includes(rawMime)) {
      return {
        valid: false,
        ext: "",
        mime: "",
        error: `Tipe MIME (${rawMime}) tidak sesuai dengan ekstensi .${ext}.`
      };
    }

    const maxBytes = maxMb * 1024 * 1024;
    if (file.size < 16) {
      return { valid: false, ext: "", mime: "", error: "Ukuran file tidak valid atau file kosong." };
    }
    if (file.size > maxBytes) {
      return { valid: false, ext: "", mime: "", error: `Ukuran file melebihi batas maksimal ${maxMb} MB.` };
    }

    // Baca hanya header (512 byte) agar tidak membebani memori browser untuk file 50 MB
    const headBuf = new Uint8Array(await file.slice(0, Math.min(512, file.size)).arrayBuffer());

    // Tolak executable (MZ/PE, ELF, Mach-O) dan skrip berbahaya
    const isMzExe = headBuf.length >= 2 && headBuf[0] === 0x4d && headBuf[1] === 0x5a;
    const isElf = headBuf.length >= 4 && headBuf[0] === 0x7f && headBuf[1] === 0x45 && headBuf[2] === 0x4c && headBuf[3] === 0x46;
    if (isMzExe || isElf) {
      return { valid: false, ext: "", mime: "", error: "File executable ditolak oleh sistem keamanan." };
    }

    const headText = new TextDecoder("utf-8", { fatal: false }).decode(headBuf).toLowerCase();
    if (headText.startsWith("#!") || headText.includes("<?php") || headText.includes("<html") || headText.includes("<script")) {
      return { valid: false, ext: "", mime: "", error: "Konten file mencurigakan terdeteksi dan ditolak oleh sistem keamanan." };
    }

    if (ext === "pdf") {
      const headerAscii = new TextDecoder("latin1").decode(headBuf.subarray(0, 5));
      if (headerAscii !== "%PDF-") {
        return { valid: false, ext: "", mime: "", error: "Signature file tidak valid. Dokumen bukan file PDF asli (%PDF- tidak ditemukan)." };
      }
      const tailStart = Math.max(0, file.size - 2048);
      const tailBuf = new Uint8Array(await file.slice(tailStart, file.size).arrayBuffer());
      const tailSlice = new TextDecoder("latin1").decode(tailBuf);
      if (!tailSlice.includes("%%EOF")) {
        return { valid: false, ext: "", mime: "", error: "Struktur akhir PDF (%%EOF) tidak valid atau file rusak." };
      }
    } else if (ext === "docx" || ext === "xlsx" || ext === "zip") {
      const isPkZip = headBuf.length >= 4 && headBuf[0] === 0x50 && headBuf[1] === 0x4b && (headBuf[2] === 0x03 || headBuf[2] === 0x05);
      if (!isPkZip) {
        return { valid: false, ext: "", mime: "", error: `Signature file .${ext} tidak valid atau file rusak.` };
      }
    } else if (ext === "doc" || ext === "xls") {
      const oleSig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
      const isOle = headBuf.length >= 8 && oleSig.every((v, i) => headBuf[i] === v);
      if (!isOle) {
        return { valid: false, ext: "", mime: "", error: `Signature file .${ext} tidak valid atau file rusak.` };
      }
    }

    return { valid: true, ext, mime: allowedMimes[0], error: null };
  }

  async function validatePdfFile(file, maxMb = 50) {
    if (!file) return "File PDF tidak ditemukan.";
    if (getFileExtension(file.name) !== "pdf") {
      return "Ekstensi file ditolak. Hanya file berformat .pdf yang diizinkan.";
    }
    const res = await validateReportFile(file, maxMb);
    return res.valid ? null : res.error;
  }

  async function validateCoverImage(blobOrFile) {
    if (!blobOrFile) return { valid: false, ext: "", error: "Gambar cover kosong." };
    if (blobOrFile.size > 4 * 1024 * 1024) {
      return { valid: false, ext: "", error: "Ukuran gambar cover melebihi 4 MB." };
    }

    const buf = new Uint8Array(await blobOrFile.arrayBuffer());
    const mime = String(blobOrFile.type || "").toLowerCase();

    if (mime === "image/jpeg" || mime === "image/jpg") {
      if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
        return { valid: true, ext: "jpg", mime: "image/jpeg", error: null };
      }
    }

    if (mime === "image/png") {
      const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      const match = buf.length >= 8 && pngSig.every((v, idx) => buf[idx] === v);
      if (match) {
        return { valid: true, ext: "png", mime: "image/png", error: null };
      }
    }

    if (mime === "image/webp") {
      if (
        buf.length >= 12 &&
        new TextDecoder("latin1").decode(buf.subarray(0, 4)) === "RIFF" &&
        new TextDecoder("latin1").decode(buf.subarray(8, 12)) === "WEBP"
      ) {
        return { valid: true, ext: "webp", mime: "image/webp", error: null };
      }
    }

    return { valid: false, ext: "", error: "Format gambar cover tidak valid (hanya WebP/PNG/JPEG)." };
  }

  async function validateMediaImage(file, maxMb = 5) {
    if (!file) return { valid: false, ext: "", mime: "", error: "File gambar tidak ditemukan." };
    if (file.size < 16) return { valid: false, ext: "", mime: "", error: "File gambar kosong atau rusak." };
    if (file.size > maxMb * 1024 * 1024) {
      return { valid: false, ext: "", mime: "", error: `Ukuran gambar maksimal ${maxMb} MB.` };
    }

    const buf = new Uint8Array(await file.arrayBuffer());
    const mime = String(file.type || "").toLowerCase();
    const nameLower = String(file.name || "").toLowerCase();

    if ((mime === "image/jpeg" || mime === "image/jpg" || nameLower.endsWith(".jpg") || nameLower.endsWith(".jpeg")) &&
        buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return { valid: true, ext: "jpg", mime: "image/jpeg", error: null };
    }

    const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if ((mime === "image/png" || nameLower.endsWith(".png")) &&
        buf.length >= 8 && pngSig.every((v, idx) => buf[idx] === v)) {
      return { valid: true, ext: "png", mime: "image/png", error: null };
    }

    if ((mime === "image/webp" || nameLower.endsWith(".webp")) &&
        buf.length >= 12 &&
        new TextDecoder("latin1").decode(buf.subarray(0, 4)) === "RIFF" &&
        new TextDecoder("latin1").decode(buf.subarray(8, 12)) === "WEBP") {
      return { valid: true, ext: "webp", mime: "image/webp", error: null };
    }

    return { valid: false, ext: "", mime: "", error: "Format gambar tidak valid. Gunakan JPG, PNG, atau WebP." };
  }

  function sanitizeFilename(name, fallback = "laporan-kinerja.pdf") {
    const clean = String(name || fallback)
      .split(/[\\/]/)
      .pop()
      .replace(/[^\w.\-\s()]/g, "_")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) return fallback;
    const ext = getFileExtension(clean);
    if (Object.prototype.hasOwnProperty.call(REPORT_EXT_MIME_MAP, ext)) {
      return clean;
    }
    const fallbackExt = getFileExtension(fallback) || "pdf";
    return `${clean}.${fallbackExt}`;
  }

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(String(str));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  function encodeStoragePath(objectPath) {
    return String(objectPath || "")
      .split("/")
      .filter(Boolean)
      .map((s) => encodeURIComponent(s))
      .join("/");
  }

  function xhrRequest(url, { method = "POST", headers = {}, body = null, onUploadProgress = null } = {}) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, url, true);
      Object.entries(headers).forEach(([k, v]) => {
        if (v !== undefined && v !== null) xhr.setRequestHeader(k, String(v));
      });
      if (xhr.upload && typeof onUploadProgress === "function") {
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) onUploadProgress(ev.loaded, ev.total);
        };
      }
      xhr.onload = () => {
        resolve({
          ok: xhr.status >= 200 && xhr.status < 300,
          status: xhr.status,
          responseText: xhr.responseText || "",
          getHeader: (name) => xhr.getResponseHeader(name)
        });
      };
      xhr.onerror = () => reject(new Error("Koneksi jaringan terputus saat mengunggah file."));
      xhr.ontimeout = () => reject(new Error("Waktu unggah habis (timeout). Periksa koneksi internet Anda."));
      xhr.send(body);
    });
  }

  async function uploadViaTusResumable(cfg, token, bucket, storagePath, file, contentType, onProgress) {
    const totalSize = file.size;
    const endpoint = `${cfg.url}/storage/v1/upload/resumable`;
    const metadata = [
      `bucketName ${toBase64Utf8(bucket)}`,
      `objectName ${toBase64Utf8(storagePath)}`,
      `contentType ${toBase64Utf8(contentType || "application/octet-stream")}`,
      `cacheControl ${toBase64Utf8("3600")}`
    ].join(",");

    const createRes = await xhrRequest(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: cfg.anonKey,
        "Tus-Resumable": "1.0.0",
        "Upload-Length": String(totalSize),
        "Upload-Metadata": metadata,
        "x-upsert": "false"
      }
    });

    if (!createRes.ok) {
      let msg = `Gagal memulai upload resumable (HTTP ${createRes.status}).`;
      try {
        const j = JSON.parse(createRes.responseText);
        if (j.message || j.error) msg = j.message || j.error;
      } catch (_) {}
      throw new Error(msg);
    }

    const locationHeader = createRes.getHeader("Location") || "";
    const uploadUrl = /^https?:\/\//i.test(locationHeader)
      ? locationHeader
      : `${cfg.url}${locationHeader.startsWith("/") ? "" : "/"}${locationHeader}`;

    const CHUNK_SIZE = 6 * 1024 * 1024; // 6 MB per chunk (rekomendasi Supabase TUS)
    let offset = 0;

    while (offset < totalSize) {
      const end = Math.min(offset + CHUNK_SIZE, totalSize);
      const chunk = file.slice(offset, end);
      let attempt = 0;
      let chunkDone = false;

      while (!chunkDone && attempt < 3) {
        attempt += 1;
        try {
          const patchRes = await xhrRequest(uploadUrl, {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              apikey: cfg.anonKey,
              "Tus-Resumable": "1.0.0",
              "Upload-Offset": String(offset),
              "Content-Type": "application/offset+octet-stream"
            },
            body: chunk,
            onUploadProgress: (loaded) => {
              if (typeof onProgress === "function") {
                onProgress(Math.min(offset + loaded, totalSize), totalSize);
              }
            }
          });

          if (!patchRes.ok) {
            throw new Error(`Chunk upload gagal (HTTP ${patchRes.status}).`);
          }

          const nextOffsetHeader = patchRes.getHeader("Upload-Offset");
          offset = nextOffsetHeader ? Number(nextOffsetHeader) : end;
          chunkDone = true;
          if (typeof onProgress === "function") {
            onProgress(offset, totalSize);
          }
        } catch (err) {
          if (attempt >= 3) {
            throw new Error(`Upload terputus pada ${Math.round((offset / totalSize) * 100)}%: ${err.message}`);
          }
          await new Promise((r) => setTimeout(r, 1000 * attempt));
        }
      }
    }
  }

  async function uploadToStorageWithProgress(bucket, storagePath, fileOrBlob, { contentType = "application/octet-stream", onProgress = null } = {}) {
    const cfg = getConfig();
    const token = await getAccessToken();
    if (!cfg.url || !token) {
      throw new Error("Sesi administrator tidak valid. Silakan login kembali.");
    }

    const totalSize = fileOrBlob.size || 0;
    if (typeof onProgress === "function") onProgress(0, totalSize);

    // Gunakan TUS Resumable Upload untuk file > 6 MB agar hemat memori dan mendukung retry
    if (totalSize > 6 * 1024 * 1024) {
      await uploadViaTusResumable(cfg, token, bucket, storagePath, fileOrBlob, contentType, onProgress);
      return;
    }

    const endpoint = `${cfg.url}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeStoragePath(storagePath)}`;
    const res = await xhrRequest(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: cfg.anonKey,
        "Content-Type": contentType,
        "x-upsert": "false"
      },
      body: fileOrBlob,
      onUploadProgress: (loaded, total) => {
        if (typeof onProgress === "function") onProgress(loaded, total || totalSize);
      }
    });

    if (!res.ok) {
      let msg = `Gagal mengunggah file ke Storage (HTTP ${res.status}).`;
      try {
        const j = JSON.parse(res.responseText);
        if (j.message || j.error) msg = j.message || j.error;
      } catch (_) {}
      throw new Error(msg);
    }

    if (typeof onProgress === "function") onProgress(totalSize, totalSize);
  }

  async function getAccessToken() {
    const client = getClient();
    if (!client) return "";
    const { data } = await client.auth.getSession();
    return data?.session?.access_token || "";
  }

  async function verifyActiveAdminSession() {
    const client = getClient();
    if (!client) return null;

    const { data: sessionData, error: sessionErr } = await client.auth.getSession();
    if (sessionErr || !sessionData?.session) return null;

    const { data: userData, error: userErr } = await client.auth.getUser();
    if (userErr || !userData?.user) {
      await client.auth.signOut().catch(() => {});
      return null;
    }

    const { data: profile, error: profErr } = await client
      .from("admin_profiles")
      .select("id, email, username, display_name, role, is_active, created_at, last_login_at")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (
      profErr ||
      !profile ||
      !profile.is_active ||
      (profile.role !== "admin" && profile.role !== "super_admin")
    ) {
      await client.auth.signOut().catch(() => {});
      return null;
    }

    return {
      user: userData.user,
      session: sessionData.session,
      profile
    };
  }

  function onSessionExpired(callback) {
    const client = getClient();
    if (!client || typeof callback !== "function") return null;
    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (!session && event !== "INITIAL_SESSION")) {
        callback(event);
      }
    });
    return data?.subscription || null;
  }

  async function callAdminUsersApi(method, payload = null, query = "") {
    const cfg = getConfig();
    const token = await getAccessToken();
    if (!token) {
      throw new Error("Sesi autentikasi telah berakhir. Silakan login kembali.");
    }

    const suffix = query ? `?${query}` : "";
    const host = window.location.hostname;
    const port = window.location.port;
    const isLocalNodeServer =
      window.location.protocol.startsWith("http") &&
      (host === "127.0.0.1" || host === "localhost") &&
      port === "3000";

    let res = null;

    if (isLocalNodeServer) {
      // Metode 1: Backend Node.js lokal (127.0.0.1:3000 / localhost:3000)
      res = await fetch(`/api/admin/users${suffix}`, {
        method,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          ...(payload && method !== "GET" ? { "Content-Type": "application/json" } : {})
        },
        body: payload && method !== "GET" ? JSON.stringify(payload) : undefined
      });
    } else {
      // Metode 2: Supabase Edge Function (Live Server :5500, GitHub Pages, atau hosting statis)
      const edgeUrl = `${cfg.url}/functions/v1/${encodeURIComponent(cfg.usersFunctionName || "admin-users")}${suffix}`;
      const headers = {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        apikey: cfg.anonKey
      };
      const fetchOpts = { method, headers };
      if (payload && method !== "GET") {
        headers["Content-Type"] = "application/json";
        fetchOpts.body = JSON.stringify(payload);
      }

      try {
        res = await fetch(edgeUrl, fetchOpts);
        if (res.status === 404) {
          res = null;
        }
      } catch (_) {
        res = null;
      }

      // Fallback read-only GET ke tabel admin_profiles jika Edge Function belum di-deploy
      if (!res && method === "GET") {
        const client = getClient();
        if (client) {
          const { data: profiles, error: profErr } = await client
            .from("admin_profiles")
            .select("id, email, username, display_name, role, is_active, created_at, last_login_at")
            .order("created_at", { ascending: false });
          if (!profErr && Array.isArray(profiles)) {
            return { ok: true, users: profiles, readOnlyFallback: true };
          }
        }
      }

      if (!res) {
        throw new Error(
          "Edge Function 'admin-users' belum di-deploy di Supabase. " +
          "Gunakan 'npm start' lalu buka http://127.0.0.1:3000/admin/dashboard.html, atau deploy Edge Function 'admin-users' ke Supabase."
        );
      }
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || `Gagal memproses permintaan pengguna (HTTP ${res.status}).`);
    }
    return data;
  }

  async function resolvePublicReportUrls(row) {
    const cfg = getConfig();
    const client = getClient();

    // Proxy mode is optional and only works after deploying the laporan-file Edge Function.
    if (cfg.useEdgeFileProxy && cfg.url) {
      const base = `${cfg.url}/functions/v1/laporan-file?id=${encodeURIComponent(row.id)}`;
      return {
        coverUrl: row.cover_storage_path && !row.cover_fallback ? `${base}&asset=cover` : "",
        pdfUrl: `${base}&asset=pdf&disposition=inline`,
        downloadUrl: `${base}&asset=pdf&disposition=attachment`
      };
    }

    const bucketName = row.storage_bucket || cfg.bucket;
    const safeDownloadName = sanitizeFilename(row.nama_file_asli || `${row.judul_laporan || "laporan-kinerja"}.pdf`);
    if (!client) return { coverUrl: "", pdfUrl: "", downloadUrl: "" };

    let pdfUrl = "";
    let downloadUrl = "";
    let coverUrl = "";

    // Bucket laporan-kinerja bersifat PRIVATE. getPublicUrl() hanya membentuk URL
    // tanpa memeriksa keberadaan objek/bucket dan menyebabkan URL /object/public/... gagal.
    // Signed URL memberikan akses terbatas waktu dan tetap tunduk pada Storage RLS.
    if (row.storage_path) {
      const { data: viewData, error: viewError } = await client.storage
        .from(bucketName)
        .createSignedUrl(row.storage_path, 3600);
      if (!viewError && viewData?.signedUrl) pdfUrl = viewData.signedUrl;

      const { data: downloadData, error: downloadError } = await client.storage
        .from(bucketName)
        .createSignedUrl(row.storage_path, 3600, { download: safeDownloadName });
      if (!downloadError && downloadData?.signedUrl) downloadUrl = downloadData.signedUrl;
      if (!downloadUrl) downloadUrl = pdfUrl;
    }

    if (row.cover_storage_path && !row.cover_fallback) {
      const { data: coverData, error: coverError } = await client.storage
        .from(bucketName)
        .createSignedUrl(row.cover_storage_path, 3600);
      if (!coverError && coverData?.signedUrl) coverUrl = coverData.signedUrl;
    }

    return { coverUrl, pdfUrl, downloadUrl };
  }

  async function getAdminSignedUrl(storagePath, downloadName = "") {
    if (!storagePath) return "";
    const cfg = getConfig();
    const client = getClient();
    if (!client) return "";

    const opts = downloadName ? { download: sanitizeFilename(downloadName) } : undefined;
    const { data, error } = await client.storage.from(cfg.bucket).createSignedUrl(storagePath, 300, opts);
    if (error || !data?.signedUrl) {
      throw new Error(error?.message || "Gagal membuat URL sementara untuk file.");
    }
    return data.signedUrl;
  }

  function getPublicMediaUrl(storagePath) {
    if (!storagePath) return "";
    if (/^https?:\/\//i.test(storagePath) || storagePath.startsWith("assets/")) {
      return storagePath;
    }
    const cfg = getConfig();
    const client = getClient();
    if (!client) return storagePath;
    const { data } = client.storage.from(cfg.mediaBucket).getPublicUrl(storagePath);
    return data?.publicUrl || storagePath;
  }

  async function fetchPublicSettings() {
    const client = getClient();
    if (!client) return null;
    try {
      const { data, error } = await client
        .from("pengaturan_situs")
        .select("key, value")
        .eq("is_public", true);
      if (error || !Array.isArray(data) || !data.length) return null;
      const map = {};
      data.forEach((row) => {
        map[row.key] = row.value;
      });
      return map;
    } catch (_) {
      return null;
    }
  }

  async function fetchPublishedContent(table, orderCols = []) {
    const client = getClient();
    if (!client) return null;
    try {
      let query = client.from(table).select("*").eq("status_publikasi", "published");
      orderCols.forEach((o) => {
        query = query.order(o.col, { ascending: o.asc !== false });
      });
      const { data, error } = await query;
      if (error || !Array.isArray(data)) return null;
      return data;
    } catch (_) {
      return null;
    }
  }

  window.BalmonSupabase = {
    getConfig,
    isConfigured,
    getClient,
    computeSha256Hex,
    getFileExtension,
    validateReportFile,
    validatePdfFile,
    validateCoverImage,
    validateMediaImage,
    sanitizeFilename,
    uploadToStorageWithProgress,
    getAccessToken,
    verifyActiveAdminSession,
    onSessionExpired,
    callAdminUsersApi,
    resolvePublicReportUrls,
    getAdminSignedUrl,
    getPublicMediaUrl,
    fetchPublicSettings,
    fetchPublishedContent
  };
})();
