/* ==========================================================================
   SUPABASE SERVER CLIENT (REST, AUTH, STORAGE) — PURE NODE.JS FETCH
   - Menggunakan SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY hanya di backend
   - Tidak pernah mengekspos service_role key ke frontend
   ========================================================================== */

"use strict";

function getSupabaseEnv() {
  const url = String(process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const anonKey = String(process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || "").trim();
  const serviceRoleKey = String(
  process.env.BALMON_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  ""
).trim();
  const useEdgeFileProxy = String(process.env.USE_EDGE_FILE_PROXY || "false").toLowerCase() === "true";

  const validUrl = /^https?:\/\//i.test(url) && !url.includes("PROJECT_REF");
  const validAnon = Boolean(anonKey) && !anonKey.includes("YOUR_SUPABASE") && !anonKey.includes("MASUKKAN_");
  const validService = Boolean(serviceRoleKey) && !serviceRoleKey.includes("YOUR_SUPABASE") && !serviceRoleKey.includes("MASUKKAN_");

  return {
    url: validUrl ? url : "",
    anonKey: validAnon ? anonKey : "",
    serviceRoleKey: validService ? serviceRoleKey : "",
    useEdgeFileProxy,
    bucket: "laporan-kinerja",
    mediaBucket: "media-publik"
  };
}

function isPublicConfigured() {
  const cfg = getSupabaseEnv();
  return Boolean(cfg.url && cfg.anonKey);
}

function isAdminApiReady() {
  const cfg = getSupabaseEnv();
  return Boolean(cfg.url && cfg.serviceRoleKey);
}

function getPublicClientConfig() {
  const cfg = getSupabaseEnv();
  return {
    url: cfg.url,
    anonKey: cfg.anonKey,
    bucket: cfg.bucket,
    mediaBucket: cfg.mediaBucket,
    useEdgeFileProxy: cfg.useEdgeFileProxy,
    contactFunctionName: "contact-submit",
    usersFunctionName: "admin-users"
  };
}

function encodeStoragePath(objectPath) {
  return String(objectPath || "")
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}


async function supabaseRequest(endpointPath, {
  method = "GET",
  headers = {},
  body = undefined,
  useServiceRole = true
} = {}) {
  const cfg = getSupabaseEnv();

  const apiKey = useServiceRole
    ? cfg.serviceRoleKey
    : (cfg.anonKey || cfg.serviceRoleKey);

  if (!cfg.url || !apiKey) {
    const err = new Error(
      "Konfigurasi Supabase backend belum tersedia di environment (.env)."
    );
    err.statusCode = 503;
    throw err;
  }

  // Kunci baru sb_secret_ / sb_publishable_ dikirim melalui apikey saja.
  // Kunci lama berbentuk JWT (eyJ...) tetap menggunakan Authorization.
  const reqHeaders = {
    apikey: apiKey,
    ...(!apiKey.startsWith("sb_")
      ? { Authorization: `Bearer ${apiKey}` }
      : {}),
    ...headers
  };

  const res = await fetch(`${cfg.url}${endpointPath}`, {
    method,
    headers: reqHeaders,
    body
  });

  const contentType = res.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const msg =
        data?.msg ||
        data?.message ||
        data?.error_description ||
        data?.error ||
        `HTTP ${res.status}`;

      const err = new Error(msg);
      err.statusCode = res.status;
      err.body = data;
      throw err;
    }

    return data;
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const err = new Error(text || `HTTP ${res.status}`);
    err.statusCode = res.status;
    throw err;
  }

  return res;
}


async function restSelect(table, queryString = "", { useServiceRole = true } = {}) {
  const sep = queryString ? `?${queryString}` : "";
  return supabaseRequest(`/rest/v1/${encodeURIComponent(table)}${sep}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    useServiceRole
  });
}

async function restInsert(table, payload, { prefer = "return=representation", useServiceRole = true } = {}) {
  return supabaseRequest(`/rest/v1/${encodeURIComponent(table)}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Prefer: prefer
    },
    body: JSON.stringify(payload),
    useServiceRole
  });
}

