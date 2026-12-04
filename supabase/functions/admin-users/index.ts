// Supabase Edge Function: Manajemen Pengguna Administrator (Khusus Role super_admin)
// Deploy: supabase functions deploy admin-users --no-verify-jwt

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:\s@"]+@[^\s@<>()[\]\\,;:\s@"]+\.[^\s@<>()[\]\\,;:\s@"]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{4,32}$/;

function jsonResponse(status: number, payload: Record<string, unknown>) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function validatePasswordStrength(password: string): string | null {
  if (typeof password !== "string" || password.length < 12) {
    return "Password minimal 12 karakter.";
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^a-zA-Z0-9]/.test(password)) {
    return "Password harus mengandung huruf besar, huruf kecil, angka, dan simbol.";
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { ok: false, error: "Konfigurasi backend Supabase belum tersedia." });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return jsonResponse(401, { ok: false, error: "Token autentikasi tidak ditemukan." });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Verifikasi JWT dan status super_admin aktif
  const { data: userData, error: userErr } = await adminClient.auth.getUser(token);
  if (userErr || !userData?.user?.id) {
    return jsonResponse(401, { ok: false, error: "Sesi autentikasi tidak valid atau telah kedaluwarsa." });
  }

  const callerId = userData.user.id;
  const { data: callerProfile, error: profErr } = await adminClient
    .from("admin_profiles")
    .select("id, email, username, display_name, role, is_active")
    .eq("id", callerId)
    .maybeSingle();

  if (profErr || !callerProfile || !callerProfile.is_active) {
    return jsonResponse(403, { ok: false, error: "Akun tidak memiliki akses administrator aktif." });
  }

  if (callerProfile.role !== "super_admin") {
    return jsonResponse(403, { ok: false, error: "Akses ditolak. Fitur Manajemen Pengguna hanya untuk Super Admin." });
  }

  try {
    if (req.method === "GET") {
      const { data: users, error } = await adminClient
        .from("admin_profiles")
        .select("id, email, username, display_name, role, is_active, created_at, last_login_at")
        .order("created_at", { ascending: false });

      if (error) {
        return jsonResponse(500, { ok: false, error: error.message });
      }
      return jsonResponse(200, { ok: true, users: users ?? [] });
    }

    const body = await req.json().catch(() => null) as Record<string, unknown> | null;

    if (req.method === "POST") {
      if (!body) return jsonResponse(400, { ok: false, error: "Payload JSON tidak valid." });

      const email = String(body.email ?? "").trim().toLowerCase();
      const username = String(body.username ?? "").trim();
      const displayName = String(body.display_name ?? "").trim();
      const password = String(body.password ?? "");
      const role = body.role === "super_admin" ? "super_admin" : "admin";
      const isActive = body.is_active !== false;

      if (!EMAIL_REGEX.test(email) || email.length > 160) {
        return jsonResponse(400, { ok: false, error: "Format email administrator tidak valid." });
      }
      if (!USERNAME_REGEX.test(username)) {
        return jsonResponse(400, { ok: false, error: "Username harus 4-32 karakter (huruf, angka, titik, garis bawah, atau tanda hubung)." });
      }
      if (displayName.length < 3 || displayName.length > 100) {
        return jsonResponse(400, { ok: false, error: "Nama tampilan harus antara 3 hingga 100 karakter." });
      }
      const pwdErr = validatePasswordStrength(password);
      if (pwdErr) {
        return jsonResponse(400, { ok: false, error: pwdErr });
      }

      const { data: dupCheck } = await adminClient
        .from("admin_profiles")
        .select("id, email, username")
        .or(`email.ilike.${email},username.ilike.${username}`)
        .limit(1);

      if (dupCheck && dupCheck.length > 0) {
        return jsonResponse(409, { ok: false, error: "Email atau username sudah terdaftar." });
      }

      const { data: authCreated, error: authErr } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        ban_duration: isActive ? "none" : "876000h",
        user_metadata: { username, display_name: displayName },
      });

      if (authErr || !authCreated?.user?.id) {
        return jsonResponse(400, { ok: false, error: authErr?.message || "Gagal membuat akun pada Supabase Auth." });
      }

      const newId = authCreated.user.id;
      const { data: profileCreated, error: insErr } = await adminClient
        .from("admin_profiles")
        .insert({
          id: newId,
          email,
          username,
          display_name: displayName,
          role,
          is_active: isActive,
        })
        .select("id, email, username, display_name, role, is_active, created_at, last_login_at")
        .single();

      if (insErr) {
        await adminClient.auth.admin.deleteUser(newId).catch(() => {});
        return jsonResponse(400, { ok: false, error: `Gagal menyimpan profil admin: ${insErr.message}` });
      }

      await adminClient.from("audit_logs").insert({
        admin_id: callerProfile.id,
        admin_username: callerProfile.username,
        action: "CREATE_ADMIN_USER",
        target_type: "admin",
        target_id: newId,
        target_title: username,
        details: `Menambahkan akun administrator baru (${email}, role: ${role}).`,
      });

      return jsonResponse(201, { ok: true, user: profileCreated });
    }

    if (req.method === "PATCH") {
      if (!body) return jsonResponse(400, { ok: false, error: "Payload JSON tidak valid." });

      const targetId = String(body.id ?? "").trim();
      if (!targetId) return jsonResponse(400, { ok: false, error: "ID pengguna wajib disertakan." });

      const { data: targetUser } = await adminClient
        .from("admin_profiles")
        .select("*")
        .eq("id", targetId)
        .maybeSingle();

      if (!targetUser) {
        return jsonResponse(404, { ok: false, error: "Pengguna tidak ditemukan." });
      }

      const username = body.username !== undefined ? String(body.username).trim() : targetUser.username;
      const displayName = body.display_name !== undefined ? String(body.display_name).trim() : targetUser.display_name;
      const role = body.role !== undefined ? (body.role === "super_admin" ? "super_admin" : "admin") : targetUser.role;
      const isActive = body.is_active !== undefined ? Boolean(body.is_active) : targetUser.is_active;
      const newPassword = body.password !== undefined ? String(body.password) : "";

      if (!USERNAME_REGEX.test(username)) {
        return jsonResponse(400, { ok: false, error: "Username harus 4-32 karakter (huruf, angka, titik, garis bawah, atau tanda hubung)." });
      }
      if (displayName.length < 3 || displayName.length > 100) {
        return jsonResponse(400, { ok: false, error: "Nama tampilan harus antara 3 hingga 100 karakter." });
      }
      if (newPassword) {
        const pwdErr = validatePasswordStrength(newPassword);
        if (pwdErr) return jsonResponse(400, { ok: false, error: pwdErr });
      }

      if (targetId === callerProfile.id && (!isActive || role !== "super_admin")) {
        return jsonResponse(400, { ok: false, error: "Anda tidak dapat menonaktifkan atau menurunkan role akun Anda sendiri." });
      }

      if (targetUser.role === "super_admin" && (!isActive || role !== "super_admin")) {
        const { count } = await adminClient
          .from("admin_profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "super_admin")
          .eq("is_active", true);
        if ((count ?? 0) <= 1) {
          return jsonResponse(400, { ok: false, error: "Sistem harus memiliki minimal satu Super Admin aktif." });
        }
      }

      const { data: dupUser } = await adminClient
        .from("admin_profiles")
        .select("id")
        .ilike("username", username)
        .neq("id", targetId)
        .limit(1);

      if (dupUser && dupUser.length > 0) {
        return jsonResponse(409, { ok: false, error: `Username "${username}" sudah digunakan.` });
      }

      const authUpdates: Record<string, unknown> = {
        ban_duration: isActive ? "none" : "876000h",
        user_metadata: { username, display_name: displayName },
      };
      if (newPassword) authUpdates.password = newPassword;

      const { error: authUpdErr } = await adminClient.auth.admin.updateUserById(targetId, authUpdates);
      if (authUpdErr) {
        return jsonResponse(400, { ok: false, error: `Gagal memperbarui Auth user: ${authUpdErr.message}` });
      }

      const { data: updatedProfile, error: profUpdErr } = await adminClient
        .from("admin_profiles")
        .update({ username, display_name: displayName, role, is_active: isActive })
        .eq("id", targetId)
        .select("id, email, username, display_name, role, is_active, created_at, last_login_at")
        .single();

      if (profUpdErr) {
        return jsonResponse(400, { ok: false, error: `Gagal memperbarui profil: ${profUpdErr.message}` });
      }

      await adminClient.from("audit_logs").insert({
        admin_id: callerProfile.id,
        admin_username: callerProfile.username,
        action: "UPDATE_ADMIN_USER",
        target_type: "admin",
        target_id: targetId,
        target_title: username,
        details: `Memperbarui pengguna ${targetUser.email} (role: ${role}, aktif: ${isActive}${newPassword ? ", password direset" : ""}).`,
      });

      return jsonResponse(200, { ok: true, user: updatedProfile });
    }

    if (req.method === "DELETE") {
      const url = new URL(req.url);
      const targetId = String(body?.id ?? url.searchParams.get("id") ?? "").trim();
      if (!targetId) {
        return jsonResponse(400, { ok: false, error: "ID pengguna wajib disertakan." });
      }
      if (targetId === callerProfile.id) {
        return jsonResponse(400, { ok: false, error: "Anda tidak dapat menghapus akun Anda sendiri." });
      }

      const { data: targetUser } = await adminClient
        .from("admin_profiles")
        .select("*")
        .eq("id", targetId)
        .maybeSingle();

      if (!targetUser) {
        return jsonResponse(404, { ok: false, error: "Pengguna tidak ditemukan." });
      }

      if (targetUser.role === "super_admin" && targetUser.is_active) {
        const { count } = await adminClient
          .from("admin_profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "super_admin")
          .eq("is_active", true);
        if ((count ?? 0) <= 1) {
          return jsonResponse(400, { ok: false, error: "Tidak dapat menghapus satu-satunya Super Admin aktif." });
        }
      }

      const { error: delAuthErr } = await adminClient.auth.admin.deleteUser(targetId);
      if (delAuthErr) {
        return jsonResponse(400, { ok: false, error: `Gagal menghapus user dari Auth: ${delAuthErr.message}` });
      }

      await adminClient.from("audit_logs").insert({
        admin_id: callerProfile.id,
        admin_username: callerProfile.username,
        action: "DELETE_ADMIN_USER",
        target_type: "admin",
        target_id: targetId,
        target_title: targetUser.username,
        details: `Menghapus akun administrator ${targetUser.email} (${targetUser.role}).`,
      });

      return jsonResponse(200, { ok: true, deleted: true });
    }

    return jsonResponse(405, { ok: false, error: "Metode HTTP tidak diizinkan." });
  } catch (err) {
    return jsonResponse(500, { ok: false, error: err instanceof Error ? err.message : "Kesalahan internal server." });
  }
});
