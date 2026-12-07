/* ==========================================================================
   ADMIN DASHBOARD SCRIPT — SUPABASE AUTH, POSTGRESQL (RLS), STORAGE & RBAC
   - Ringkasan Dashboard + Grafik Analitik Real-time
   - Manajemen Laporan Kinerja (PDF + Cover + Signed URLs)
   - Manajemen Pengaduan & Kontak
   - Manajemen Konten Publik (Berita, Galeri + Upload Gambar, Regulasi, FAQ)
   - Manajemen Pengguna Administrator (Khusus Super Admin)
   - Riwayat Aktivitas (Audit Log) & Pengaturan Profil / Password / Situs
   ========================================================================== */

(function () {
  "use strict";

  const PDFJS_WORKER_SRC = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const MAX_REPORT_MB = 50;
  const PAGE_SIZE = 8;

  let currentAdmin = null;
  let allReports = [];
  let allLogs = [];
  let allComplaints = [];
  let allNews = [];
  let allGallery = [];
  let allRegulations = [];
  let allFaqs = [];
  let allUsers = [];
  let allSettings = [];

  let selectedAddPdf = null;
  let renderedAddCover = null;
  let activeContentTab = "galeri";
  const signedCoverCache = new Map();

  const pageState = {
    reports: 1,
    complaints: 1,
    content: 1,
    audit: 1
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBytes(bytes) {
    if (!bytes || isNaN(bytes)) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatDate(isoStr) {
    if (!isoStr) return "-";
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function showNotice(container, type, msg) {
    if (!container) return;
    container.innerHTML = `<div class="upload-notice upload-notice--${type}" role="status">${esc(msg)}</div>`;
  }

  function renderLoadingHtml(label = "Memuat data dari Supabase...") {
    return `<div class="admin-loading-box"><div class="admin-spinner" aria-hidden="true"></div><span>${esc(label)}</span></div>`;
  }

  function validateStrongPassword(password) {
    if (typeof password !== "string" || password.length < 12) {
      return "Password minimal 12 karakter.";
    }
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^a-zA-Z0-9]/.test(password)) {
      return "Password harus mengandung huruf besar, huruf kecil, angka, dan simbol.";
    }
    return null;
  }

  function paginateList(items, key) {
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (pageState[key] > totalPages) pageState[key] = totalPages;
    if (pageState[key] < 1) pageState[key] = 1;
    const start = (pageState[key] - 1) * PAGE_SIZE;
    return {
      page: pageState[key],
      totalPages,
      total,
      slice: items.slice(start, start + PAGE_SIZE)
    };
  }

  function renderPaginationBar(hostId, pagData, key, onRender) {
    const host = document.getElementById(hostId);
    if (!host) return;
    if (!pagData.total) {
      host.innerHTML = "";
      return;
    }
    const startNum = (pagData.page - 1) * PAGE_SIZE + 1;
    const endNum = Math.min(pagData.total, pagData.page * PAGE_SIZE);
    host.innerHTML = `
      <span>Menampilkan ${startNum}–${endNum} dari ${pagData.total} data (Halaman ${pagData.page} / ${pagData.totalPages})</span>
      <div class="admin-pagination__btns">
        <button type="button" class="btn btn--sm btn--outline" data-pag-prev="${key}" ${pagData.page <= 1 ? "disabled" : ""}>&laquo; Sebelumnya</button>
        <button type="button" class="btn btn--sm btn--outline" data-pag-next="${key}" ${pagData.page >= pagData.totalPages ? "disabled" : ""}>Berikutnya &raquo;</button>
      </div>
    `;
    host.querySelector(`[data-pag-prev="${key}"]`)?.addEventListener("click", () => {
      if (pageState[key] > 1) {
        pageState[key] -= 1;
        onRender();
      }
    });
    host.querySelector(`[data-pag-next="${key}"]`)?.addEventListener("click", () => {
      if (pageState[key] < pagData.totalPages) {
        pageState[key] += 1;
        onRender();
      }
    });
  }

  function mapDbRow(row) {
    return {
      id: row.id,
      title: row.judul_laporan,
      year: String(row.tahun_laporan),
      periode: row.periode || "Tahunan",
      kategori: row.kategori || "Laporan Kinerja",
      summary: row.deskripsi || "",
      originalFilename: row.nama_file_asli,
      storageBucket: row.storage_bucket || "laporan-kinerja",
      storagePath: row.storage_path,
      fileUrl: row.file_url || "",
      mimeType: row.mime_type || "application/pdf",
      coverStoragePath: row.cover_storage_path || "",
      coverAspectRatio: row.cover_aspect_ratio || "3 / 4",
      coverFallback: Boolean(row.cover_fallback || !row.cover_storage_path),
      fileSize: Number(row.ukuran_file || 0),
      fileSha256: row.file_sha256 || "",
      statusPublikasi: row.status_publikasi || "draft",
      createdBy: row.uploaded_by_username || "-",
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  async function renderPdfPageOneCoverFromSource(source) {
    const lib = window.pdfjsLib;
    if (!lib) {
      throw new Error("PDF.js belum dimuat (periksa koneksi atau CDN).");
    }
    if (!lib.GlobalWorkerOptions.workerSrc) {
      lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_SRC;
    }

    const docInput = typeof source === "string"
      ? { url: source, rangeChunkSize: 65536 }
      : { url: URL.createObjectURL(source), rangeChunkSize: 65536 };

    let pdf = null;
    try {
      pdf = await lib.getDocument(docInput).promise;
      const page = await pdf.getPage(1);

      const baseViewport = page.getViewport({ scale: 1 });
      const targetWidth = 960;
      const scale = Math.min(2.6, Math.max(1.4, targetWidth / Math.max(baseViewport.width, 1)));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;

      let blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.92));
      let dataUrl = "";
      if (blob && blob.type === "image/webp") {
        dataUrl = canvas.toDataURL("image/webp", 0.92);
      } else {
        blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
        dataUrl = canvas.toDataURL("image/png");
      }

      const aspectRatio = `${canvas.width} / ${canvas.height}`;
      const pageCount = pdf.numPages || 1;
      return { blob, dataUrl, aspectRatio, pageCount };
    } finally {
      if (pdf && typeof pdf.destroy === "function") pdf.destroy();
      if (typeof source !== "string" && docInput.url) URL.revokeObjectURL(docInput.url);
    }
  }

  async function renderPdfPageOneCover(file) {
    return renderPdfPageOneCoverFromSource(file);
  }

  function setMobileSidebarOpen(open) {
    const sidebar = document.getElementById("admin-sidebar");
    const backdrop = document.getElementById("admin-sidebar-backdrop");
    const toggle = document.getElementById("admin-sidebar-toggle");
    if (sidebar) sidebar.classList.toggle("is-open", open);
    if (backdrop) backdrop.classList.toggle("is-open", open);
    if (toggle) toggle.setAttribute("aria-expanded", String(open));
  }

  function switchView(viewName) {
    if (viewName === "users" && currentAdmin?.role !== "super_admin") {
      showNotice(
        document.getElementById("admin-global-notice"),
        "error",
        "Akses ditolak. Fitur Manajemen Pengguna hanya tersedia untuk Super Admin."
      );
      viewName = "overview";
    }

    const titles = {
      overview: "Dashboard Pengelolaan Balmon Padang",
      manage: "Kelola Laporan Kinerja",
      add: "Tambah Laporan Kinerja Baru",
      complaints: "Manajemen Pengaduan & Pesan Kontak",
      content: "Manajemen Konten Website",
      users: "Manajemen Pengguna Administrator",
      audit: "Riwayat Aktivitas Administrator",
      settings: "Pengaturan Profil & Website"
    };

    document.querySelectorAll("[data-admin-view]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-admin-view") === viewName);
    });
    document.querySelectorAll(".admin-view").forEach((sec) => {
      sec.classList.toggle("is-active", sec.id === `view-${viewName}`);
    });
    const heading = document.getElementById("admin-view-title");
    if (heading) heading.textContent = titles[viewName] || "Panel Administrator";
    setMobileSidebarOpen(false);
  }

  function openModal(title, html) {
    const modal = document.getElementById("admin-modal");
    const titleEl = document.getElementById("admin-modal-title");
    const bodyEl = document.getElementById("admin-modal-body");
    if (!modal || !titleEl || !bodyEl) return;
    titleEl.textContent = title;
    bodyEl.innerHTML = html;
    modal.classList.add("is-open");
  }

  function closeModal() {
    const modal = document.getElementById("admin-modal");
    if (modal) modal.classList.remove("is-open");
  }

  function renderStatusBadge(status) {
    return status === "published"
      ? `<span class="badge badge--success">Published</span>`
      : `<span class="badge badge--gold">Draft</span>`;
  }

  function renderComplaintStatusBadge(status) {
    if (status === "Selesai") return `<span class="badge badge--success">Selesai</span>`;
    if (status === "Diproses") return `<span class="badge badge--blue">Diproses</span>`;
    return `<span class="badge badge--gold">Baru</span>`;
  }

  /* ==========================================================================
     1. RINGKASAN DASHBOARD & GRAFIK REAL-TIME
     ========================================================================== */
  function renderOverviewCharts() {
    const reportsChartHost = document.getElementById("overview-reports-chart");
    if (reportsChartHost) {
      if (!allReports.length) {
        reportsChartHost.innerHTML = `<div class="empty-state">Belum ada data laporan kinerja untuk ditampilkan pada grafik.</div>`;
      } else {
        const yearMap = new Map();
        allReports.forEach((r) => {
          const y = String(r.year || "-");
          if (!yearMap.has(y)) yearMap.set(y, { year: y, pub: 0, draft: 0 });
          const entry = yearMap.get(y);
          if (r.statusPublikasi === "published") entry.pub += 1;
          else entry.draft += 1;
        });
        const rows = [...yearMap.values()].sort((a, b) => a.year.localeCompare(b.year)).slice(-6);
        const maxCount = Math.max(1, ...rows.map((r) => r.pub + r.draft));

        reportsChartHost.innerHTML = `
          <div class="admin-bar-chart">
            ${rows
              .map((r) => {
                const total = r.pub + r.draft;
                const pubPct = Math.round((r.pub / maxCount) * 100);
                const draftPct = Math.round((r.draft / maxCount) * 100);
                return `
                  <div class="admin-bar-row">
                    <strong>Thn ${esc(r.year)}</strong>
                    <div class="admin-bar-track" title="${r.pub} Published, ${r.draft} Draft">
                      <div class="admin-bar-fill--pub" style="width:${pubPct}%;"></div>
                      <div class="admin-bar-fill--draft" style="width:${draftPct}%;"></div>
                    </div>
                    <span style="text-align:right;color:var(--text-muted);">${total} dok (${r.pub}/${r.draft})</span>
                  </div>`;
              })
              .join("")}
          </div>
          <div class="admin-chart-legend">
            <span><i class="admin-legend-dot" style="background:var(--color-blue-500);"></i> Published</span>
            <span><i class="admin-legend-dot" style="background:var(--color-gold-400);"></i> Draft</span>
          </div>
        `;
      }
    }

    const complaintsChartHost = document.getElementById("overview-complaints-chart");
    if (complaintsChartHost) {
      const baruCount = allComplaints.filter((c) => c.status_pengaduan === "Baru").length;
      const prosesCount = allComplaints.filter((c) => c.status_pengaduan === "Diproses").length;
      const selesaiCount = allComplaints.filter((c) => c.status_pengaduan === "Selesai").length;
      const totalC = allComplaints.length;

      const contentBars = [
        { label: "Galeri", count: allGallery.length, color: "var(--color-cyan-500)" },
        { label: "Regulasi", count: allRegulations.length, color: "var(--color-navy-700)" },
        { label: "FAQ", count: allFaqs.length, color: "var(--color-success)" }
      ];
      const maxContent = Math.max(1, ...contentBars.map((b) => b.count));

      complaintsChartHost.innerHTML = `
        <div class="admin-bar-chart">
          <div style="font-size:0.8rem;font-weight:700;color:var(--color-navy-900);">Status Pengaduan (${totalC} total)</div>
          <div class="admin-bar-track" style="height:14px;">
            ${
              totalC > 0
                ? `<div style="width:${Math.round((baruCount / totalC) * 100)}%;background:var(--color-gold-400);" title="Baru: ${baruCount}"></div>
                   <div style="width:${Math.round((prosesCount / totalC) * 100)}%;background:var(--color-blue-500);" title="Diproses: ${prosesCount}"></div>
                   <div style="width:${Math.round((selesaiCount / totalC) * 100)}%;background:var(--color-success);" title="Selesai: ${selesaiCount}"></div>`
                : `<div style="width:100%;background:var(--color-slate-200);"></div>`
            }
          </div>
          <div class="admin-chart-legend" style="margin-top:0.2rem;margin-bottom:0.65rem;">
            <span><i class="admin-legend-dot" style="background:var(--color-gold-400);"></i> Baru: ${baruCount}</span>
            <span><i class="admin-legend-dot" style="background:var(--color-blue-500);"></i> Diproses: ${prosesCount}</span>
            <span><i class="admin-legend-dot" style="background:var(--color-success);"></i> Selesai: ${selesaiCount}</span>
          </div>

          <div style="font-size:0.8rem;font-weight:700;color:var(--color-navy-900);margin-top:0.35rem;">Distribusi Konten Website</div>
          ${contentBars
            .map(
              (b) => `
              <div class="admin-bar-row">
                <span>${esc(b.label)}</span>
                <div class="admin-bar-track">
                  <div style="width:${Math.round((b.count / maxContent) * 100)}%;background:${b.color};height:100%;"></div>
                </div>
                <span style="text-align:right;color:var(--text-muted);">${b.count} item</span>
              </div>`
            )
            .join("")}
        </div>
      `;
    }
  }

  function renderDashboardOverview() {
    const totalReports = allReports.length;
    const publishedCount = allReports.filter((r) => r.statusPublikasi === "published").length;
    const draftCount = allReports.filter((r) => r.statusPublikasi === "draft").length;
    const totalSizeBytes = allReports.reduce((sum, r) => sum + (r.fileSize || 0), 0);

    const baruCount = allComplaints.filter((c) => c.status_pengaduan === "Baru").length;
    const totalContent = allGallery.length + allRegulations.length + allFaqs.length;
    const publishedContent =
      allGallery.filter((x) => x.status_publikasi === "published").length +
      allRegulations.filter((x) => x.status_publikasi === "published").length +
      allFaqs.filter((x) => x.status_publikasi === "published").length;

    const badgeEl = document.getElementById("nav-complaints-badge");
    if (badgeEl) {
      badgeEl.textContent = String(baruCount);
      badgeEl.hidden = baruCount <= 0;
    }

    const statsGrid = document.getElementById("admin-stats-grid");
    if (statsGrid) {
      const fourthLabel = currentAdmin?.role === "super_admin" ? "Pengguna & Aktivitas" : "Total Riwayat Aktivitas";
      const fourthValue =
        currentAdmin?.role === "super_admin"
          ? `${allUsers.filter((u) => u.is_active).length} Aktif`
          : String(allLogs.length);
      const fourthSub =
        currentAdmin?.role === "super_admin"
          ? `${allUsers.length} total akun &bull; ${allLogs.length} log audit`
          : `Catatan aktivitas sistem tersimpan`;

      statsGrid.innerHTML = `
        <div class="admin-stat-card">
          <div class="admin-stat-card__label">Total Laporan Kinerja</div>
          <div class="admin-stat-card__value">${esc(totalReports)}</div>
          <div class="admin-stat-card__sub">${esc(publishedCount)} Published &bull; ${esc(draftCount)} Draft (${formatBytes(totalSizeBytes)})</div>
        </div>
        <div class="admin-stat-card">
          <div class="admin-stat-card__label">Pengaduan &amp; Kontak</div>
          <div class="admin-stat-card__value">${esc(allComplaints.length)}</div>
          <div class="admin-stat-card__sub">${esc(baruCount)} Status Baru &bull; ${esc(allComplaints.filter((c) => c.status_pengaduan === "Selesai").length)} Selesai</div>
        </div>
        <div class="admin-stat-card">
          <div class="admin-stat-card__label">Konten Publikasi</div>
          <div class="admin-stat-card__value">${esc(totalContent)}</div>
          <div class="admin-stat-card__sub">${esc(publishedContent)} Published (Galeri, Regulasi, FAQ)</div>
        </div>
        <div class="admin-stat-card">
          <div class="admin-stat-card__label">${esc(fourthLabel)}</div>
          <div class="admin-stat-card__value">${esc(fourthValue)}</div>
          <div class="admin-stat-card__sub">${fourthSub}</div>
        </div>
      `;
    }

    renderOverviewCharts();

    const recentReportsHost = document.getElementById("overview-recent-reports");
    if (recentReportsHost) {
      const list = [...allReports]
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
        .slice(0, 5);
      recentReportsHost.innerHTML = list.length
        ? `<div class="list-stack">
            ${list
              .map(
                (r) => `
                <div class="report-uploaded-row">
                  <div class="report-uploaded-row__info">
                    <strong>${esc(r.title)}</strong>
                    <span>Tahun ${esc(r.year)} &bull; ${esc(r.originalFilename)} (${formatBytes(r.fileSize)}) &bull; ${esc(r.statusPublikasi)}</span>
                  </div>
                  <div class="report-uploaded-row__btns">
                    <button type="button" class="btn btn--sm btn--outline" data-admin-view-pdf="${esc(r.id)}">Lihat</button>
                  </div>
                </div>`
              )
              .join("")}
          </div>`
        : `<div class="empty-state">Belum ada laporan kinerja yang diunggah oleh administrator.</div>`;
    }

    const recentComplaintsHost = document.getElementById("overview-recent-complaints");
    if (recentComplaintsHost) {
      const cList = allComplaints.slice(0, 5);
      recentComplaintsHost.innerHTML = cList.length
        ? `<div class="list-stack">
            ${cList
              .map(
                (c) => `
                <div class="report-uploaded-row">
                  <div class="report-uploaded-row__info">
                    <strong>${esc(c.nama)} ${renderComplaintStatusBadge(c.status_pengaduan)}</strong>
                    <span>${esc(c.topik)} &bull; ${formatDate(c.tanggal_pengaduan || c.created_at)}</span>
                  </div>
                  <div class="report-uploaded-row__btns">
                    <button type="button" class="btn btn--sm btn--outline" data-manage-complaint="${esc(c.id)}">Kelola</button>
                  </div>
                </div>`
              )
              .join("")}
          </div>`
        : `<div class="empty-state">Belum ada pengaduan atau pesan kontak yang masuk.</div>`;
    }

    const recentLogsHost = document.getElementById("overview-recent-logs");
    if (recentLogsHost) {
      const logs = allLogs.slice(0, 8);
      recentLogsHost.innerHTML = logs.length
        ? logs
            .map(
              (l) => `
              <div class="audit-log-item">
                <div class="audit-log-item__top">
                  <span class="badge badge--blue">${esc(l.action)}</span>
                  <span style="font-size:0.75rem;color:var(--text-muted);">${formatDate(l.created_at)}</span>
                </div>
                <div><strong>${esc(l.admin_username)}</strong> — ${esc(l.target_title || l.target_type)}</div>
                <div style="font-size:0.8rem;color:var(--text-muted);">${esc(l.details)}</div>
              </div>`
            )
            .join("")
        : `<div class="empty-state">Belum ada aktivitas tercatat.</div>`;
    }
  }

  /* ==========================================================================
     2. MANAJEMEN LAPORAN KINERJA
     ========================================================================== */
  function populateManageYearFilter() {
    const sel = document.getElementById("manage-year-filter");
    if (sel) {
      const current = sel.value;
      const years = [...new Set(allReports.map((r) => String(r.year)))].sort((a, b) => b.localeCompare(a));
      sel.innerHTML =
        '<option value="">Semua Tahun</option>' +
        years.map((y) => `<option value="${esc(y)}">${esc(y)}</option>`).join("");
      if (years.includes(current)) sel.value = current;
    }

    const catSel = document.getElementById("manage-category-filter");
    if (catSel) {
      const curCat = catSel.value;
      const cats = [...new Set(allReports.map((r) => r.kategori).filter(Boolean))].sort();
      catSel.innerHTML =
        '<option value="">Semua Kategori</option>' +
        cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
      if (cats.includes(curCat)) catSel.value = curCat;
    }
  }

  async function hydrateTableCovers(host) {
    const imgs = host.querySelectorAll("img[data-cover-path]");
    for (const img of imgs) {
      const coverPath = img.getAttribute("data-cover-path");
      if (!coverPath) continue;
      try {
        let url = signedCoverCache.get(coverPath);
        if (!url) {
          url = await window.BalmonSupabase.getAdminSignedUrl(coverPath);
          if (url) signedCoverCache.set(coverPath, url);
        }
        if (url) img.src = url;
      } catch (_) {}
    }
  }

  function renderManageTable() {
    const host = document.getElementById("manage-reports-table-host");
    if (!host) return;

    const q = (document.getElementById("manage-search-input")?.value || "").trim().toLowerCase();
    const yr = document.getElementById("manage-year-filter")?.value || "";
    const cat = document.getElementById("manage-category-filter")?.value || "";
    const st = document.getElementById("manage-status-filter")?.value || "";
    const sortBy = document.getElementById("manage-sort-select")?.value || "year_desc";

    const filtered = allReports.filter((r) => {
      const matchQ =
        !q ||
        r.title.toLowerCase().includes(q) ||
        (r.summary || "").toLowerCase().includes(q) ||
        (r.originalFilename || "").toLowerCase().includes(q);
      const matchYr = !yr || String(r.year) === yr;
      const matchCat = !cat || r.kategori === cat;
      const matchSt = !st || r.statusPublikasi === st;
      return matchQ && matchYr && matchCat && matchSt;
    });

    filtered.sort((a, b) => {
      if (sortBy === "year_asc") return Number(a.year) - Number(b.year);
      if (sortBy === "updated_desc") return String(b.updatedAt).localeCompare(String(a.updatedAt));
      if (sortBy === "title_asc") return a.title.localeCompare(b.title);
      const yd = Number(b.year) - Number(a.year);
      return yd !== 0 ? yd : String(b.createdAt).localeCompare(String(a.createdAt));
    });

    const pag = paginateList(filtered, "reports");
    renderPaginationBar("manage-reports-pagination", pag, "reports", renderManageTable);

    if (!pag.total) {
      host.innerHTML = `<div class="empty-state">Tidak ada dokumen laporan kinerja yang sesuai.</div>`;
      return;
    }

    host.innerHTML = `
      <table class="admin-table">
        <thead>
          <tr>
            <th>Cover</th>
            <th>Judul &amp; Deskripsi</th>
            <th>Tahun</th>
            <th>Status</th>
            <th>File PDF</th>
            <th>Pengelola</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${pag.slice
            .map(
              (r) => `
              <tr>
                <td>
                  ${
                    r.coverStoragePath && !r.coverFallback
                      ? `<img class="admin-table-cover" data-cover-path="${esc(r.coverStoragePath)}" alt="Cover ${esc(r.title)}" />`
                      : `<span class="badge badge--navy">PDF</span>`
                  }
                </td>
                <td>
                  <strong>${esc(r.title)}</strong>
                  <div style="display:flex;flex-wrap:wrap;gap:0.3rem;margin-top:0.25rem;">
                    <span class="badge badge--blue">${esc(r.kategori)}</span>
                    <span class="badge badge--navy">${esc(r.periode)}</span>
                  </div>
                  ${r.summary ? `<div style="font-size:0.8rem;color:var(--text-muted);margin-top:0.2rem;">${esc(r.summary)}</div>` : ""}
                </td>
                <td><span class="badge badge--gold">${esc(r.year)}</span></td>
                <td>${renderStatusBadge(r.statusPublikasi)}</td>
                <td>
                  <div style="font-size:0.82rem;font-weight:600;">${esc(r.originalFilename)}</div>
                  <div style="font-size:0.75rem;color:var(--text-muted);">${formatBytes(r.fileSize)}</div>
                </td>
                <td>
                  <div style="font-size:0.82rem;">${esc(r.createdBy || "-")}</div>
                  <div style="font-size:0.75rem;color:var(--text-muted);">${formatDate(r.updatedAt)}</div>
                </td>
                <td>
                  <div class="admin-table-actions">
                    <button type="button" class="btn btn--sm btn--outline" data-detail-report="${esc(r.id)}">Detail</button>
                    <button type="button" class="btn btn--sm btn--outline" data-admin-view-pdf="${esc(r.id)}">Lihat</button>
                    <button type="button" class="btn btn--sm btn--outline" data-admin-dl-pdf="${esc(r.id)}">Unduh</button>
                    ${r.coverFallback && (r.mimeType === "application/pdf" || String(r.originalFilename || "").toLowerCase().endsWith(".pdf")) ? `<button type="button" class="btn btn--sm btn--outline" data-regen-cover="${esc(r.id)}">Buat Cover</button>` : ""}
                    <button type="button" class="btn btn--sm btn--outline" data-toggle-report-status="${esc(r.id)}">${r.statusPublikasi === "published" ? "Jadikan Draft" : "Publikasikan"}</button>
                    <button type="button" class="btn btn--sm btn--primary" data-edit-report="${esc(r.id)}">Edit</button>
                    <button type="button" class="btn btn--sm btn--danger-outline" data-delete-report="${esc(r.id)}">Hapus</button>
                  </div>
                </td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>`;

    hydrateTableCovers(host);
  }

  /* ==========================================================================
     3. MANAJEMEN PENGADUAN & KONTAK
     ========================================================================== */
  function populateComplaintsTopicFilter() {
    const sel = document.getElementById("complaints-topic-filter");
    if (!sel) return;
    const current = sel.value;
    const topics = [...new Set(allComplaints.map((c) => c.topik).filter(Boolean))].sort();
    sel.innerHTML =
      '<option value="">Semua Topik</option>' +
      topics.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
    if (topics.includes(current)) sel.value = current;
  }

  function renderComplaintsTable() {
    const host = document.getElementById("complaints-table-host");
    if (!host) return;

    const q = (document.getElementById("complaints-search-input")?.value || "").trim().toLowerCase();
    const st = document.getElementById("complaints-status-filter")?.value || "";
    const tp = document.getElementById("complaints-topic-filter")?.value || "";
    const sortBy = document.getElementById("complaints-sort-select")?.value || "newest";

    const filtered = allComplaints.filter((c) => {
      const blob = `${c.nama} ${c.instansi || ""} ${c.email} ${c.topik} ${c.pesan || ""} ${c.catatan_admin || ""}`.toLowerCase();
      const matchQ = !q || blob.includes(q);
      const matchSt = !st || c.status_pengaduan === st;
      const matchTp = !tp || c.topik === tp;
      return matchQ && matchSt && matchTp;
    });

    filtered.sort((a, b) => {
      if (sortBy === "oldest") return Number(a.id) - Number(b.id);
      if (sortBy === "status") return String(a.status_pengaduan).localeCompare(String(b.status_pengaduan));
      return Number(b.id) - Number(a.id);
    });

    const pag = paginateList(filtered, "complaints");
    renderPaginationBar("complaints-pagination", pag, "complaints", renderComplaintsTable);

    if (!pag.total) {
      host.innerHTML = `<div class="empty-state">Tidak ada data pengaduan atau pesan kontak yang sesuai.</div>`;
      return;
    }

    host.innerHTML = `
      <table class="admin-table">
        <thead>
          <tr>
            <th>ID &amp; Tanggal</th>
            <th>Pengirim</th>
            <th>Topik &amp; Pesan</th>
            <th>Status</th>
            <th>Ditangani</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${pag.slice
            .map(
              (c) => `
              <tr>
                <td style="white-space:nowrap;">
                  <strong>#${esc(c.id)}</strong>
                  <div style="font-size:0.75rem;color:var(--text-muted);">${formatDate(c.tanggal_pengaduan || c.created_at)}</div>
                </td>
                <td>
                  <strong>${esc(c.nama)}</strong>
                  <div style="font-size:0.78rem;color:var(--text-muted);">${esc(c.email)}</div>
                  ${c.telepon ? `<div style="font-size:0.75rem;color:var(--text-muted);">Telp/WA: ${esc(c.telepon)}</div>` : ""}
                  ${c.instansi ? `<div style="font-size:0.75rem;color:var(--text-muted);">${esc(c.instansi)}</div>` : ""}
                </td>
                <td>
                  <span class="badge badge--blue" style="margin-bottom:0.25rem;">${esc(c.topik)}</span>
                  <div style="font-size:0.8rem;color:var(--text-body);max-width:300px;">${esc((c.pesan || "(Tanpa pesan)").slice(0, 110))}${(c.pesan || "").length > 110 ? "..." : ""}</div>
                </td>
                <td>${renderComplaintStatusBadge(c.status_pengaduan)}</td>
                <td style="font-size:0.78rem;color:var(--text-muted);">
                  ${esc(c.handled_by_username || "-")}
                </td>
                <td>
                  <div class="admin-table-actions">
                    <button type="button" class="btn btn--sm btn--primary" data-manage-complaint="${esc(c.id)}">Kelola</button>
                    <button type="button" class="btn btn--sm btn--danger-outline" data-delete-complaint="${esc(c.id)}">Hapus</button>
                  </div>
                </td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
  }

  function openComplaintDetailModal(complaint) {
    openModal(
      `Tindak Lanjut Pengaduan #${complaint.id}`,
      `
        <div id="complaint-modal-status"></div>
        <div class="info-box" style="margin-bottom:1rem;background:var(--color-slate-50);font-size:0.88rem;">
          <div><strong>Pengirim:</strong> ${esc(complaint.nama)} (${esc(complaint.email)})</div>
          ${complaint.telepon ? `<div><strong>Telepon / WhatsApp:</strong> ${esc(complaint.telepon)}</div>` : ""}
          <div><strong>Instansi:</strong> ${esc(complaint.instansi || "-")}</div>
          <div><strong>Topik:</strong> ${esc(complaint.topik)}</div>
          <div><strong>Waktu Kirim:</strong> ${formatDate(complaint.tanggal_pengaduan || complaint.created_at)}</div>
          <div style="margin-top:0.5rem;padding-top:0.5rem;border-top:1px solid var(--border-color);">
            <strong>Pesan:</strong><br/>${esc(complaint.pesan || "(Tidak ada uraian pesan)")}
          </div>
        </div>
        <form id="complaint-update-form" class="form-grid" novalidate>
          <div>
            <label class="form-label" for="complaint-status-select">Status Penanganan *</label>
            <select class="form-control" id="complaint-status-select">
              <option value="Baru" ${complaint.status_pengaduan === "Baru" ? "selected" : ""}>Baru</option>
              <option value="Diproses" ${complaint.status_pengaduan === "Diproses" ? "selected" : ""}>Diproses</option>
              <option value="Selesai" ${complaint.status_pengaduan === "Selesai" ? "selected" : ""}>Selesai</option>
            </select>
          </div>
          <div>
            <label class="form-label" for="complaint-notes-input">Catatan Tindak Lanjut Admin</label>
            <textarea class="form-control" id="complaint-notes-input" maxlength="1500" placeholder="Catat hasil verifikasi atau tindak lanjut...">${esc(complaint.catatan_admin || "")}</textarea>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:0.6rem;">
            <button type="button" class="btn btn--outline" id="comp-cancel-btn">Tutup</button>
            <button type="submit" class="btn btn--primary" id="comp-save-btn">Simpan Status</button>
          </div>
        </form>
      `
    );

    document.getElementById("comp-cancel-btn")?.addEventListener("click", closeModal);
    document.getElementById("complaint-update-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById("comp-save-btn");
      const nextStatus = document.getElementById("complaint-status-select")?.value || "Baru";
      const notes = (document.getElementById("complaint-notes-input")?.value || "").trim();

      if (saveBtn) saveBtn.disabled = true;
      try {
        const client = window.BalmonSupabase.getClient();
        const { error } = await client
          .from("pengaduan")
          .update({ status_pengaduan: nextStatus, catatan_admin: notes })
          .eq("id", complaint.id);
        if (error) throw new Error(error.message);
        closeModal();
        await refreshAllData();
        showNotice(document.getElementById("admin-global-notice"), "success", `Pengaduan #${complaint.id} berhasil diperbarui (${nextStatus}).`);
      } catch (err) {
        showNotice(document.getElementById("complaint-modal-status"), "error", err.message || "Gagal memperbarui pengaduan.");
      } finally {
        if (saveBtn) saveBtn.disabled = false;
      }
    });
  }

  function openDeleteComplaintModal(complaint) {
    openModal(
      "Hapus Data Pengaduan",
      `
        <div id="del-comp-status"></div>
        <p>Apakah Anda yakin ingin menghapus pengaduan <strong>#${esc(complaint.id)}</strong> dari <strong>${esc(complaint.nama)}</strong>?</p>
        <div style="display:flex;justify-content:flex-end;gap:0.6rem;margin-top:1rem;">
          <button type="button" class="btn btn--outline" id="del-comp-cancel">Batal</button>
          <button type="button" class="btn btn--primary" id="del-comp-confirm" style="background:var(--color-danger);">Hapus Permanen</button>
        </div>
      `
    );
    document.getElementById("del-comp-cancel")?.addEventListener("click", closeModal);
    document.getElementById("del-comp-confirm")?.addEventListener("click", async () => {
      const btn = document.getElementById("del-comp-confirm");
      if (btn) btn.disabled = true;
      try {
        const client = window.BalmonSupabase.getClient();
        const { error } = await client.from("pengaduan").delete().eq("id", complaint.id);
        if (error) throw new Error(error.message);
        closeModal();
        await refreshAllData();
        showNotice(document.getElementById("admin-global-notice"), "success", `Pengaduan #${complaint.id} berhasil dihapus.`);
      } catch (err) {
        showNotice(document.getElementById("del-comp-status"), "error", err.message || "Gagal menghapus pengaduan.");
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* ==========================================================================
     4. MANAJEMEN KONTEN WEBSITE (BERITA, GALERI, REGULASI, FAQ)
     ========================================================================== */
  function getContentDataset(tab = activeContentTab) {
    if (tab === "berita") return allNews;
    if (tab === "galeri") return allGallery;
    if (tab === "regulasi") return allRegulations;
    return allFaqs;
  }

  function getContentTableName(tab = activeContentTab) {
    if (tab === "berita") return "konten_berita";
    if (tab === "galeri") return "galeri_kegiatan";
    if (tab === "regulasi") return "regulasi_dokumen";
    return "faq_layanan";
  }

  function renderContentTable() {
    const host = document.getElementById("content-table-host");
    if (!host) return;

    document.querySelectorAll("[data-content-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-content-tab") === activeContentTab);
    });

    const q = (document.getElementById("content-search-input")?.value || "").trim().toLowerCase();
    const st = document.getElementById("content-status-filter")?.value || "";
    const sortBy = document.getElementById("content-sort-select")?.value || "default";

    const source = [...getContentDataset()];
    const filtered = source.filter((item) => {
      const text = `${item.judul || item.pertanyaan || ""} ${item.kategori || ""} ${item.ringkasan || item.deskripsi || item.jawaban || ""}`.toLowerCase();
      const matchQ = !q || text.includes(q);
      const matchSt = !st || item.status_publikasi === st;
      return matchQ && matchSt;
    });

    if (sortBy === "newest") {
      filtered.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
    } else if (sortBy === "title_asc") {
      filtered.sort((a, b) => String(a.judul || a.pertanyaan || "").localeCompare(String(b.judul || b.pertanyaan || "")));
    }

    const pag = paginateList(filtered, "content");
    renderPaginationBar("content-pagination", pag, "content", renderContentTable);

    if (!pag.total) {
      host.innerHTML = `<div class="empty-state">Belum ada data konten pada modul ini atau tidak sesuai filter pencarian.</div>`;
      return;
    }

    if (activeContentTab === "berita") {
      host.innerHTML = `
        <table class="admin-table">
          <thead>
            <tr><th>Gambar</th><th>Judul &amp; Ringkasan</th><th>Kategori</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr>
          </thead>
          <tbody>
            ${pag.slice
              .map((n) => {
                const imgUrl = window.BalmonSupabase.getPublicMediaUrl(n.gambar_storage_path || n.gambar_url || "assets/images/berita/berita-1.svg");
                return `
                  <tr>
                    <td><img class="admin-table-thumb" src="${esc(imgUrl)}" alt="${esc(n.judul)}" /></td>
                    <td>
                      <strong>${esc(n.judul)}</strong>
                      <div style="font-size:0.78rem;color:var(--text-muted);">${esc((n.ringkasan || "").slice(0, 100))}</div>
                    </td>
                    <td><span class="badge badge--blue">${esc(n.kategori)}</span></td>
                    <td style="white-space:nowrap;font-size:0.8rem;">${esc(n.tanggal_publikasi || "-")}</td>
                    <td>${renderStatusBadge(n.status_publikasi)}</td>
                    <td>
                      <div class="admin-table-actions">
                        <button type="button" class="btn btn--sm btn--primary" data-edit-content="${esc(n.id)}">Edit</button>
                        <button type="button" class="btn btn--sm btn--danger-outline" data-delete-content="${esc(n.id)}">Hapus</button>
                      </div>
                    </td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>`;
    } else if (activeContentTab === "galeri") {
      host.innerHTML = `
        <table class="admin-table">
          <thead>
            <tr><th>Foto</th><th>Judul &amp; Deskripsi</th><th>Kategori</th><th>Tahun</th><th>Status</th><th>Aksi</th></tr>
          </thead>
          <tbody>
            ${pag.slice
              .map((g) => {
                const imgUrl = window.BalmonSupabase.getPublicMediaUrl(g.gambar_storage_path || g.gambar_url || "");
                return `
                  <tr>
                    <td>${imgUrl ? `<img class="admin-table-thumb" src="${esc(imgUrl)}" alt="${esc(g.judul)}" />` : `<span class="badge badge--neutral">No Image</span>`}</td>
                    <td>
                      <strong>${esc(g.judul)}</strong>
                      <div style="font-size:0.78rem;color:var(--text-muted);">${esc((g.deskripsi || "").slice(0, 100))}</div>
                    </td>
                    <td><span class="badge badge--blue">${esc(g.kategori)}</span></td>
                    <td><span class="badge badge--gold">${esc(g.tahun)}</span></td>
                    <td>${renderStatusBadge(g.status_publikasi)}</td>
                    <td>
                      <div class="admin-table-actions">
                        <button type="button" class="btn btn--sm btn--primary" data-edit-content="${esc(g.id)}">Edit</button>
                        <button type="button" class="btn btn--sm btn--danger-outline" data-delete-content="${esc(g.id)}">Hapus</button>
                      </div>
                    </td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>`;
    } else if (activeContentTab === "regulasi") {
      host.innerHTML = `
        <table class="admin-table">
          <thead>
            <tr><th>Judul Regulasi</th><th>Kategori</th><th>Tahun</th><th>Status</th><th>Aksi</th></tr>
          </thead>
          <tbody>
            ${pag.slice
              .map(
                (r) => `
                <tr>
                  <td>
                    <strong>${esc(r.judul)}</strong>
                    <div style="font-size:0.78rem;color:var(--text-muted);">${esc((r.ringkasan || "").slice(0, 110))}</div>
                  </td>
                  <td><span class="badge badge--blue">${esc(r.kategori)}</span></td>
                  <td><span class="badge badge--gold">${esc(r.tahun)}</span></td>
                  <td>${renderStatusBadge(r.status_publikasi)}</td>
                  <td>
                    <div class="admin-table-actions">
                      <button type="button" class="btn btn--sm btn--primary" data-edit-content="${esc(r.id)}">Edit</button>
                      <button type="button" class="btn btn--sm btn--danger-outline" data-delete-content="${esc(r.id)}">Hapus</button>
                    </div>
                  </td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>`;
    } else {
      host.innerHTML = `
        <table class="admin-table">
          <thead>
            <tr><th>Urutan</th><th>Pertanyaan &amp; Jawaban</th><th>Kategori</th><th>Status</th><th>Aksi</th></tr>
          </thead>
          <tbody>
            ${pag.slice
              .map(
                (f) => `
                <tr>
                  <td><strong>#${esc(f.urutan)}</strong></td>
                  <td>
                    <strong>${esc(f.pertanyaan)}</strong>
                    <div style="font-size:0.78rem;color:var(--text-muted);">${esc((f.jawaban || "").slice(0, 110))}...</div>
                  </td>
                  <td><span class="badge badge--blue">${esc(f.kategori)}</span></td>
                  <td>${renderStatusBadge(f.status_publikasi)}</td>
                  <td>
                    <div class="admin-table-actions">
                      <button type="button" class="btn btn--sm btn--primary" data-edit-content="${esc(f.id)}">Edit</button>
                      <button type="button" class="btn btn--sm btn--danger-outline" data-delete-content="${esc(f.id)}">Hapus</button>
                    </div>
                  </td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>`;
    }
  }

  function openContentFormModal(existing = null) {
    const isEdit = Boolean(existing);
    const tab = activeContentTab;
    const statusVal = existing?.status_publikasi || "published";

    let fieldsHtml = "";
    if (tab === "berita") {
      fieldsHtml = `
        <div>
          <label class="form-label" for="cnt-judul">Judul Berita / Pengumuman *</label>
          <input type="text" class="form-control" id="cnt-judul" value="${esc(existing?.judul || "")}" required />
        </div>
        <div class="form-grid form-grid--2">
          <div>
            <label class="form-label" for="cnt-kategori">Kategori *</label>
            <input type="text" class="form-control" id="cnt-kategori" value="${esc(existing?.kategori || "Informasi Resmi")}" required />
          </div>
          <div>
            <label class="form-label" for="cnt-tanggal">Tanggal Publikasi *</label>
            <input type="date" class="form-control" id="cnt-tanggal" value="${esc(existing?.tanggal_publikasi || new Date().toISOString().slice(0, 10))}" required />
          </div>
        </div>
        <div class="form-grid form-grid--2">
          <div>
            <label class="form-label" for="cnt-penulis">Penulis</label>
            <input type="text" class="form-control" id="cnt-penulis" value="${esc(existing?.penulis || "Humas Balmon Padang")}" />
          </div>
          <div>
            <label class="form-label" for="cnt-status">Status Publikasi</label>
            <select class="form-control" id="cnt-status">
              <option value="published" ${statusVal === "published" ? "selected" : ""}>Published</option>
              <option value="draft" ${statusVal === "draft" ? "selected" : ""}>Draft</option>
            </select>
          </div>
        </div>
        <div>
          <label class="form-label" for="cnt-image-file">Unggah Gambar Baru (JPG/PNG/WebP, maks 5 MB)</label>
          <input type="file" class="form-control" id="cnt-image-file" accept="image/jpeg,image/png,image/webp" style="padding:0.45rem;" />
        </div>
        <div>
          <label class="form-label" for="cnt-image-url">Atau Path / URL Gambar</label>
          <input type="text" class="form-control" id="cnt-image-url" value="${esc(existing?.gambar_url || "")}" placeholder="Opsional jika tidak mengunggah file" />
        </div>
        <div>
          <label class="form-label" for="cnt-ringkasan">Ringkasan Singkat</label>
          <textarea class="form-control" id="cnt-ringkasan" rows="2">${esc(existing?.ringkasan || "")}</textarea>
        </div>
        <div>
          <label class="form-label" for="cnt-isi">Isi Artikel (pisahkan paragraf dengan baris kosong)</label>
          <textarea class="form-control" id="cnt-isi" rows="5">${esc(existing?.isi_konten || "")}</textarea>
        </div>
      `;
    } else if (tab === "galeri") {
      fieldsHtml = `
        <div>
          <label class="form-label" for="cnt-judul">Judul Kegiatan *</label>
          <input type="text" class="form-control" id="cnt-judul" value="${esc(existing?.judul || "")}" required />
        </div>
        <div class="form-grid form-grid--2">
          <div>
            <label class="form-label" for="cnt-kategori">Kategori *</label>
            <input type="text" class="form-control" id="cnt-kategori" value="${esc(existing?.kategori || "Monitoring")}" required />
          </div>
          <div>
            <label class="form-label" for="cnt-tahun">Tahun *</label>
            <input type="number" class="form-control" id="cnt-tahun" min="1990" max="2100" value="${esc(existing?.tahun || new Date().getFullYear())}" required />
          </div>
        </div>
        <div class="form-grid form-grid--2">
          <div>
            <label class="form-label" for="cnt-urutan">Urutan Tampil</label>
            <input type="number" class="form-control" id="cnt-urutan" value="${esc(existing?.urutan ?? 0)}" />
          </div>
          <div>
            <label class="form-label" for="cnt-status">Status Publikasi</label>
            <select class="form-control" id="cnt-status">
              <option value="published" ${statusVal === "published" ? "selected" : ""}>Published</option>
              <option value="draft" ${statusVal === "draft" ? "selected" : ""}>Draft</option>
            </select>
          </div>
        </div>
        <div>
          <label class="form-label" for="cnt-image-file">Unggah Foto Galeri (JPG/PNG/WebP, maks 5 MB)</label>
          <input type="file" class="form-control" id="cnt-image-file" accept="image/jpeg,image/png,image/webp" style="padding:0.45rem;" />
        </div>
        <div>
          <label class="form-label" for="cnt-image-url">Atau Path / URL Gambar</label>
          <input type="text" class="form-control" id="cnt-image-url" value="${esc(existing?.gambar_url || "")}" placeholder="Contoh: assets/images/galeri/galeri-1.svg" />
        </div>
        <div>
          <label class="form-label" for="cnt-deskripsi">Keterangan / Caption</label>
          <textarea class="form-control" id="cnt-deskripsi">${esc(existing?.deskripsi || "")}</textarea>
        </div>
      `;
    } else if (tab === "regulasi") {
      fieldsHtml = `
        <div>
          <label class="form-label" for="cnt-judul">Judul Regulasi *</label>
          <input type="text" class="form-control" id="cnt-judul" value="${esc(existing?.judul || "")}" required />
        </div>
        <div class="form-grid form-grid--2">
          <div>
            <label class="form-label" for="cnt-kategori">Kategori *</label>
            <input type="text" class="form-control" id="cnt-kategori" value="${esc(existing?.kategori || "Peraturan Menteri")}" required />
          </div>
          <div>
            <label class="form-label" for="cnt-tahun">Tahun *</label>
            <input type="number" class="form-control" id="cnt-tahun" min="1945" max="2100" value="${esc(existing?.tahun || new Date().getFullYear())}" required />
          </div>
        </div>
        <div class="form-grid form-grid--2">
          <div>
            <label class="form-label" for="cnt-urutan">Urutan Tampil</label>
            <input type="number" class="form-control" id="cnt-urutan" value="${esc(existing?.urutan ?? 0)}" />
          </div>
          <div>
            <label class="form-label" for="cnt-status">Status Publikasi</label>
            <select class="form-control" id="cnt-status">
              <option value="published" ${statusVal === "published" ? "selected" : ""}>Published</option>
              <option value="draft" ${statusVal === "draft" ? "selected" : ""}>Draft</option>
            </select>
          </div>
        </div>
        <div>
          <label class="form-label" for="cnt-pdf-file">Unggah File PDF Regulasi (opsional, maks 50 MB)</label>
          <input type="file" class="form-control" id="cnt-pdf-file" accept="application/pdf" style="padding:0.45rem;" />
        </div>
        <div>
          <label class="form-label" for="cnt-url">Tautan Dokumen / JDIH *</label>
          <input type="url" class="form-control" id="cnt-url" value="${esc(existing?.tautan_dokumen || "https://jdih.komdigi.go.id/")}" required />
        </div>
        <div>
          <label class="form-label" for="cnt-ringkasan">Ringkasan Regulasi</label>
          <textarea class="form-control" id="cnt-ringkasan">${esc(existing?.ringkasan || "")}</textarea>
        </div>
      `;
    } else {
      const sourcesText = Array.isArray(existing?.sumber)
        ? existing.sumber.map((s) => `${s.label} | ${s.url}`).join("\n")
        : "";
      fieldsHtml = `
        <div>
          <label class="form-label" for="cnt-pertanyaan">Pertanyaan FAQ *</label>
          <input type="text" class="form-control" id="cnt-pertanyaan" value="${esc(existing?.pertanyaan || "")}" required />
        </div>
        <div class="form-grid form-grid--2">
          <div>
            <label class="form-label" for="cnt-kategori">Kategori FAQ *</label>
            <input type="text" class="form-control" id="cnt-kategori" value="${esc(existing?.kategori || "Informasi Umum Balmon")}" required />
          </div>
          <div>
            <label class="form-label" for="cnt-urutan">Urutan</label>
            <input type="number" class="form-control" id="cnt-urutan" value="${esc(existing?.urutan ?? 0)}" />
          </div>
        </div>
        <div>
          <label class="form-label" for="cnt-status">Status Publikasi</label>
          <select class="form-control" id="cnt-status">
            <option value="published" ${statusVal === "published" ? "selected" : ""}>Published</option>
            <option value="draft" ${statusVal === "draft" ? "selected" : ""}>Draft</option>
          </select>
        </div>
        <div>
          <label class="form-label" for="cnt-jawaban">Jawaban Lengkap *</label>
          <textarea class="form-control" id="cnt-jawaban" rows="4" required>${esc(existing?.jawaban || "")}</textarea>
        </div>
        <div>
          <label class="form-label" for="cnt-sumber">Referensi (1 per baris: Label | URL)</label>
          <textarea class="form-control" id="cnt-sumber" rows="2" placeholder="Portal Resmi DJID | https://infradigital.komdigi.go.id/">${esc(sourcesText)}</textarea>
        </div>
      `;
    }

    openModal(
      isEdit ? "Edit Konten Website" : "Tambah Konten Website",
      `
        <div id="content-modal-status"></div>
        <form id="content-modal-form" class="form-grid" novalidate>
          ${fieldsHtml}
          <div style="display:flex;justify-content:flex-end;gap:0.6rem;margin-top:0.5rem;">
            <button type="button" class="btn btn--outline" id="cnt-cancel-btn">Batal</button>
            <button type="submit" class="btn btn--primary" id="cnt-save-btn">${isEdit ? "Simpan Perubahan" : "Simpan Konten"}</button>
          </div>
        </form>
      `
    );

    document.getElementById("cnt-cancel-btn")?.addEventListener("click", closeModal);
    document.getElementById("content-modal-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusBox = document.getElementById("content-modal-status");
      const saveBtn = document.getElementById("cnt-save-btn");
      const client = window.BalmonSupabase.getClient();
      const cfg = window.BalmonSupabase.getConfig();
      const table = getContentTableName(tab);

      if (saveBtn) saveBtn.disabled = true;
      let uploadedMediaPath = "";

      try {
        let payload = {};
        const statusPublikasi = document.getElementById("cnt-status")?.value === "draft" ? "draft" : "published";

        if (tab === "berita" || tab === "galeri") {
          const judul = (document.getElementById("cnt-judul")?.value || "").trim();
          const kategori = (document.getElementById("cnt-kategori")?.value || "").trim();
          if (judul.length < 3) throw new Error("Judul wajib diisi minimal 3 karakter.");
          if (kategori.length < 2) throw new Error("Kategori wajib diisi.");

          let imgStoragePath = existing?.gambar_storage_path || "";
          let imgUrl = (document.getElementById("cnt-image-url")?.value || "").trim();
          const fileInput = document.getElementById("cnt-image-file");
          const imgFile = fileInput?.files?.[0];

          if (imgFile) {
            const check = await window.BalmonSupabase.validateMediaImage(imgFile, 5);
            if (!check.valid) throw new Error(check.error);
            uploadedMediaPath = `${tab}/${crypto.randomUUID()}.${check.ext}`;
            const { error: upErr } = await client.storage
              .from(cfg.mediaBucket)
              .upload(uploadedMediaPath, imgFile, { contentType: check.mime, upsert: false });
            if (upErr) throw new Error(`Gagal mengunggah gambar: ${upErr.message}`);
            imgStoragePath = uploadedMediaPath;
            imgUrl = window.BalmonSupabase.getPublicMediaUrl(uploadedMediaPath);
          }

          if (tab === "berita") {
            payload = {
              judul,
              kategori,
              tanggal_publikasi: document.getElementById("cnt-tanggal")?.value || new Date().toISOString().slice(0, 10),
              penulis: (document.getElementById("cnt-penulis")?.value || "Humas Balmon Padang").trim(),
              ringkasan: (document.getElementById("cnt-ringkasan")?.value || "").trim(),
              isi_konten: (document.getElementById("cnt-isi")?.value || "").trim(),
              gambar_url: imgUrl,
              gambar_storage_path: imgStoragePath,
              status_publikasi: statusPublikasi
            };
          } else {
            const tahun = Number(document.getElementById("cnt-tahun")?.value || new Date().getFullYear());
            if (!Number.isInteger(tahun) || tahun < 1990 || tahun > 2100) {
              throw new Error("Tahun galeri tidak valid.");
            }
            payload = {
              judul,
              kategori,
              tahun,
              urutan: Number(document.getElementById("cnt-urutan")?.value || 0),
              deskripsi: (document.getElementById("cnt-deskripsi")?.value || "").trim(),
              gambar_url: imgUrl,
              gambar_storage_path: imgStoragePath,
              status_publikasi: statusPublikasi
            };
          }
        } else if (tab === "regulasi") {
          const judul = (document.getElementById("cnt-judul")?.value || "").trim();
          const kategori = (document.getElementById("cnt-kategori")?.value || "").trim();
          const tahun = Number(document.getElementById("cnt-tahun")?.value || new Date().getFullYear());
          let tautan = (document.getElementById("cnt-url")?.value || "").trim();
          const pdfFile = document.getElementById("cnt-pdf-file")?.files?.[0];
          if (judul.length < 3 || !Number.isInteger(tahun)) throw new Error("Judul dan tahun regulasi wajib valid.");
          if (pdfFile) {
            const pdfErr = await window.BalmonSupabase.validatePdfFile(pdfFile, 50);
            if (pdfErr) throw new Error(pdfErr);
            uploadedMediaPath = `regulasi/${crypto.randomUUID()}.pdf`;
            await window.BalmonSupabase.uploadToStorageWithProgress(cfg.mediaBucket, uploadedMediaPath, pdfFile, {
              contentType: "application/pdf"
            });
            tautan = window.BalmonSupabase.getPublicMediaUrl(uploadedMediaPath);
          }
          if (tautan && !/^https?:\/\//i.test(tautan)) throw new Error("Tautan dokumen harus diawali http:// atau https://.");
          payload = {
            judul,
            kategori,
            tahun,
            urutan: Number(document.getElementById("cnt-urutan")?.value || 0),
            tautan_dokumen: tautan,
            ringkasan: (document.getElementById("cnt-ringkasan")?.value || "").trim(),
            status_publikasi: statusPublikasi
          };
        } else {
          const pertanyaan = (document.getElementById("cnt-pertanyaan")?.value || "").trim();
          const jawaban = (document.getElementById("cnt-jawaban")?.value || "").trim();
          const kategori = (document.getElementById("cnt-kategori")?.value || "").trim();
          if (pertanyaan.length < 5 || jawaban.length < 5) {
            throw new Error("Pertanyaan dan jawaban FAQ wajib diisi minimal 5 karakter.");
          }
          const rawSources = (document.getElementById("cnt-sumber")?.value || "").trim();
          const sumber = rawSources
            ? rawSources
                .split(/\r?\n/)
                .map((line) => {
                  const [label, url] = line.split("|").map((s) => (s || "").trim());
                  return label && url ? { label, url } : null;
                })
                .filter(Boolean)
            : [];
          payload = {
            pertanyaan,
            jawaban,
            kategori,
            urutan: Number(document.getElementById("cnt-urutan")?.value || 0),
            sumber,
            status_publikasi: statusPublikasi
          };
        }

        const { error: dbErr } = isEdit
          ? await client.from(table).update(payload).eq("id", existing.id)
          : await client.from(table).insert(payload);

        if (dbErr) throw new Error(dbErr.message);

        if (isEdit && uploadedMediaPath && existing?.gambar_storage_path && existing.gambar_storage_path !== uploadedMediaPath) {
          await client.storage.from(cfg.mediaBucket).remove([existing.gambar_storage_path]).catch(() => {});
        }

        closeModal();
        await refreshAllData();
        showNotice(document.getElementById("admin-global-notice"), "success", isEdit ? "Konten berhasil diperbarui." : "Konten baru berhasil ditambahkan.");
      } catch (err) {
        if (uploadedMediaPath) {
          await client.storage.from(cfg.mediaBucket).remove([uploadedMediaPath]).catch(() => {});
        }
        showNotice(statusBox, "error", err.message || "Gagal menyimpan konten.");
      } finally {
        if (saveBtn) saveBtn.disabled = false;
      }
    });
  }

  function openDeleteContentModal(item) {
    const label = item.judul || item.pertanyaan || item.id;
    openModal(
      "Konfirmasi Hapus Konten",
      `
        <div id="del-cnt-status"></div>
        <p>Apakah Anda yakin ingin menghapus konten berikut?</p>
        <div class="info-box" style="margin-bottom:1rem;background:var(--color-slate-50);"><strong>${esc(label)}</strong></div>
        <div style="display:flex;justify-content:flex-end;gap:0.6rem;">
          <button type="button" class="btn btn--outline" id="del-cnt-cancel">Batal</button>
          <button type="button" class="btn btn--primary" id="del-cnt-confirm" style="background:var(--color-danger);">Ya, Hapus</button>
        </div>
      `
    );
    document.getElementById("del-cnt-cancel")?.addEventListener("click", closeModal);
    document.getElementById("del-cnt-confirm")?.addEventListener("click", async () => {
      const btn = document.getElementById("del-cnt-confirm");
      if (btn) btn.disabled = true;
      try {
        const client = window.BalmonSupabase.getClient();
        const cfg = window.BalmonSupabase.getConfig();
        const table = getContentTableName();
        const { error } = await client.from(table).delete().eq("id", item.id);
        if (error) throw new Error(error.message);
        if (item.gambar_storage_path) {
          await client.storage.from(cfg.mediaBucket).remove([item.gambar_storage_path]).catch(() => {});
        }
        closeModal();
        await refreshAllData();
        showNotice(document.getElementById("admin-global-notice"), "success", `Konten "${label}" berhasil dihapus.`);
      } catch (err) {
        showNotice(document.getElementById("del-cnt-status"), "error", err.message || "Gagal menghapus konten.");
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* ==========================================================================
     5. MANAJEMEN PENGGUNA ADMINISTRATOR (KHUSUS SUPER_ADMIN)
     ========================================================================== */
  function renderUsersTable() {
    const host = document.getElementById("users-table-host");
    if (!host || currentAdmin?.role !== "super_admin") return;

    const q = (document.getElementById("users-search-input")?.value || "").trim().toLowerCase();
    const roleFilter = document.getElementById("users-role-filter")?.value || "";
    const statusFilter = document.getElementById("users-status-filter")?.value || "";

    const filtered = allUsers.filter((u) => {
      const blob = `${u.display_name} ${u.username} ${u.email}`.toLowerCase();
      const matchQ = !q || blob.includes(q);
      const matchRole = !roleFilter || u.role === roleFilter;
      const matchStatus =
        !statusFilter ||
        (statusFilter === "active" && u.is_active) ||
        (statusFilter === "inactive" && !u.is_active);
      return matchQ && matchRole && matchStatus;
    });

    if (!filtered.length) {
      host.innerHTML = `<div class="empty-state">Tidak ada pengguna administrator yang sesuai dengan filter.</div>`;
      return;
    }

    host.innerHTML = `
      <table class="admin-table">
        <thead>
          <tr>
            <th>Nama &amp; Username</th>
            <th>Email</th>
            <th>Role</th>
            <th>Status</th>
            <th>Login Terakhir</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${filtered
            .map((u) => {
              const isSelf = u.id === currentAdmin.id;
              return `
                <tr>
                  <td>
                    <strong>${esc(u.display_name)}</strong> ${isSelf ? `<span class="badge badge--blue">Anda</span>` : ""}
                    <div style="font-size:0.78rem;color:var(--text-muted);">@${esc(u.username)}</div>
                  </td>
                  <td>${esc(u.email)}</td>
                  <td>
                    ${
                      u.role === "super_admin"
                        ? `<span class="badge badge--navy">Administrator (Super Admin)</span>`
                        : `<span class="badge badge--blue">Pengelola (Admin)</span>`
                    }
                  </td>
                  <td>
                    ${
                      u.is_active
                        ? `<span class="badge badge--success">Aktif</span>`
                        : `<span class="badge badge--danger">Nonaktif</span>`
                    }
                  </td>
                  <td style="font-size:0.78rem;color:var(--text-muted);">${formatDate(u.last_login_at)}</td>
                  <td>
                    <div class="admin-table-actions">
                      <button type="button" class="btn btn--sm btn--primary" data-edit-user="${esc(u.id)}">Edit</button>
                      ${
                        isSelf
                          ? ""
                          : `<button type="button" class="btn btn--sm btn--danger-outline" data-delete-user="${esc(u.id)}">Hapus</button>`
                      }
                    </div>
                  </td>
                </tr>`;
            })
            .join("")}
        </tbody>
      </table>`;
  }

  function openUserFormModal(existing = null) {
    const isEdit = Boolean(existing);
    openModal(
      isEdit ? "Edit Pengguna Administrator" : "Tambah Pengguna Administrator",
      `
        <div id="user-modal-status"></div>
        <form id="user-modal-form" class="form-grid" novalidate>
          <div>
            <label class="form-label" for="usr-email">Email Administrator *</label>
            <input type="email" class="form-control" id="usr-email" value="${esc(existing?.email || "")}" ${isEdit ? "disabled" : "required"} placeholder="nama@balmon.go.id" />
          </div>
          <div class="form-grid form-grid--2">
            <div>
              <label class="form-label" for="usr-username">Username *</label>
              <input type="text" class="form-control" id="usr-username" value="${esc(existing?.username || "")}" required minlength="4" maxlength="32" />
            </div>
            <div>
              <label class="form-label" for="usr-display">Nama Tampilan *</label>
              <input type="text" class="form-control" id="usr-display" value="${esc(existing?.display_name || "")}" required minlength="3" maxlength="100" />
            </div>
          </div>
          <div class="form-grid form-grid--2">
            <div>
              <label class="form-label" for="usr-role">Role Hak Akses *</label>
              <select class="form-control" id="usr-role">
                <option value="admin" ${existing?.role === "admin" ? "selected" : ""}>Pengelola (Kelola Konten &amp; Dokumen)</option>
                <option value="super_admin" ${existing?.role === "super_admin" ? "selected" : ""}>Administrator (Super Admin — Akses Penuh)</option>
              </select>
            </div>
            <div>
              <label class="form-label" for="usr-active">Status Akun</label>
              <select class="form-control" id="usr-active">
                <option value="true" ${existing?.is_active !== false ? "selected" : ""}>Aktif</option>
                <option value="false" ${existing?.is_active === false ? "selected" : ""}>Nonaktif</option>
              </select>
            </div>
          </div>
          <div>
            <label class="form-label" for="usr-password">${isEdit ? "Reset Password Baru (Opsional)" : "Password * (min. 12 karakter, huruf besar/kecil/angka/simbol)"}</label>
            <input type="password" class="form-control" id="usr-password" ${isEdit ? "" : "required"} autocomplete="new-password" />
          </div>
          <div style="display:flex;justify-content:flex-end;gap:0.6rem;margin-top:0.5rem;">
            <button type="button" class="btn btn--outline" id="usr-cancel-btn">Batal</button>
            <button type="submit" class="btn btn--primary" id="usr-save-btn">${isEdit ? "Simpan Perubahan" : "Buat Akun"}</button>
          </div>
        </form>
      `
    );

    document.getElementById("usr-cancel-btn")?.addEventListener("click", closeModal);
    document.getElementById("user-modal-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusBox = document.getElementById("user-modal-status");
      const saveBtn = document.getElementById("usr-save-btn");

      const email = (document.getElementById("usr-email")?.value || "").trim().toLowerCase();
      const username = (document.getElementById("usr-username")?.value || "").trim();
      const displayName = (document.getElementById("usr-display")?.value || "").trim();
      const role = document.getElementById("usr-role")?.value === "super_admin" ? "super_admin" : "admin";
      const isActive = document.getElementById("usr-active")?.value === "true";
      const password = document.getElementById("usr-password")?.value || "";

      if (!isEdit && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        showNotice(statusBox, "error", "Format email administrator tidak valid.");
        return;
      }
      if (!/^[a-zA-Z0-9._-]{4,32}$/.test(username)) {
        showNotice(statusBox, "error", "Username harus 4-32 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).");
        return;
      }
      if (displayName.length < 3) {
        showNotice(statusBox, "error", "Nama tampilan minimal 3 karakter.");
        return;
      }
      if (!isEdit || password) {
        const pwdErr = validateStrongPassword(password);
        if (pwdErr) {
          showNotice(statusBox, "error", pwdErr);
          return;
        }
      }

      if (saveBtn) saveBtn.disabled = true;
      try {
        if (isEdit) {
          await window.BalmonSupabase.callAdminUsersApi("PATCH", {
            id: existing.id,
            username,
            display_name: displayName,
            role,
            is_active: isActive,
            ...(password ? { password } : {})
          });
        } else {
          await window.BalmonSupabase.callAdminUsersApi("POST", {
            email,
            username,
            display_name: displayName,
            role,
            is_active: isActive,
            password
          });
        }

        closeModal();
        await refreshAllData();
        showNotice(
          document.getElementById("admin-global-notice"),
          "success",
          isEdit ? `Akun "${username}" berhasil diperbarui.` : `Akun administrator "${username}" berhasil ditambahkan.`
        );
      } catch (err) {
        showNotice(statusBox, "error", err.message || "Gagal menyimpan data pengguna.");
      } finally {
        if (saveBtn) saveBtn.disabled = false;
      }
    });
  }

  function openDeleteUserModal(user) {
    openModal(
      "Hapus Pengguna Administrator",
      `
        <div id="del-usr-status"></div>
        <p>Apakah Anda yakin ingin menghapus akun administrator berikut secara permanen?</p>
        <div class="info-box" style="margin-bottom:1rem;background:var(--color-slate-50);">
          <strong>${esc(user.display_name)} (@${esc(user.username)})</strong><br/>
          <span style="font-size:0.84rem;color:var(--text-muted);">${esc(user.email)} &bull; ${esc(user.role)}</span>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:0.6rem;">
          <button type="button" class="btn btn--outline" id="del-usr-cancel">Batal</button>
          <button type="button" class="btn btn--primary" id="del-usr-confirm" style="background:var(--color-danger);">Ya, Hapus Akun</button>
        </div>
      `
    );
    document.getElementById("del-usr-cancel")?.addEventListener("click", closeModal);
    document.getElementById("del-usr-confirm")?.addEventListener("click", async () => {
      const btn = document.getElementById("del-usr-confirm");
      if (btn) btn.disabled = true;
      try {
        await window.BalmonSupabase.callAdminUsersApi("DELETE", { id: user.id });
        closeModal();
        await refreshAllData();
        showNotice(document.getElementById("admin-global-notice"), "success", `Akun "${user.username}" berhasil dihapus.`);
      } catch (err) {
        showNotice(document.getElementById("del-usr-status"), "error", err.message || "Gagal menghapus pengguna.");
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* ==========================================================================
     6. RIWAYAT AKTIVITAS (AUDIT LOG)
     ========================================================================== */
  function populateAuditFilters() {
    const actSel = document.getElementById("audit-action-filter");
    const tgtSel = document.getElementById("audit-target-filter");
    if (actSel) {
      const cur = actSel.value;
      const actions = [...new Set(allLogs.map((l) => l.action).filter(Boolean))].sort();
      actSel.innerHTML = '<option value="">Semua Aktivitas</option>' + actions.map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join("");
      if (actions.includes(cur)) actSel.value = cur;
    }
    if (tgtSel) {
      const cur = tgtSel.value;
      const targets = [...new Set(allLogs.map((l) => l.target_type).filter(Boolean))].sort();
      tgtSel.innerHTML = '<option value="">Semua Target</option>' + targets.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
      if (targets.includes(cur)) tgtSel.value = cur;
    }
  }

  function renderAuditLogsTable() {
    const host = document.getElementById("audit-table-host");
    if (!host) return;

    const q = (document.getElementById("audit-search-input")?.value || "").trim().toLowerCase();
    const act = document.getElementById("audit-action-filter")?.value || "";
    const tgt = document.getElementById("audit-target-filter")?.value || "";

    const filtered = allLogs.filter((l) => {
      const blob = `${l.admin_username} ${l.action} ${l.target_title || ""} ${l.details || ""}`.toLowerCase();
      return (!q || blob.includes(q)) && (!act || l.action === act) && (!tgt || l.target_type === tgt);
    });

    const pag = paginateList(filtered, "audit");
    renderPaginationBar("audit-pagination", pag, "audit", renderAuditLogsTable);

    if (!pag.total) {
      host.innerHTML = `<div class="empty-state">Tidak ada riwayat aktivitas yang sesuai.</div>`;
      return;
    }

    host.innerHTML = `
      <table class="admin-table">
        <thead>
          <tr>
            <th>Waktu</th>
            <th>Administrator</th>
            <th>Aktivitas</th>
            <th>Target</th>
            <th>Keterangan</th>
          </tr>
        </thead>
        <tbody>
          ${pag.slice
            .map(
              (l) => `
              <tr>
                <td style="white-space:nowrap;font-size:0.8rem;">${formatDate(l.created_at)}</td>
                <td><strong>${esc(l.admin_username)}</strong></td>
                <td><span class="badge badge--blue">${esc(l.action)}</span></td>
                <td>${esc(l.target_title || l.target_type)}</td>
                <td style="font-size:0.82rem;color:var(--text-muted);">${esc(l.details)}</td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
  }

  /* ==========================================================================
     7. PENGATURAN PROFIL, PASSWORD, & WEBSITE
     ========================================================================== */
  function renderSettingsView() {
    if (!currentAdmin) return;
    const emailEl = document.getElementById("settings-email");
    const roleEl = document.getElementById("settings-role");
    const userEl = document.getElementById("settings-username");
    const nameEl = document.getElementById("settings-display-name");

    if (emailEl) emailEl.value = currentAdmin.email || "";
    if (roleEl) roleEl.value = currentAdmin.role === "super_admin" ? "Administrator (Super Admin)" : "Pengelola (Admin)";
    if (userEl) userEl.value = currentAdmin.username || "";
    if (nameEl) nameEl.value = currentAdmin.display_name || "";

    const siteHost = document.getElementById("settings-site-fields");
    const siteSaveBtn = document.getElementById("settings-site-save");
    const siteStatus = document.getElementById("settings-site-status");
    const isSuper = currentAdmin.role === "super_admin";

    if (siteSaveBtn) siteSaveBtn.hidden = !isSuper;
    if (!isSuper && siteStatus) {
      showNotice(siteStatus, "warning", "Hanya Super Admin yang dapat mengubah pengaturan website global.");
    }

    if (siteHost) {
      if (!allSettings.length) {
        siteHost.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">Tabel pengaturan situs belum tersedia. Jalankan migrasi <code>002_admin_cms_and_rbac.sql</code> di Supabase.</div>`;
        if (siteSaveBtn) siteSaveBtn.hidden = true;
        return;
      }

      siteHost.innerHTML = allSettings
        .map(
          (s) => `
          <div>
            <label class="form-label" for="setting-${esc(s.key)}">${esc(s.label || s.key)}</label>
            <input
              type="text"
              class="form-control"
              id="setting-${esc(s.key)}"
              data-setting-key="${esc(s.key)}"
              value="${esc(s.value)}"
              ${isSuper ? "" : "disabled"}
            />
            ${s.description ? `<small style="font-size:0.75rem;color:var(--text-muted);">${esc(s.description)}</small>` : ""}
          </div>`
        )
        .join("");
    }
  }

  function bindSettingsForms() {
    document.getElementById("settings-profile-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusBox = document.getElementById("settings-profile-status");
      const btn = document.getElementById("settings-profile-save");
      const username = (document.getElementById("settings-username")?.value || "").trim();
      const displayName = (document.getElementById("settings-display-name")?.value || "").trim();

      if (!/^[a-zA-Z0-9._-]{4,32}$/.test(username)) {
        showNotice(statusBox, "error", "Username harus 4-32 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).");
        return;
      }
      if (displayName.length < 3 || displayName.length > 100) {
        showNotice(statusBox, "error", "Nama tampilan harus antara 3 hingga 100 karakter.");
        return;
      }

      if (btn) btn.disabled = true;
      try {
        const client = window.BalmonSupabase.getClient();
        const { data, error } = await client.rpc("update_my_admin_profile", {
          p_display_name: displayName,
          p_username: username
        });
        if (error) throw new Error(error.message);
        if (data) currentAdmin = data;
        else {
          currentAdmin.username = username;
          currentAdmin.display_name = displayName;
        }
        const userLabel = document.getElementById("admin-user-label");
        if (userLabel) userLabel.textContent = `${currentAdmin.display_name} (${currentAdmin.username})`;
        await refreshAllData();
        showNotice(statusBox, "success", "Profil administrator berhasil diperbarui.");
      } catch (err) {
        showNotice(statusBox, "error", err.message || "Gagal memperbarui profil.");
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    document.getElementById("settings-password-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusBox = document.getElementById("settings-password-status");
      const btn = document.getElementById("settings-password-save");
      const currentPwd = document.getElementById("settings-current-pwd")?.value || "";
      const newPwd = document.getElementById("settings-new-pwd")?.value || "";
      const confirmPwd = document.getElementById("settings-confirm-pwd")?.value || "";

      if (!currentPwd) {
        showNotice(statusBox, "error", "Masukkan password saat ini untuk verifikasi.");
        return;
      }
      if (newPwd !== confirmPwd) {
        showNotice(statusBox, "error", "Konfirmasi password baru tidak cocok.");
        return;
      }
      const pwdErr = validateStrongPassword(newPwd);
      if (pwdErr) {
        showNotice(statusBox, "error", pwdErr);
        return;
      }

      if (btn) btn.disabled = true;
      try {
        const client = window.BalmonSupabase.getClient();
        const { error: verifyErr } = await client.auth.signInWithPassword({
          email: currentAdmin.email,
          password: currentPwd
        });
        if (verifyErr) throw new Error("Password saat ini tidak sesuai.");

        const { error: updErr } = await client.auth.updateUser({ password: newPwd });
        if (updErr) throw new Error(updErr.message);

        await client.rpc("record_admin_auth_event", { p_action: "CHANGE_PASSWORD" }).catch(() => {});
        e.target.reset();
        await refreshAllData();
        showNotice(statusBox, "success", "Kata sandi Anda berhasil diperbarui.");
      } catch (err) {
        showNotice(statusBox, "error", err.message || "Gagal mengubah kata sandi.");
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    document.getElementById("settings-site-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (currentAdmin?.role !== "super_admin") return;
      const statusBox = document.getElementById("settings-site-status");
      const btn = document.getElementById("settings-site-save");
      const inputs = Array.from(document.querySelectorAll("[data-setting-key]"));
      if (!inputs.length) return;

      if (btn) btn.disabled = true;
      try {
        const client = window.BalmonSupabase.getClient();
        const nowIso = new Date().toISOString();
        const updatePromises = inputs.map((inp) => {
          const key = inp.getAttribute("data-setting-key");
          let val = inp.value.trim();
          if ((key === "official_whatsapp_number" || key === "whatsapp_number") && val) {
            let digits = val.replace(/[^0-9]/g, "");
            if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
            if (!/^628[0-9]{7,13}$/.test(digits)) {
              throw new Error("Format nomor WhatsApp resmi tidak valid. Gunakan format 628xxxxxxxxxx (contoh: 628116600111).");
            }
            val = digits;
            inp.value = digits;
          }
          return client
            .from("pengaturan_situs")
            .update({ value: val, updated_by: currentAdmin.id, updated_at: nowIso })
            .eq("key", key);
        });

        const results = await Promise.all(updatePromises);
        const firstErr = results.find((r) => r.error)?.error;
        if (firstErr) throw new Error(firstErr.message);

        await refreshAllData();
        showNotice(statusBox, "success", "Pengaturan website berhasil disimpan ke Supabase.");
      } catch (err) {
        showNotice(statusBox, "error", err.message || "Gagal menyimpan pengaturan website.");
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* ==========================================================================
     DATA LOADER & REFRESH ALL MODULES
     ========================================================================== */
  async function refreshAllData() {
    const client = window.BalmonSupabase.getClient();
    const manageHost = document.getElementById("manage-reports-table-host");
    const compHost = document.getElementById("complaints-table-host");
    const cntHost = document.getElementById("content-table-host");
    const auditHost = document.getElementById("audit-table-host");

    if (manageHost) manageHost.innerHTML = renderLoadingHtml("Memuat laporan kinerja...");
    if (compHost) compHost.innerHTML = renderLoadingHtml("Memuat data pengaduan...");
    if (cntHost) cntHost.innerHTML = renderLoadingHtml("Memuat konten publikasi...");
    if (auditHost) auditHost.innerHTML = renderLoadingHtml("Memuat riwayat aktivitas...");

    const queries = [
      client.from("laporan_kinerja").select("*").order("tahun_laporan", { ascending: false }).order("created_at", { ascending: false }),
      client.from("audit_logs").select("*").order("id", { ascending: false }).limit(200),
      client.from("pengaduan").select("*").order("id", { ascending: false }).limit(300),
      client.from("konten_berita").select("*").order("tanggal_publikasi", { ascending: false }),
      client.from("galeri_kegiatan").select("*").order("urutan", { ascending: true }).order("tahun", { ascending: false }),
      client.from("regulasi_dokumen").select("*").order("urutan", { ascending: true }).order("tahun", { ascending: false }),
      client.from("faq_layanan").select("*").order("urutan", { ascending: true }),
      client.from("pengaturan_situs").select("*").order("key", { ascending: true })
    ];

    const results = await Promise.allSettled(queries);
    const extract = (idx, fallback = []) => {
      const r = results[idx];
      if (r.status === "fulfilled" && !r.value.error && Array.isArray(r.value.data)) {
        return r.value.data;
      }
      return fallback;
    };

    allReports = extract(0).map(mapDbRow);
    allLogs = extract(1);
    allComplaints = extract(2);
    allNews = extract(3);
    allGallery = extract(4);
    allRegulations = extract(5);
    allFaqs = extract(6);
    allSettings = extract(7);

    if (currentAdmin?.role === "super_admin") {
      try {
        const usersRes = await window.BalmonSupabase.callAdminUsersApi("GET");
        allUsers = Array.isArray(usersRes.users) ? usersRes.users : [];
        const usersNotice = document.getElementById("users-view-notice");
        if (usersNotice) usersNotice.innerHTML = "";
      } catch (uErr) {
        allUsers = [];
        showNotice(
          document.getElementById("users-view-notice"),
          "warning",
          `Daftar pengguna belum dapat dimuat: ${uErr.message}`
        );
      }
    }

    renderDashboardOverview();
    populateManageYearFilter();
    renderManageTable();
    populateComplaintsTopicFilter();
    renderComplaintsTable();
    renderContentTable();
    renderUsersTable();
    populateAuditFilters();
    renderAuditLogsTable();
    renderSettingsView();
  }

  /* ==========================================================================
     MODALS & HANDLERS FOR LAPORAN KINERJA (EXISTING PRESERVED)
     ========================================================================== */
  async function openReportFileAsAdmin(reportId, isDownload) {
    const rep = allReports.find((r) => r.id === reportId);
    if (!rep || !rep.storagePath) return;

    try {
      const url = await window.BalmonSupabase.getAdminSignedUrl(
        rep.storagePath,
        isDownload ? rep.originalFilename : ""
      );
      if (!url) return;
      if (isDownload) {
        const a = document.createElement("a");
        a.href = url;
        a.download = rep.originalFilename || "laporan-kinerja.pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      showNotice(
        document.getElementById("admin-global-notice"),
        "error",
        err?.message || "Gagal membuka dokumen PDF."
      );
    }
  }

  function openDetailReportModal(report) {
    openModal(
      "Detail Laporan Kinerja",
      `
        <div class="info-box" style="background:var(--color-slate-50);font-size:0.88rem;display:grid;gap:0.45rem;">
          <div><strong>ID Laporan:</strong> <code>${esc(report.id)}</code></div>
          <div><strong>Judul:</strong> ${esc(report.title)}</div>
          <div><strong>Tahun / Periode:</strong> ${esc(report.year)} &bull; ${esc(report.periode)}</div>
          <div><strong>Kategori:</strong> ${esc(report.kategori)}</div>
          <div><strong>Status:</strong> ${renderStatusBadge(report.statusPublikasi)}</div>
          <div><strong>Nama File Asli:</strong> ${esc(report.originalFilename)}</div>
          <div><strong>Ukuran / MIME:</strong> ${formatBytes(report.fileSize)} (${esc(report.mimeType)})</div>
          <div><strong>Bucket / Storage Path:</strong> <code>${esc(report.storageBucket)}/${esc(report.storagePath)}</code></div>
          <div><strong>Diunggah oleh:</strong> ${esc(report.createdBy || "-")}</div>
          <div><strong>Dibuat:</strong> ${formatDate(report.createdAt)}</div>
          <div><strong>Diperbarui:</strong> ${formatDate(report.updatedAt)}</div>
          ${report.summary ? `<div style="margin-top:0.35rem;padding-top:0.5rem;border-top:1px solid var(--border-color);"><strong>Deskripsi:</strong><br/>${esc(report.summary)}</div>` : ""}
        </div>
        <div style="display:flex;justify-content:flex-end;gap:0.6rem;margin-top:1rem;">
          <button type="button" class="btn btn--outline" id="det-rep-close">Tutup</button>
          <button type="button" class="btn btn--primary" id="det-rep-dl">Unduh Dokumen</button>
        </div>
      `
    );
    document.getElementById("det-rep-close")?.addEventListener("click", closeModal);
    document.getElementById("det-rep-dl")?.addEventListener("click", () => openReportFileAsAdmin(report.id, true));
  }

  async function regenerateReportCover(report) {
    const noticeBox = document.getElementById("admin-global-notice");
    const client = window.BalmonSupabase.getClient();
    const cfg = window.BalmonSupabase.getConfig();
    const bucket = report.storageBucket || cfg.bucket;

    showNotice(noticeBox, "warning", `Membuat cover halaman pertama PDF untuk "${report.title}"...`);
    let uploadedCoverPath = "";
    try {
      const signedUrl = await window.BalmonSupabase.getAdminSignedUrl(report.storagePath);
      if (!signedUrl) throw new Error("Gagal memperoleh URL file PDF dari Storage.");

      const rendered = await renderPdfPageOneCoverFromSource(signedUrl);
      const covCheck = await window.BalmonSupabase.validateCoverImage(rendered.blob);
      if (!covCheck.valid) throw new Error(covCheck.error || "Cover gagal divalidasi.");

      uploadedCoverPath = `covers/${report.year}/${crypto.randomUUID()}.${covCheck.ext}`;
      await window.BalmonSupabase.uploadToStorageWithProgress(bucket, uploadedCoverPath, rendered.blob, {
        contentType: covCheck.mime
      });

      const { error: updErr } = await client
        .from("laporan_kinerja")
        .update({
          cover_storage_path: uploadedCoverPath,
          cover_aspect_ratio: rendered.aspectRatio || "3 / 4",
          cover_fallback: false
        })
        .eq("id", report.id);

      if (updErr) throw new Error(updErr.message);

      if (report.coverStoragePath && report.coverStoragePath !== uploadedCoverPath) {
        await client.storage.from(bucket).remove([report.coverStoragePath]).catch(() => {});
        signedCoverCache.delete(report.coverStoragePath);
      }

      await refreshAllData();
      showNotice(noticeBox, "success", `Cover asli halaman pertama PDF untuk "${report.title}" berhasil dibuat.`);
    } catch (err) {
      if (uploadedCoverPath) {
        await client.storage.from(bucket).remove([uploadedCoverPath]).catch(() => {});
      }
      showNotice(noticeBox, "error", `Gagal membuat cover ulang: ${err.message}`);
    }
  }

  async function toggleReportStatus(report) {
    const nextStatus = report.statusPublikasi === "published" ? "draft" : "published";
    try {
      const client = window.BalmonSupabase.getClient();
      const { error } = await client
        .from("laporan_kinerja")
        .update({ status_publikasi: nextStatus })
        .eq("id", report.id);
      if (error) throw new Error(error.message);
      await refreshAllData();
      showNotice(
        document.getElementById("admin-global-notice"),
        "success",
        `Status laporan "${report.title}" diubah menjadi ${nextStatus === "published" ? "Published" : "Draft"}.`
      );
    } catch (err) {
      showNotice(document.getElementById("admin-global-notice"), "error", err.message || "Gagal mengubah status publikasi.");
    }
  }

  function openEditReportModal(report) {
    let replaceFile = null;
    let replaceFileMeta = null;
    let replaceCover = null;

    openModal(
      "Edit Laporan Kinerja",
      `
        <div id="edit-modal-status"></div>
        <form id="edit-report-form" class="form-grid" novalidate>
          <div>
            <label class="form-label" for="edit-title">Judul Laporan *</label>
            <input type="text" class="form-control" id="edit-title" value="${esc(report.title)}" required />
          </div>
          <div class="form-grid form-grid--2">
            <div>
              <label class="form-label" for="edit-year">Tahun Laporan *</label>
              <input type="number" class="form-control" id="edit-year" min="1990" max="2100" value="${esc(report.year)}" required />
            </div>
            <div>
              <label class="form-label" for="edit-status">Status Publikasi *</label>
              <select class="form-control" id="edit-status">
                <option value="published" ${report.statusPublikasi === "published" ? "selected" : ""}>Published (Tampil di Website)</option>
                <option value="draft" ${report.statusPublikasi === "draft" ? "selected" : ""}>Draft (Privat Administrator)</option>
              </select>
            </div>
          </div>
          <div class="form-grid form-grid--2">
            <div>
              <label class="form-label" for="edit-periode">Periode *</label>
              <select class="form-control" id="edit-periode">
                ${["Tahunan", "Semester I", "Semester II", "Triwulan I", "Triwulan II", "Triwulan III", "Triwulan IV", "Lainnya"]
                  .map((p) => `<option value="${esc(p)}" ${report.periode === p ? "selected" : ""}>${esc(p)}</option>`)
                  .join("")}
              </select>
            </div>
            <div>
              <label class="form-label" for="edit-kategori">Kategori *</label>
              <select class="form-control" id="edit-kategori">
                ${["Laporan Kinerja", "Laporan Tahunan", "Laporan Keuangan", "Laporan Monitoring", "Lainnya"]
                  .map((k) => `<option value="${esc(k)}" ${report.kategori === k ? "selected" : ""}>${esc(k)}</option>`)
                  .join("")}
              </select>
            </div>
          </div>
          <div>
            <label class="form-label" for="edit-pdf-file">Ganti File Dokumen (Opsional — PDF/DOC/DOCX/XLS/XLSX/ZIP, maks. 50 MB)</label>
            <input type="file" class="form-control" id="edit-pdf-file" accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/zip" style="padding:0.45rem;" />
          </div>
          <div>
            <label class="form-label" for="edit-summary">Deskripsi Laporan</label>
            <textarea class="form-control" id="edit-summary">${esc(report.summary || "")}</textarea>
          </div>
          <div id="edit-cover-status" style="font-size:0.82rem;color:var(--text-muted);">
            Biarkan pilihan file kosong jika hanya mengubah metadata atau status publikasi (file lama tidak akan dihapus).
          </div>
          <div id="edit-upload-progress" hidden style="padding:0.65rem 0.85rem;border-radius:var(--radius-md);background:var(--color-slate-50);border:1px solid var(--border-color);">
            <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:0.35rem;">
              <strong id="edit-progress-label">Mengunggah file pengganti...</strong>
              <span id="edit-progress-pct" style="font-weight:700;color:var(--color-blue-600);">0%</span>
            </div>
            <div style="height:7px;border-radius:999px;background:var(--color-slate-200);overflow:hidden;">
              <div id="edit-progress-bar" style="height:100%;width:0%;background:var(--color-blue-500);transition:width 120ms linear;"></div>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:0.65rem;margin-top:0.5rem;">
            <button type="button" class="btn btn--outline" id="edit-cancel-btn">Batal</button>
            <button type="submit" class="btn btn--primary" id="edit-save-btn">Simpan Perubahan</button>
          </div>
        </form>
      `
    );

    const statusBox = document.getElementById("edit-modal-status");
    const coverStatus = document.getElementById("edit-cover-status");
    const pdfInput = document.getElementById("edit-pdf-file");
    const cancelBtn = document.getElementById("edit-cancel-btn");
    const editForm = document.getElementById("edit-report-form");

    if (cancelBtn) cancelBtn.addEventListener("click", closeModal);

    if (pdfInput) {
      pdfInput.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) {
          replaceFile = null;
          replaceFileMeta = null;
          replaceCover = null;
          return;
        }
        const check = await window.BalmonSupabase.validateReportFile(file, MAX_REPORT_MB);
        if (!check.valid) {
          replaceFile = null;
          replaceFileMeta = null;
          replaceCover = null;
          showNotice(statusBox, "error", check.error);
          return;
        }
        replaceFile = file;
        replaceFileMeta = check;
        if (check.ext === "pdf") {
          if (coverStatus) coverStatus.textContent = "Merender cover halaman pertama PDF pengganti...";
          try {
            const rendered = await renderPdfPageOneCover(file);
            replaceCover = { blob: rendered.blob, aspectRatio: rendered.aspectRatio, fallback: false };
            if (coverStatus) coverStatus.textContent = `Cover PDF baru siap (${rendered.pageCount} halaman).`;
          } catch (err) {
            replaceCover = { blob: null, aspectRatio: "3 / 4", fallback: true };
            if (coverStatus) coverStatus.textContent = `Cover tidak dapat dirender (${err.message}). Akan memakai ikon dokumen fallback.`;
          }
        } else {
          replaceCover = { blob: null, aspectRatio: "3 / 4", fallback: true };
          if (coverStatus) coverStatus.textContent = `File .${check.ext.toUpperCase()} siap diunggah (${formatBytes(file.size)}).`;
        }
      });
    }

    if (editForm) {
      editForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = (document.getElementById("edit-title")?.value || "").trim();
        const yearNum = Number((document.getElementById("edit-year")?.value || "").trim());
        const periode = document.getElementById("edit-periode")?.value || "Tahunan";
        const kategori = document.getElementById("edit-kategori")?.value || "Laporan Kinerja";
        const statusPublikasi = document.getElementById("edit-status")?.value === "draft" ? "draft" : "published";
        const summary = (document.getElementById("edit-summary")?.value || "").trim();
        const saveBtn = document.getElementById("edit-save-btn");

        if (title.length < 3 || title.length > 250 || !Number.isInteger(yearNum) || yearNum < 1990 || yearNum > 2100) {
          showNotice(statusBox, "error", "Judul (3-250 karakter) dan tahun laporan (1990-2100) wajib valid.");
          return;
        }

        const dupTitle = allReports.find(
          (r) => r.id !== report.id && r.title.toLowerCase() === title.toLowerCase() && Number(r.year) === yearNum
        );
        if (dupTitle) {
          showNotice(statusBox, "error", `Sudah ada laporan lain dengan judul "${title}" pada tahun ${yearNum}.`);
          return;
        }

        if (saveBtn) saveBtn.disabled = true;
        const client = window.BalmonSupabase.getClient();
        const cfg = window.BalmonSupabase.getConfig();
        const uploadedNewPaths = [];

        try {
          let updatePayload = {
            judul_laporan: title,
            tahun_laporan: yearNum,
            periode,
            kategori,
            deskripsi: summary,
            status_publikasi: statusPublikasi
          };

          const oldPathsToDelete = [];

          if (replaceFile && replaceFileMeta) {
            const newSha = await window.BalmonSupabase.computeSha256Hex(replaceFile);
            const dupSha = allReports.find((r) => r.id !== report.id && r.fileSha256 === newSha);
            if (dupSha) {
              throw new Error(`File identik sudah terdaftar pada laporan "${dupSha.title}".`);
            }

            const progWrap = document.getElementById("edit-upload-progress");
            const progLabel = document.getElementById("edit-progress-label");
            const progPct = document.getElementById("edit-progress-pct");
            const progBar = document.getElementById("edit-progress-bar");
            if (progWrap) progWrap.hidden = false;

            const newStoredName = `${crypto.randomUUID()}.${replaceFileMeta.ext}`;
            const newFilePath = `reports/${yearNum}/${newStoredName}`;
            await window.BalmonSupabase.uploadToStorageWithProgress(cfg.bucket, newFilePath, replaceFile, {
              contentType: replaceFileMeta.mime,
              onProgress: (loaded, total) => {
                const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
                if (progLabel) progLabel.textContent = `Mengunggah file: ${pct}%`;
                if (progPct) progPct.textContent = `${pct}%`;
                if (progBar) progBar.style.width = `${pct}%`;
              }
            });
            uploadedNewPaths.push(newFilePath);

            let newCoverPath = "";
            let newCoverFallback = true;
            let newAspectRatio = "3 / 4";

            if (replaceCover && replaceCover.blob && !replaceCover.fallback) {
              const covCheck = await window.BalmonSupabase.validateCoverImage(replaceCover.blob);
              if (covCheck.valid) {
                newCoverPath = `covers/${yearNum}/${crypto.randomUUID()}.${covCheck.ext}`;
                await window.BalmonSupabase.uploadToStorageWithProgress(cfg.bucket, newCoverPath, replaceCover.blob, {
                  contentType: covCheck.mime
                });
                uploadedNewPaths.push(newCoverPath);
                newCoverFallback = false;
                newAspectRatio = replaceCover.aspectRatio || "3 / 4";
              }
            }

            const { data: pubData } = client.storage.from(cfg.bucket).getPublicUrl(newFilePath);

            updatePayload = {
              ...updatePayload,
              nama_file_asli: window.BalmonSupabase.sanitizeFilename(replaceFile.name || `${title}.${replaceFileMeta.ext}`),
              nama_file_storage: newStoredName,
              storage_bucket: cfg.bucket,
              storage_path: newFilePath,
              file_url: "",
              mime_type: replaceFileMeta.mime,
              ukuran_file: replaceFile.size,
              file_sha256: newSha,
              cover_storage_path: newCoverPath,
              cover_aspect_ratio: newAspectRatio,
              cover_fallback: newCoverFallback
            };

            if (report.storagePath && report.storagePath !== newFilePath) oldPathsToDelete.push(report.storagePath);
            if (report.coverStoragePath && report.coverStoragePath !== newCoverPath) oldPathsToDelete.push(report.coverStoragePath);
          }

          const { error: updErr } = await client
            .from("laporan_kinerja")
            .update(updatePayload)
            .eq("id", report.id);

          if (updErr) throw new Error(updErr.message);

          if (oldPathsToDelete.length) {
            await client.storage.from(cfg.bucket).remove(oldPathsToDelete).catch(() => {});
            oldPathsToDelete.forEach((p) => signedCoverCache.delete(p));
          }

          closeModal();
          await refreshAllData();
          showNotice(document.getElementById("admin-global-notice"), "success", `Laporan "${title}" berhasil diperbarui.`);
        } catch (err) {
          if (uploadedNewPaths.length) {
            await client.storage.from(cfg.bucket).remove(uploadedNewPaths).catch(() => {});
          }
          showNotice(statusBox, "error", err.message || "Gagal memperbarui laporan.");
        } finally {
          if (saveBtn) saveBtn.disabled = false;
        }
      });
    }
  }

  function openDeleteConfirmModal(report) {
    openModal(
      "Konfirmasi Penghapusan Dokumen",
      `
        <div id="delete-modal-status"></div>
        <p>Apakah Anda yakin ingin menghapus laporan kinerja berikut secara permanen?</p>
        <div class="info-box" style="margin-bottom:1.25rem;background:var(--color-slate-50);">
          <strong>${esc(report.title)}</strong><br/>
          <span style="font-size:0.85rem;color:var(--text-muted);">Tahun ${esc(report.year)} &bull; ${esc(report.originalFilename)}</span>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:0.65rem;">
          <button type="button" class="btn btn--outline" id="del-cancel-btn">Batal</button>
          <button type="button" class="btn btn--primary" id="del-confirm-btn" style="background:var(--color-danger);">Ya, Hapus Permanen</button>
        </div>
      `
    );

    document.getElementById("del-cancel-btn")?.addEventListener("click", closeModal);
    document.getElementById("del-confirm-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("del-confirm-btn");
      if (btn) btn.disabled = true;
      const client = window.BalmonSupabase.getClient();
      const cfg = window.BalmonSupabase.getConfig();
      try {
        // 1. Verifikasi hak akses administrator aktif
        const sessionCheck = await window.BalmonSupabase.verifyActiveAdminSession();
        if (!sessionCheck) {
          throw new Error("Sesi administrator tidak valid atau hak akses dicabut.");
        }

        // 2. Ambil storage path terbaru dari database
        const { data: latestRow, error: fetchErr } = await client
          .from("laporan_kinerja")
          .select("id, storage_bucket, storage_path, cover_storage_path")
          .eq("id", report.id)
          .maybeSingle();

        if (fetchErr) throw new Error(`Gagal mengambil metadata laporan: ${fetchErr.message}`);
        if (!latestRow) throw new Error("Laporan tidak ditemukan di database.");

        const targetBucket = latestRow.storage_bucket || cfg.bucket;
        const pathsToRemove = [latestRow.storage_path, latestRow.cover_storage_path].filter(Boolean);

        // 3. Hapus file dari Storage terlebih dahulu; jangan hapus metadata jika Storage gagal
        if (pathsToRemove.length) {
          const { error: rmErr } = await client.storage.from(targetBucket).remove(pathsToRemove);
          if (rmErr) {
            throw new Error(`Gagal menghapus file dari Supabase Storage (${rmErr.message}). Metadata database dipertahankan untuk pemulihan.`);
          }
          pathsToRemove.forEach((p) => signedCoverCache.delete(p));
        }

        // 4. Hapus metadata dari database PostgreSQL
        const { error: delErr } = await client.from("laporan_kinerja").delete().eq("id", report.id);
        if (delErr) throw new Error(`File terhapus dari Storage, namun gagal menghapus metadata database: ${delErr.message}`);

        closeModal();
        await refreshAllData();
        showNotice(document.getElementById("admin-global-notice"), "success", `Laporan "${report.title}" dan file penyimpanannya telah dihapus secara konsisten.`);
      } catch (err) {
        showNotice(document.getElementById("delete-modal-status"), "error", err.message || "Gagal menghapus laporan.");
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  function bindAddForm() {
    const fileInput = document.getElementById("add-pdf-input");
    const dropzone = document.getElementById("add-dropzone");
    const previewBox = document.getElementById("add-cover-preview");
    const fileNameEl = document.getElementById("add-file-name");
    const titleInput = document.getElementById("add-title-input");
    const yearInput = document.getElementById("add-year-input");
    const periodeSelect = document.getElementById("add-periode-select");
    const kategoriSelect = document.getElementById("add-kategori-select");
    const summaryInput = document.getElementById("add-summary-input");
    const statusSelect = document.getElementById("add-status-select");
    const statusBox = document.getElementById("add-report-status");
    const progressWrap = document.getElementById("add-upload-progress");
    const progressLabel = document.getElementById("add-progress-label");
    const progressPct = document.getElementById("add-progress-pct");
    const progressBar = document.getElementById("add-progress-bar");
    const progressMeta = document.getElementById("add-progress-meta");
    const form = document.getElementById("add-report-form");
    const resetBtn = document.getElementById("add-reset-btn");
    const submitBtn = document.getElementById("add-submit-btn");

    let selectedFileMeta = null;

    if (yearInput && !yearInput.value) {
      yearInput.value = String(new Date().getFullYear());
    }

    function setUploadProgress(visible, label = "", pct = 0, meta = "") {
      if (!progressWrap) return;
      progressWrap.hidden = !visible;
      if (progressLabel) progressLabel.textContent = label;
      if (progressPct) progressPct.textContent = `${pct}%`;
      if (progressBar) progressBar.style.width = `${pct}%`;
      if (progressMeta) progressMeta.textContent = meta;
    }

    async function handleFileSelected(file) {
      if (!file) return;
      const check = await window.BalmonSupabase.validateReportFile(file, MAX_REPORT_MB);
      if (!check.valid) {
        selectedAddPdf = null;
        selectedFileMeta = null;
        renderedAddCover = null;
        showNotice(statusBox, "error", check.error);
        return;
      }

      selectedAddPdf = file;
      selectedFileMeta = check;
      if (fileNameEl) fileNameEl.textContent = `${file.name} (${formatBytes(file.size)})`;
      if (titleInput && !titleInput.value.trim()) {
        titleInput.value = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
      }
      const ym = file.name.match(/\b(20\d{2})\b/);
      if (ym && yearInput) yearInput.value = ym[1];

      if (check.ext !== "pdf") {
        renderedAddCover = { blob: null, aspectRatio: "3 / 4", fallback: true };
        if (previewBox) {
          previewBox.innerHTML = `<div class="report-preview-placeholder report-preview-placeholder--fallback"><span>Dokumen ${esc(check.ext.toUpperCase())}</span></div>`;
        }
        showNotice(statusBox, "success", `File ${check.ext.toUpperCase()} valid (${formatBytes(file.size)}) dan siap diunggah.`);
        return;
      }

      if (previewBox) {
        previewBox.innerHTML = `<div class="report-preview-placeholder"><span>Merender halaman pertama PDF...</span></div>`;
      }

      try {
        const rendered = await renderPdfPageOneCover(file);
        renderedAddCover = { blob: rendered.blob, aspectRatio: rendered.aspectRatio, fallback: false };
        if (previewBox) {
          previewBox.innerHTML = `<img src="${rendered.dataUrl}" alt="Cover Halaman 1 PDF" style="aspect-ratio:${rendered.aspectRatio};" />`;
        }
        showNotice(statusBox, "success", `Cover halaman pertama PDF berhasil diekstrak (${rendered.pageCount} halaman).`);
      } catch (err) {
        renderedAddCover = { blob: null, aspectRatio: "3 / 4", fallback: true };
        if (previewBox) {
          previewBox.innerHTML = `<div class="report-preview-placeholder report-preview-placeholder--fallback"><span>Ikon PDF Fallback</span></div>`;
        }
        showNotice(statusBox, "warning", `Cover PDF gagal dirender (${err.message}). Dokumen tetap dapat diunggah dengan fallback ikon PDF.`);
      }
    }

    fileInput?.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (f) handleFileSelected(f);
    });

    if (dropzone) {
      ["dragenter", "dragover"].forEach((ev) => {
        dropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          dropzone.classList.add("is-dragover");
        });
      });
      ["dragleave", "drop"].forEach((ev) => {
        dropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          dropzone.classList.remove("is-dragover");
        });
      });
      dropzone.addEventListener("drop", (e) => {
        const f = e.dataTransfer?.files?.[0];
        if (f) handleFileSelected(f);
      });
    }

    function resetAddForm() {
      form?.reset();
      selectedAddPdf = null;
      selectedFileMeta = null;
      renderedAddCover = null;
      if (yearInput) yearInput.value = String(new Date().getFullYear());
      if (statusSelect) statusSelect.value = "published";
      if (fileNameEl) fileNameEl.textContent = "Format: PDF, DOC, DOCX, XLS, XLSX, ZIP";
      if (previewBox) {
        previewBox.innerHTML = `<div class="report-preview-placeholder"><span>Pratinjau cover dokumen</span></div>`;
      }
      setUploadProgress(false);
      if (statusBox) statusBox.innerHTML = "";
    }

    resetBtn?.addEventListener("click", resetAddForm);

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!selectedAddPdf || !selectedFileMeta) {
        showNotice(statusBox, "error", "Pilih file dokumen laporan kinerja terlebih dahulu.");
        return;
      }

      const title = (titleInput?.value || "").trim();
      const yearNum = Number((yearInput?.value || "").trim());
      const periode = periodeSelect?.value || "Tahunan";
      const kategori = kategoriSelect?.value || "Laporan Kinerja";
      const summary = (summaryInput?.value || "").trim();
      const targetStatus = statusSelect?.value === "draft" ? "draft" : "published";

      if (title.length < 3 || title.length > 250 || !Number.isInteger(yearNum) || yearNum < 1990 || yearNum > 2100) {
        showNotice(statusBox, "error", "Judul (3-250 karakter) dan tahun laporan (1990-2100) wajib valid.");
        return;
      }

      const client = window.BalmonSupabase.getClient();
      const cfg = window.BalmonSupabase.getConfig();
      const uploadedPaths = [];
      const fileMetaLine = `${selectedAddPdf.name} (${formatBytes(selectedAddPdf.size)})`;

      if (submitBtn) submitBtn.disabled = true;
      try {
        setUploadProgress(true, "Menyiapkan file...", 0, fileMetaLine);
        const fileSha256 = await window.BalmonSupabase.computeSha256Hex(selectedAddPdf);
        const dupLocal = allReports.find(
          (r) => r.fileSha256 === fileSha256 || (r.title.toLowerCase() === title.toLowerCase() && Number(r.year) === yearNum)
        );
        if (dupLocal) {
          throw new Error(`Dokumen duplikat terdeteksi ("${dupLocal.title}"). Pastikan judul/tahun dan file unik.`);
        }

        const reportId = `rep-${crypto.randomUUID()}`;
        const storedFileName = `${crypto.randomUUID()}.${selectedFileMeta.ext}`;
        const fileStoragePath = `reports/${yearNum}/${storedFileName}`;

        await window.BalmonSupabase.uploadToStorageWithProgress(cfg.bucket, fileStoragePath, selectedAddPdf, {
          contentType: selectedFileMeta.mime,
          onProgress: (loaded, total) => {
            const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
            setUploadProgress(true, `Mengunggah file: ${pct}%`, pct, fileMetaLine);
          }
        });
        uploadedPaths.push(fileStoragePath);

        let coverStoragePath = "";
        let coverFallback = true;
        let coverAspectRatio = "3 / 4";
        let coverWarning = "";

        if (renderedAddCover && renderedAddCover.blob && !renderedAddCover.fallback) {
          try {
            const covCheck = await window.BalmonSupabase.validateCoverImage(renderedAddCover.blob);
            if (covCheck.valid) {
              setUploadProgress(true, "Mengunggah cover dokumen...", 98, fileMetaLine);
              coverStoragePath = `covers/${yearNum}/${crypto.randomUUID()}.${covCheck.ext}`;
              await window.BalmonSupabase.uploadToStorageWithProgress(cfg.bucket, coverStoragePath, renderedAddCover.blob, {
                contentType: covCheck.mime
              });
              uploadedPaths.push(coverStoragePath);
              coverFallback = false;
              coverAspectRatio = renderedAddCover.aspectRatio || "3 / 4";
            }
          } catch (covErr) {
            coverStoragePath = "";
            coverFallback = true;
            coverAspectRatio = "3 / 4";
            coverWarning = ` (Cover gagal diunggah: ${covErr.message}; Anda dapat menekan 'Buat Cover' di Kelola Laporan)`;
          }
        }

        setUploadProgress(true, "Menyimpan informasi laporan...", 100, fileMetaLine);
        const { error: insErr } = await client.from("laporan_kinerja").insert({
          id: reportId,
          judul_laporan: title,
          tahun_laporan: yearNum,
          periode,
          kategori,
          deskripsi: summary,
          nama_file_asli: window.BalmonSupabase.sanitizeFilename(selectedAddPdf.name || `${title}.${selectedFileMeta.ext}`),
          nama_file_storage: storedFileName,
          storage_bucket: cfg.bucket,
          storage_path: fileStoragePath,
          file_url: "",
          mime_type: selectedFileMeta.mime,
          ukuran_file: selectedAddPdf.size,
          status_publikasi: targetStatus,
          uploaded_by: currentAdmin.id,
          uploaded_by_username: currentAdmin.username,
          cover_storage_path: coverStoragePath,
          cover_aspect_ratio: coverAspectRatio,
          cover_fallback: coverFallback,
          file_sha256: fileSha256
        });

        if (insErr) throw new Error(`Gagal menyimpan metadata ke database: ${insErr.message}`);

        setUploadProgress(true, "Upload berhasil!", 100, fileMetaLine);
        resetAddForm();
        await refreshAllData();
        showNotice(
          document.getElementById("admin-global-notice"),
          coverWarning ? "warning" : "success",
          (targetStatus === "published"
            ? `Laporan "${title}" berhasil diunggah dan langsung tampil di halaman publik.`
            : `Laporan "${title}" berhasil disimpan sebagai Draft.`) + coverWarning
        );
        switchView("manage");
      } catch (err) {
        setUploadProgress(false);
        let rollbackNote = "";
        if (uploadedPaths.length) {
          const { error: rmErr } = await client.storage.from(cfg.bucket).remove(uploadedPaths);
          if (rmErr) {
            let serverCleaned = false;
            try {
              const token = await window.BalmonSupabase.getAccessToken();
              if (token && window.location.protocol.startsWith("http")) {
                const res = await fetch("/api/admin/storage-cleanup", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                  },
                  body: JSON.stringify({ paths: uploadedPaths })
                });
                serverCleaned = res.ok;
              }
            } catch (_) {}
            if (!serverCleaned) {
              console.error("[BALMON ROLLBACK ERROR]", rmErr);
              rollbackNote = ` (Peringatan: pembersihan file kompensasi gagal: ${rmErr.message})`;
            }
          }
        }
        showNotice(statusBox, "error", `${err.message || "Upload laporan gagal."}${rollbackNote}`);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  /* ==========================================================================
     BOOTSTRAP DASHBOARD
     ========================================================================== */
  async function bootstrap() {
    if (!window.BalmonSupabase || !window.BalmonSupabase.isConfigured()) {
      window.location.replace("login.html");
      return;
    }

    let adminAuth = null;
    try {
      adminAuth = await window.BalmonSupabase.verifyActiveAdminSession();
    } catch (err) {
      document.body.classList.remove("is-auth-checking");
      showNotice(
        document.getElementById("admin-global-notice"),
        "error",
        err?.message || "Gagal memverifikasi sesi dengan Supabase."
      );
      return;
    }

    if (!adminAuth) {
      window.location.replace("login.html");
      return;
    }

    currentAdmin = adminAuth.profile;

    // Pantau sesi kedaluwarsa secara real-time
    window.BalmonSupabase.onSessionExpired(() => {
      window.location.replace("login.html?expired=1");
    });

    document.body.classList.remove("is-auth-checking");

    const userLabel = document.getElementById("admin-user-label");
    if (userLabel && currentAdmin) {
      const roleTag = currentAdmin.role === "super_admin" ? "Administrator" : "Pengelola";
      userLabel.textContent = `${currentAdmin.display_name || currentAdmin.username} (${roleTag})`;
    }

    const sidebarRoleLabel = document.getElementById("admin-sidebar-role-label");
    if (sidebarRoleLabel) {
      sidebarRoleLabel.textContent = currentAdmin.role === "super_admin" ? "Administrator (Super Admin)" : "Pengelola Konten & Dokumen";
    }

    // RBAC UI: Menu Manajemen Pengguna hanya tampil untuk super_admin
    const usersNavBtn = document.getElementById("nav-users-btn");
    if (usersNavBtn) {
      usersNavBtn.hidden = currentAdmin.role !== "super_admin";
    }

    bindAddForm();
    bindSettingsForms();

    // Mobile sidebar controls
    document.getElementById("admin-sidebar-toggle")?.addEventListener("click", () => {
      const sidebar = document.getElementById("admin-sidebar");
      setMobileSidebarOpen(!sidebar?.classList.contains("is-open"));
    });
    document.getElementById("admin-sidebar-backdrop")?.addEventListener("click", () => setMobileSidebarOpen(false));

    document.querySelectorAll("[data-admin-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.getAttribute("data-admin-view")));
    });
    document.querySelectorAll("[data-jump-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.getAttribute("data-jump-view")));
    });

    // Filters & sorting listeners
    document.getElementById("manage-search-input")?.addEventListener("input", () => { pageState.reports = 1; renderManageTable(); });
    document.getElementById("manage-year-filter")?.addEventListener("change", () => { pageState.reports = 1; renderManageTable(); });
    document.getElementById("manage-category-filter")?.addEventListener("change", () => { pageState.reports = 1; renderManageTable(); });
    document.getElementById("manage-status-filter")?.addEventListener("change", () => { pageState.reports = 1; renderManageTable(); });
    document.getElementById("manage-sort-select")?.addEventListener("change", () => { pageState.reports = 1; renderManageTable(); });

    document.getElementById("complaints-search-input")?.addEventListener("input", () => { pageState.complaints = 1; renderComplaintsTable(); });
    document.getElementById("complaints-status-filter")?.addEventListener("change", () => { pageState.complaints = 1; renderComplaintsTable(); });
    document.getElementById("complaints-topic-filter")?.addEventListener("change", () => { pageState.complaints = 1; renderComplaintsTable(); });
    document.getElementById("complaints-sort-select")?.addEventListener("change", () => { pageState.complaints = 1; renderComplaintsTable(); });

    document.querySelectorAll("[data-content-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeContentTab = btn.getAttribute("data-content-tab") || "galeri";
        pageState.content = 1;
        renderContentTable();
      });
    });
    document.getElementById("content-search-input")?.addEventListener("input", () => { pageState.content = 1; renderContentTable(); });
    document.getElementById("content-status-filter")?.addEventListener("change", () => { pageState.content = 1; renderContentTable(); });
    document.getElementById("content-sort-select")?.addEventListener("change", () => { pageState.content = 1; renderContentTable(); });
    document.getElementById("content-add-btn")?.addEventListener("click", () => openContentFormModal(null));

    document.getElementById("users-search-input")?.addEventListener("input", renderUsersTable);
    document.getElementById("users-role-filter")?.addEventListener("change", renderUsersTable);
    document.getElementById("users-status-filter")?.addEventListener("change", renderUsersTable);
    document.getElementById("users-add-btn")?.addEventListener("click", () => openUserFormModal(null));

    document.getElementById("audit-search-input")?.addEventListener("input", () => { pageState.audit = 1; renderAuditLogsTable(); });
    document.getElementById("audit-action-filter")?.addEventListener("change", () => { pageState.audit = 1; renderAuditLogsTable(); });
    document.getElementById("audit-target-filter")?.addEventListener("change", () => { pageState.audit = 1; renderAuditLogsTable(); });

    document.getElementById("refresh-audit-btn")?.addEventListener("click", refreshAllData);
    document.getElementById("refresh-complaints-btn")?.addEventListener("click", refreshAllData);
    document.getElementById("admin-global-refresh-btn")?.addEventListener("click", refreshAllData);

    // Event delegation on .admin-main
    document.querySelector(".admin-main")?.addEventListener("click", (e) => {
      const detailBtn = e.target.closest("[data-detail-report]");
      if (detailBtn) {
        const rep = allReports.find((r) => r.id === detailBtn.getAttribute("data-detail-report"));
        if (rep) openDetailReportModal(rep);
        return;
      }
      const toggleStatusBtn = e.target.closest("[data-toggle-report-status]");
      if (toggleStatusBtn) {
        const rep = allReports.find((r) => r.id === toggleStatusBtn.getAttribute("data-toggle-report-status"));
        if (rep) toggleReportStatus(rep);
        return;
      }
      const regenCoverBtn = e.target.closest("[data-regen-cover]");
      if (regenCoverBtn) {
        const rep = allReports.find((r) => r.id === regenCoverBtn.getAttribute("data-regen-cover"));
        if (rep) regenerateReportCover(rep);
        return;
      }
      const viewBtn = e.target.closest("[data-admin-view-pdf]");
      if (viewBtn) {
        openReportFileAsAdmin(viewBtn.getAttribute("data-admin-view-pdf"), false);
        return;
      }
      const dlBtn = e.target.closest("[data-admin-dl-pdf]");
      if (dlBtn) {
        openReportFileAsAdmin(dlBtn.getAttribute("data-admin-dl-pdf"), true);
        return;
      }
      const editBtn = e.target.closest("[data-edit-report]");
      if (editBtn) {
        const rep = allReports.find((r) => r.id === editBtn.getAttribute("data-edit-report"));
        if (rep) openEditReportModal(rep);
        return;
      }
      const delBtn = e.target.closest("[data-delete-report]");
      if (delBtn) {
        const rep = allReports.find((r) => r.id === delBtn.getAttribute("data-delete-report"));
        if (rep) openDeleteConfirmModal(rep);
        return;
      }

      const compManageBtn = e.target.closest("[data-manage-complaint]");
      if (compManageBtn) {
        const comp = allComplaints.find((c) => String(c.id) === compManageBtn.getAttribute("data-manage-complaint"));
        if (comp) openComplaintDetailModal(comp);
        return;
      }
      const compDelBtn = e.target.closest("[data-delete-complaint]");
      if (compDelBtn) {
        const comp = allComplaints.find((c) => String(c.id) === compDelBtn.getAttribute("data-delete-complaint"));
        if (comp) openDeleteComplaintModal(comp);
        return;
      }

      const editCntBtn = e.target.closest("[data-edit-content]");
      if (editCntBtn) {
        const item = getContentDataset().find((x) => x.id === editCntBtn.getAttribute("data-edit-content"));
        if (item) openContentFormModal(item);
        return;
      }
      const delCntBtn = e.target.closest("[data-delete-content]");
      if (delCntBtn) {
        const item = getContentDataset().find((x) => x.id === delCntBtn.getAttribute("data-delete-content"));
        if (item) openDeleteContentModal(item);
        return;
      }

      const editUsrBtn = e.target.closest("[data-edit-user]");
      if (editUsrBtn) {
        const usr = allUsers.find((u) => u.id === editUsrBtn.getAttribute("data-edit-user"));
        if (usr) openUserFormModal(usr);
        return;
      }
      const delUsrBtn = e.target.closest("[data-delete-user]");
      if (delUsrBtn) {
        const usr = allUsers.find((u) => u.id === delUsrBtn.getAttribute("data-delete-user"));
        if (usr) openDeleteUserModal(usr);
      }
    });

    document.getElementById("admin-modal-close")?.addEventListener("click", closeModal);
    document.getElementById("admin-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "admin-modal") closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal();
        setMobileSidebarOpen(false);
      }
    });

    document.getElementById("admin-logout-btn")?.addEventListener("click", async () => {
      const client = window.BalmonSupabase.getClient();
      try {
        await client.rpc("record_admin_auth_event", { p_action: "LOGOUT" });
      } catch (_) {}
      try {
        await client.auth.signOut();
      } catch (_) {}
      window.location.replace("login.html");
    });

    try {
      await refreshAllData();
    } catch (err) {
      showNotice(
        document.getElementById("admin-global-notice"),
        "error",
        `Sebagian data dashboard gagal dimuat dari Supabase: ${err?.message || "Kesalahan tidak diketahui."}`
      );
    }

    // Aktifkan sinkronisasi Realtime untuk seluruh modul dashboard (satu channel, debounced)
    try {
      const client = window.BalmonSupabase.getClient();
      if (client && typeof client.channel === "function" && !window.__balmonAdminRealtimeChannel) {
        let rtTimer = null;
        const scheduleRefresh = () => {
          if (rtTimer) clearTimeout(rtTimer);
          rtTimer = setTimeout(() => {
            refreshAllData().catch(() => {});
          }, 450);
        };
        window.__balmonAdminRealtimeChannel = client
          .channel("admin-dashboard-realtime")
          .on("postgres_changes", { event: "*", schema: "public", table: "laporan_kinerja" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "pengaduan" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "konten_berita" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "galeri_kegiatan" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "regulasi_dokumen" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "faq_layanan" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "pengaturan_situs" }, scheduleRefresh)
          .subscribe();
      }
    } catch (_) {}
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