async function restUpdate(table, filterQuery, payload, { prefer = "return=representation", useServiceRole = true } = {}) {
  return supabaseRequest(`/rest/v1/${encodeURIComponent(table)}?${filterQuery}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Prefer: prefer
    },
    body: JSON.stringify(payload),
    useServiceRole
  });
}

async function restDelete(table, filterQuery, { useServiceRole = true } = {}) {
  return supabaseRequest(`/rest/v1/${encodeURIComponent(table)}?${filterQuery}`, {
    method: "DELETE",
    headers: { Prefer: "return=representation" },
    useServiceRole
  });
}

async function verifyBearerAdmin(bearerToken) {
  const cfg = getSupabaseEnv();
  const token = String(bearerToken || "").trim();
  if (!token || !cfg.url || !(cfg.serviceRoleKey || cfg.anonKey)) {
    return null;
  }

  const userRes = await fetch(`${cfg.url}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: cfg.serviceRoleKey || cfg.anonKey,
      Authorization: `Bearer ${token}`
    }
  });

  if (!userRes.ok) return null;
  const user = await userRes.json().catch(() => null);
  if (!user?.id) return null;

  const profiles = await restSelect(
    "admin_profiles",
    `id=eq.${encodeURIComponent(user.id)}&select=id,email,username,display_name,role,is_active&limit=1`,
    { useServiceRole: true }
  ).catch(() => []);

  const profile = Array.isArray(profiles) ? profiles[0] : null;
  if (!profile || !profile.is_active || !["admin", "super_admin"].includes(profile.role)) {
    return null;
  }

  return { user, profile };
}

async function downloadStorageObject(bucket, objectPath) {
  const cfg = getSupabaseEnv();
  if (!cfg.url || !cfg.serviceRoleKey) {
    const err = new Error("Konfigurasi Supabase Storage backend belum tersedia.");
    err.statusCode = 503;
    throw err;
  }
  const encoded = encodeStoragePath(objectPath);
  const res = await fetch(`${cfg.url}/storage/v1/object/${encodeURIComponent(bucket)}/${encoded}`, {
    method: "GET",
    headers: {
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${cfg.serviceRoleKey}`
    }
  });
  if (!res.ok) {
    const err = new Error("File tidak ditemukan di Supabase Storage.");
    err.statusCode = res.status === 400 || res.status === 404 ? 404 : res.status;
    throw err;
  }
  const arrayBuf = await res.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuf),
    contentType: res.headers.get("content-type") || "application/octet-stream"
  };
}

async function uploadStorageObject(bucket, objectPath, buffer, contentType) {
  const encoded = encodeStoragePath(objectPath);
  return supabaseRequest(`/storage/v1/object/${encodeURIComponent(bucket)}/${encoded}`, {
    method: "POST",
    headers: {
      "Content-Type": contentType,
      "x-upsert": "false"
    },
    body: buffer,
    useServiceRole: true
  });
}

async function deleteStorageObjects(bucket, paths) {
  const cleanPaths = (paths || []).filter(Boolean);
  if (!cleanPaths.length) return;
  return supabaseRequest(`/storage/v1/object/${encodeURIComponent(bucket)}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: cleanPaths }),
    useServiceRole: true
  });
}

async function addAuditLog({ adminId = null, adminUsername, action, targetType, targetId = null, targetTitle = null, details = "" }) {
  if (!isAdminApiReady()) return;
  try {
    await restInsert(
      "audit_logs",
      {
        admin_id: adminId || null,
        admin_username: String(adminUsername || "system"),
        action: String(action),
        target_type: String(targetType),
        target_id: targetId ? String(targetId) : null,
        target_title: targetTitle ? String(targetTitle) : null,
        details: String(details || "")
      },
      { prefer: "return=minimal", useServiceRole: true }
    );
  } catch (_) {}
}

module.exports = {
  getSupabaseEnv,
  isPublicConfigured,
  isAdminApiReady,
  getPublicClientConfig,
  supabaseRequest,
  restSelect,
  restInsert,
  restUpdate,
  restDelete,
  verifyBearerAdmin,
  downloadStorageObject,
  uploadStorageObject,
  deleteStorageObjects,
  addAuditLog
};
