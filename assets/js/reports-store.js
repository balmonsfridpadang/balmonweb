/* ==========================================================================
   LAPORAN KINERJA PUBLIC STORE (READ-ONLY)
   - Mengambil daftar laporan resmi berstatus published dari Supabase (atau /api/reports lokal)
   - Pengunjung publik hanya dapat melihat cover, pratinjau PDF, & mengunduh PDF
   ========================================================================== */

(function () {
  "use strict";

  let lastFetchError = "";

  function getLastError() {
    return lastFetchError;
  }

  function formatBytes(bytes) {
    if (!bytes || isNaN(bytes)) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatIndoDate(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }

  function getApiEndpoint() {
    const cfg = window.BALMON_DATA?.siteConfig?.reportsApiConfig;
    return cfg?.endpoint || "/api/reports";
  }

  function sortReportsNewest(list) {
    return [...list].sort((a, b) => {
      const yearDiff = Number(b.year || 0) - Number(a.year || 0);
      if (yearDiff !== 0) return yearDiff;
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
  }

  function deduplicateReports(items) {
    const seenIds = new Set();
    const seenTitleYear = new Set();
    const unique = [];

    for (const item of items) {
      const idKey = String(item.id || "");
      const tyKey = `${String(item.title || "").trim().toLowerCase()}::${item.year || ""}`;
      if ((idKey && seenIds.has(idKey)) || seenTitleYear.has(tyKey)) {
        continue;
      }
      if (idKey) seenIds.add(idKey);
      seenTitleYear.add(tyKey);
      unique.push(item);
    }
    return unique;
  }

  async function mapSupabaseReport(row) {
    const sb = window.BalmonSupabase;
    const urls = await sb.resolvePublicReportUrls(row);
    const hasCover = Boolean(urls.coverUrl) && !row.cover_fallback;

    return {
      id: row.id,
      title: row.judul_laporan,
      year: String(row.tahun_laporan || ""),
      periode: row.periode || "Tahunan",
      category: row.kategori || "Laporan Kinerja",
      summary: row.deskripsi || "",
      originalFilename: row.nama_file_asli || `${row.judul_laporan || "laporan-kinerja"}.pdf`,
      mimeType: row.mime_type || "application/pdf",
      cover: hasCover ? urls.coverUrl : "",
      coverAspectRatio: row.cover_aspect_ratio || "3 / 4",
      coverFallback: !hasCover,
      pdfUrl: urls.pdfUrl || "",
      downloadUrl: urls.downloadUrl || urls.pdfUrl || "",
      sizeBytes: Number(row.ukuran_file || 0),
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
      isServerReport: true
    };
  }

  async function fetchSupabaseReports() {
    const sb = window.BalmonSupabase;
    const client = sb.getClient();
    if (!client) return [];

    let { data, error } = await client
      .from("publikasi_laporan")
      .select("*")
      .order("tahun_laporan", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      const fallbackRes = await client
        .from("laporan_kinerja")
        .select("id, judul_laporan, tahun_laporan, periode, kategori, deskripsi, nama_file_asli, storage_bucket, storage_path, file_url, cover_storage_path, cover_aspect_ratio, cover_fallback, mime_type, ukuran_file, status_publikasi, created_at, updated_at")
        .eq("status_publikasi", "published")
        .order("tahun_laporan", { ascending: false })
        .order("created_at", { ascending: false });
      data = fallbackRes.data;
      error = fallbackRes.error;
    }

    if (error) {
      lastFetchError = "Gagal memuat data Laporan Kinerja dari server database.";
      return [];
    }
    lastFetchError = "";
    if (!Array.isArray(data)) return [];
    return Promise.all(data.map(mapSupabaseReport));
  }

  async function fetchServerReports() {
    lastFetchError = "";
    if (window.BalmonSupabase && window.BalmonSupabase.isConfigured()) {
      try {
        return await fetchSupabaseReports();
      } catch (_) {
        lastFetchError = "Tidak dapat terhubung ke layanan database Supabase.";
        return [];
      }
    }

    if (!window.location.protocol.startsWith("http")) return [];
    try {
      const res = await fetch(getApiEndpoint(), {
        method: "GET",
        headers: { Accept: "application/json" }
      });
      if (!res.ok) return [];
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) return [];
      const data = await res.json();
      return Array.isArray(data.reports) ? data.reports : [];
    } catch (_) {
      return [];
    }
  }

  async function getAllReports() {
    const serverReports = await fetchServerReports();
    return sortReportsNewest(deduplicateReports(serverReports));
  }

  async function downloadReportBlob(url, filename) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (!blob || blob.size === 0) throw new Error("File kosong.");
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
    } catch (_) {
      const a = document.createElement("a");
      a.href = url;
      a.rel = "noopener noreferrer";
      a.target = "_blank";
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }

  function openPdfViewerModal(report) {
    const pdfUrl = report.pdfUrl || "";
    const downloadUrl = report.downloadUrl || pdfUrl;
    const isPdf = report.mimeType === "application/pdf" || String(report.originalFilename || "").toLowerCase().endsWith(".pdf");
    const safeName = report.originalFilename || `${report.title || "laporan-kinerja"}.pdf`;

    if (typeof window.openBalmonModal !== "function") {
      window.open(pdfUrl, "_blank", "noopener,noreferrer");
      return;
    }

    const metaLine = [
      report.year ? `Tahun ${report.year}` : "",
      report.periode || "",
      report.category || "",
      formatBytes(report.sizeBytes)
    ].filter(Boolean).join(" • ");

    window.openBalmonModal(
      report.title || "Pratinjau Dokumen",
      `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.65rem;margin-bottom:0.85rem;">
          <span style="font-size:0.82rem;color:var(--text-muted);">${window.escapeHtml(metaLine)}</span>
          <div style="display:flex;gap:0.5rem;">
            <a class="btn btn--sm btn--outline" href="${window.escapeHtml(pdfUrl)}" target="_blank" rel="noopener noreferrer">Buka Tab Baru</a>
            <button type="button" class="btn btn--sm btn--primary" id="modal-pdf-dl-btn">Unduh</button>
          </div>
        </div>
        <div id="modal-pdf-viewer-host">
          ${
            isPdf
              ? `<iframe class="pdf-viewer-frame" src="${window.escapeHtml(pdfUrl)}#view=FitH" title="Pratinjau ${window.escapeHtml(report.title)}"></iframe>`
              : `<div class="empty-state">Pratinjau langsung hanya tersedia untuk dokumen PDF. Silakan gunakan tombol <strong>Unduh</strong> untuk membuka dokumen (${window.escapeHtml(safeName)}).</div>`
          }
        </div>
      `
    );

    const dlBtn = document.getElementById("modal-pdf-dl-btn");
    if (dlBtn) {
      dlBtn.addEventListener("click", () => downloadReportBlob(downloadUrl, safeName));
    }

    if (isPdf && pdfUrl) {
      fetch(pdfUrl, { method: "HEAD" })
        .then((res) => {
          if (!res.ok) {
            const host = document.getElementById("modal-pdf-viewer-host");
            if (host) {
              host.innerHTML = `<div class="empty-state">File PDF tidak ditemukan di Supabase Storage (HTTP ${res.status}). Hubungi administrator instansi.</div>`;
            }
          }
        })
        .catch(() => {});
    }
  }

  function openReportDocument(report, actionType) {
    if (!report) return;
    const pdfUrl = report.pdfUrl || "";
    const downloadUrl =
      report.downloadUrl ||
      (pdfUrl ? `${pdfUrl}${pdfUrl.includes("?") ? "&" : "?"}disposition=attachment` : "");
    if (!pdfUrl) {
      window.handleDocumentAction(report.title, "", actionType);
      return;
    }

    if (actionType === "download") {
      const safeName = report.originalFilename || `${report.title.replace(/[^a-z0-9-_]+/gi, "_")}.pdf`;
      downloadReportBlob(downloadUrl, safeName);
      return;
    }

    openPdfViewerModal(report);
  }

  function renderLoadingSkeletons(count = 3) {
    return Array.from({ length: count })
      .map(
        () => `
        <div class="report-skeleton-card" aria-hidden="true">
          <div class="report-skeleton-box" style="height:250px;"></div>
          <div style="padding:1.15rem 1.25rem;display:grid;gap:0.6rem;">
            <div class="report-skeleton-box" style="height:18px;width:45%;border-radius:999px;"></div>
            <div class="report-skeleton-box" style="height:20px;width:90%;border-radius:6px;"></div>
            <div class="report-skeleton-box" style="height:14px;width:70%;border-radius:6px;"></div>
            <div style="display:flex;gap:0.5rem;margin-top:0.35rem;">
              <div class="report-skeleton-box" style="height:34px;width:96px;border-radius:8px;"></div>
              <div class="report-skeleton-box" style="height:34px;width:96px;border-radius:8px;"></div>
            </div>
          </div>
        </div>`
      )
      .join("");
  }

  function subscribeReportsChanges(onChange) {
    try {
      const sb = window.BalmonSupabase;
      const client = sb && sb.isConfigured() ? sb.getClient() : null;
      if (!client || typeof client.channel !== "function") return null;

      const channel = client
        .channel("public-laporan-kinerja-changes")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "laporan_kinerja" },
          () => {
            if (typeof onChange === "function") onChange();
          }
        )
        .subscribe();

      return channel;
    } catch (_) {
      return null;
    }
  }

  function renderReportCardHtml(r) {
    const extLabel = (String(r.originalFilename || "").split(".").pop() || "PDF").toUpperCase();
    const fallbackMarkup = `
      <div class="report-card__cover-fallback" aria-label="Dokumen ${window.escapeHtml(extLabel)} ${window.escapeHtml(r.title)}">
        <img class="report-card__fallback-logo" src="assets/images/logo/logo-balmon.png" alt="Logo Balmon Padang" loading="lazy" />
        <div class="report-card__fallback-info">
          <span class="report-card__fallback-type">${window.escapeHtml(extLabel)}${r.year ? ` • ${window.escapeHtml(r.year)}` : ""}</span>
          <span class="report-card__fallback-title">${window.escapeHtml(r.title)}</span>
        </div>
      </div>`;

    const coverHtml =
      r.cover && !r.coverFallback
        ? `<img src="${window.escapeHtml(r.cover)}" alt="Cover ${window.escapeHtml(r.title)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
           <div class="report-card__cover-fallback" style="display:none;" aria-label="Dokumen ${window.escapeHtml(extLabel)} ${window.escapeHtml(r.title)}">
             <img class="report-card__fallback-logo" src="assets/images/logo/logo-balmon.png" alt="Logo Balmon Padang" loading="lazy" />
             <div class="report-card__fallback-info">
               <span class="report-card__fallback-type">${window.escapeHtml(extLabel)}${r.year ? ` • ${window.escapeHtml(r.year)}` : ""}</span>
               <span class="report-card__fallback-title">${window.escapeHtml(r.title)}</span>
             </div>
           </div>`
        : fallbackMarkup;

    const summaryHtml = r.summary ? `<p class="report-card__meta">${window.escapeHtml(r.summary)}</p>` : "";
    const sizeLabel = formatBytes(r.sizeBytes);
    const dateLabel = formatIndoDate(r.updatedAt || r.createdAt);
    const metaParts = [dateLabel ? `Diunggah ${dateLabel}` : "", sizeLabel ? `${sizeLabel}` : ""].filter(Boolean);

    return `
      <article class="report-card" data-report-id="${window.escapeHtml(r.id)}">
        <div class="report-card__cover">
          ${coverHtml}
        </div>
        <div class="report-card__content">
          <div class="report-card__badges">
            <span class="badge badge--gold">Tahun ${window.escapeHtml(r.year)}</span>
            ${r.periode ? `<span class="badge badge--navy">${window.escapeHtml(r.periode)}</span>` : ""}
            ${r.category ? `<span class="badge badge--blue">${window.escapeHtml(r.category)}</span>` : ""}
          </div>
          <h3 class="report-card__title">${window.escapeHtml(r.title)}</h3>
          ${summaryHtml}
          ${metaParts.length ? `<div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:0.65rem;">${window.escapeHtml(metaParts.join(" • "))}</div>` : ""}
          <div class="report-card__actions">
            <button type="button" class="btn btn--sm btn--outline" data-doc-kind="laporan" data-doc-action="view" data-doc-id="${window.escapeHtml(r.id)}">
              ${window.getBalmonIcon("eye")}<span>Lihat Dokumen</span>
            </button>
            <button type="button" class="btn btn--sm btn--primary" data-doc-kind="laporan" data-doc-action="download" data-doc-id="${window.escapeHtml(r.id)}">
              ${window.getBalmonIcon("download")}<span>Unduh Dokumen</span>
            </button>
          </div>
        </div>
      </article>`;
  }

  window.BalmonReportsStore = {
    getAllReports,
    getLastError,
    openReportDocument,
    renderReportCardHtml,
    renderLoadingSkeletons,
    subscribeReportsChanges
  };
})();
