/* ==========================================================================
   ADMIN LOGIN SCRIPT (SUPABASE AUTH + ADMIN_PROFILES VERIFICATION)
   - Hanya administrator/pengelola terdaftar pada tabel admin_profiles (is_active = true)
   - Menangani session kedaluwarsa (?expired=1), akses ditolak (?denied=1),
     loading state, validasi input, dan pencegahan double-submit
   ========================================================================== */

(function () {
  "use strict";

  const form = document.getElementById("admin-login-form");
  const emailInput = document.getElementById("admin-username");
  const passwordInput = document.getElementById("admin-password");
  const togglePwdBtn = document.getElementById("toggle-password-btn");
  const eyeOpen = document.getElementById("eye-icon-open");
  const eyeClosed = document.getElementById("eye-icon-closed");
  const submitBtn = document.getElementById("admin-login-submit");
  const errorBox = document.getElementById("admin-login-error");
  const successBox = document.getElementById("admin-login-success");
  const setupNotice = document.getElementById("admin-setup-notice");

  const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:\s@"]+@[^\s@<>()[\]\\,;:\s@"]+\.[^\s@<>()[\]\\,;:\s@"]{2,}$/;
  let isSubmitting = false;

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.classList.add("is-visible");
  }

  function showSuccess(msg) {
    if (!successBox) return;
    successBox.textContent = msg;
    successBox.classList.add("is-visible");
  }

  function clearFeedback() {
    if (errorBox) {
      errorBox.textContent = "";
      errorBox.classList.remove("is-visible");
    }
    if (successBox) {
      successBox.textContent = "";
      successBox.classList.remove("is-visible");
    }
  }

  function showSetupHtml(html) {
    if (!setupNotice) return;
    setupNotice.innerHTML = html;
    setupNotice.classList.add("is-visible");
  }

  function setLoading(busy) {
    isSubmitting = busy;
    if (!submitBtn) return;
    submitBtn.disabled = busy;
    submitBtn.classList.toggle("is-loading", busy);
    const labelEl = submitBtn.querySelector(".btn-label");
    if (labelEl) {
      labelEl.textContent = busy ? "Memverifikasi..." : "Login";
    }
  }

  async function checkBackendAndSession() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("expired") === "1") {
      showSetupHtml("Sesi Anda telah berakhir atau logout berhasil. Silakan login kembali.");
    } else if (params.get("denied") === "1") {
      showError("Akses ditolak. Akun Anda tidak memiliki otorisasi administrator atau pengelola aktif.");
    }

    if (window.location.protocol === "file:") {
      showSetupHtml(
        "Halaman dibuka langsung via <code>file://</code>. Jalankan server aplikasi dengan <code>npm start</code> lalu buka <code>http://localhost:3000/admin/login.html</code> agar konfigurasi <code>.env</code> terbaca."
      );
      return;
    }

    const sb = window.BalmonSupabase;
    const cfg = sb ? sb.getConfig() : {};

    if (!sb || !sb.isConfigured()) {
      if (cfg.url && !cfg.anonKey) {
        showSetupHtml(
          `Project URL Supabase terhubung (<code>${cfg.url}</code>), namun <strong>Publishable Key</strong> (<code>SUPABASE_PUBLISHABLE_KEY</code> atau <code>SUPABASE_ANON_KEY</code>) belum diisi pada file <code>.env</code> lokal.`
        );
      } else {
        showSetupHtml(
          "Konfigurasi Supabase belum diisi. Lengkapi <code>SUPABASE_URL</code> dan <code>SUPABASE_PUBLISHABLE_KEY</code> (atau <code>SUPABASE_ANON_KEY</code>) pada file <code>.env</code> lalu muat ulang halaman."
        );
      }
      return;
    }

    try {
      const adminAuth = await sb.verifyActiveAdminSession();
      if (adminAuth) {
        window.location.replace("dashboard.html");
      }
    } catch (_) {
      showError("Gagal memeriksa sesi Supabase Auth. Periksa koneksi internet dan konfigurasi proyek Supabase.");
    }
  }

  if (togglePwdBtn && passwordInput) {
    togglePwdBtn.addEventListener("click", () => {
      const isHidden = passwordInput.type === "password";
      passwordInput.type = isHidden ? "text" : "password";
      togglePwdBtn.setAttribute("aria-label", isHidden ? "Sembunyikan password" : "Tampilkan password");
      togglePwdBtn.setAttribute("aria-pressed", String(isHidden));
      if (eyeOpen) eyeOpen.hidden = isHidden;
      if (eyeClosed) eyeClosed.hidden = !isHidden;
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isSubmitting) return;
      clearFeedback();

      if (!window.BalmonSupabase || !window.BalmonSupabase.isConfigured()) {
        showError("Konfigurasi Supabase (URL & Publishable Key) belum diatur pada server lokal (.env).");
        return;
      }

      const email = (emailInput?.value || "").trim().toLowerCase();
      const password = passwordInput?.value || "";

      if (!email) {
        showError("Email administrator wajib diisi.");
        emailInput?.focus();
        return;
      }

      if (!EMAIL_REGEX.test(email)) {
        showError("Format email administrator tidak valid.");
        emailInput?.focus();
        return;
      }

      if (!password) {
        showError("Password wajib diisi.");
        passwordInput?.focus();
        return;
      }

      setLoading(true);

      try {
        const client = window.BalmonSupabase.getClient();
        const { data, error } = await client.auth.signInWithPassword({ email, password });

        if (error || !data?.user) {
          const msgLower = String(error?.message || "").toLowerCase();
          if (msgLower.includes("banned")) {
            showError("Akun Anda sedang dinonaktifkan oleh Administrator.");
          } else if (msgLower.includes("email not confirmed")) {
            showError("Email akun belum terkonfirmasi di Supabase Auth.");
          } else {
            showError("Email atau password salah. Periksa kembali kredensial Anda.");
          }
          setLoading(false);
          return;
        }

        const adminAuth = await window.BalmonSupabase.verifyActiveAdminSession();
        if (!adminAuth) {
          await client.auth.signOut().catch(() => {});
          showError("Akses ditolak. Akun ini tidak terdaftar sebagai Administrator atau Pengelola aktif.");
          setLoading(false);
          return;
        }

       try {
  await client.rpc("record_admin_auth_event", {
    p_action: "LOGIN_SUCCESS"
  });
} catch (rpcError) {
  console.warn("[BALMON AUDIT] Gagal mencatat aktivitas login:", rpcError);
}
        showSuccess("Login berhasil. Mengalihkan ke Dashboard Administrator...");
        window.location.replace("dashboard.html");
      } catch (err) {
  console.error("[BALMON LOGIN ERROR]", err);

  showError(
    "Terjadi kesalahan: " +
    (err?.message || "Kesalahan tidak diketahui. Periksa Console browser.")
  );

  setLoading(false);
}
    });
  }

  document.addEventListener("DOMContentLoaded", checkBackendAndSession);
})();
