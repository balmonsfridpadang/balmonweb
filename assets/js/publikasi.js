/* ==========================================================================
   PUBLIKASI (READ-ONLY PUBLIK) & BERITA DETAIL SCRIPT
   - Mengambil Laporan Kinerja, Galeri, Regulasi, dan Berita dari Supabase
   - Tetap menjaga integrasi resmi Instagram @balmonsfrid_padang
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.BALMON_DATA || {};

  function formatIndoDate(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }

  async function loadPublishedNewsList() {
    if (window.BalmonSupabase && window.BalmonSupabase.isConfigured()) {
      const rows = await window.BalmonSupabase.fetchPublishedContent("konten_berita", [
        { col: "tanggal_publikasi", asc: false },
        { col: "created_at", asc: false }
      ]);
      if (Array.isArray(rows)) {
        return rows.map((n) => ({
          id: n.id,
          title: n.judul,
          category: n.kategori || "Informasi Resmi",
          dateLabel: formatIndoDate(n.tanggal_publikasi || n.created_at),
          author: n.penulis || "Humas Balmon Padang",
          excerpt: n.ringkasan || "",
          image: window.BalmonSupabase.getPublicMediaUrl(n.gambar_storage_path || n.gambar_url || "assets/images/berita/berita-1.svg"),
          content: String(n.isi_konten || "")
            .split(/\r?\n\r?\n/)
            .map((p) => p.trim())
            .filter(Boolean)
        }));
      }
    }
    return DATA.news || [];
  }

  function initPublikasiHub() {
    const contentHost = document.getElementById("publikasi-content-host");
    if (!contentHost) return;

    const tabBtns = document.querySelectorAll("[data-pub-tab]");
    const filterControls = document.getElementById("pub-filter-controls");
    const searchInput = document.getElementById("pub-search-input");
    const categorySelect = document.getElementById("pub-category-select");
    const yearSelect = document.getElementById("pub-year-select");
    const beritaElfsightPanel = document.getElementById("pub-berita-elfsight-panel");

    const params = new URLSearchParams(window.location.search);
    let activeTab = params.get("tab") || "berita";
    const validTabs = ["berita", "galeri", "laporan", "regulasi"];
    if (!validTabs.includes(activeTab)) activeTab = "berita";

    const sbConfigured = Boolean(window.BalmonSupabase && window.BalmonSupabase.isConfigured());
    let cachedReports = [];
    let cachedGallery = sbConfigured ? [] : (DATA.gallery || []);
    let cachedRegulations = sbConfigured ? [] : (DATA.regulations || []);
    let cachedNews = sbConfigured ? [] : (DATA.news || []);
    let cmsLoadError = "";

    async function refreshReportsCache() {
      if (window.BalmonReportsStore) {
        cachedReports = await window.BalmonReportsStore.getAllReports();
      } else {
        cachedReports = sbConfigured ? [] : (DATA.reports || []);
      }
      return cachedReports;
    }

    async function refreshCmsCache() {
      if (!sbConfigured) return;
      cmsLoadError = "";
      const [galRows, regRows] = await Promise.all([
        window.BalmonSupabase.fetchPublishedContent("galeri_kegiatan", [
          { col: "urutan", asc: true },
          { col: "tahun", asc: false },
          { col: "created_at", asc: false }
        ]),
        window.BalmonSupabase.fetchPublishedContent("regulasi_dokumen", [
          { col: "urutan", asc: true },
          { col: "tahun", asc: false }
        ])
      ]);

      if (galRows === null) {
        cachedGallery = DATA.gallery || [];
      } else {
        cachedGallery = galRows.map((g) => ({
          id: g.id,
          title: g.judul,
          category: g.kategori,
          year: String(g.tahun),
          image: window.BalmonSupabase.getPublicMediaUrl(g.gambar_storage_path || g.gambar_url || "assets/images/tentang/kegiatan-kantor.svg"),
          caption: g.deskripsi || ""
        }));
      }

      if (regRows === null) {
        cachedRegulations = DATA.regulations || [];
      } else {
        cachedRegulations = regRows.map((r) => ({
          id: r.id,
          title: r.judul,
          category: r.kategori,
          year: String(r.tahun),
          summary: r.ringkasan || "",
          pdfUrl: r.tautan_dokumen || ""
        }));
      }

      // Berita & Informasi dikelola eksklusif melalui feed Instagram @balmonsfrid_padang
      cachedNews = [];
    }

    function getItemsForTab(tab) {
      if (tab === "berita") return cachedNews;
      if (tab === "galeri") return cachedGallery;
      if (tab === "laporan") return cachedReports;
      if (tab === "regulasi") return cachedRegulations;
      return [];
    }

    function populateFilters() {
      if (filterControls) {
        filterControls.style.display = activeTab === "berita" && !cachedNews.length ? "none" : "grid";
      }
      if (activeTab === "berita" && !cachedNews.length) return;

      const items = getItemsForTab(activeTab);
      const categories = [...new Set(items.map((i) => i.category).filter(Boolean))];
      const years = [...new Set(items.map((i) => String(i.year || "")).filter(Boolean))].sort((a, b) =>
        b.localeCompare(a)
      );

      if (categorySelect) {
        categorySelect.innerHTML =
          '<option value="">Semua Kategori</option>' +
          categories.map((c) => `<option value="${window.escapeHtml(c)}">${window.escapeHtml(c)}</option>`).join("");
      }

      if (yearSelect) {
        yearSelect.innerHTML =
          '<option value="">Semua Tahun</option>' +
          years.map((y) => `<option value="${window.escapeHtml(y)}">${window.escapeHtml(y)}</option>`).join("");
      }
    }

    function renderTabContent() {
      tabBtns.forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-pub-tab") === activeTab);
      });

      const q = (searchInput ? searchInput.value : "").trim().toLowerCase();
      const cat = categorySelect ? categorySelect.value : "";
      const yr = yearSelect ? yearSelect.value : "";

      if (activeTab === "berita") {
        if (beritaElfsightPanel) beritaElfsightPanel.hidden = false;
        window.dispatchEvent(new Event("resize"));
        window.dispatchEvent(new Event("scroll"));

        if (!cachedNews.length) {
          contentHost.hidden = true;
          contentHost.innerHTML = "";
          return;
        }

        const filteredNews = cachedNews.filter((item) => {
          const textBlob = `${item.title || ""} ${item.excerpt || ""}`.toLowerCase();
          const matchQ = !q || textBlob.includes(q);
          const matchCat = !cat || item.category === cat;
          return matchQ && matchCat;
        });

        contentHost.hidden = false;
        contentHost.innerHTML = `
          <div style="margin-top:2rem;">
            <h2 style="font-size:1.35rem;margin-bottom:1rem;">Artikel &amp; Pengumuman Resmi</h2>
            ${
              filteredNews.length
                ? `<div class="news-grid">${filteredNews
                    .map(
                      (n) => `
                      <article class="news-card">
                        <a class="news-card__thumb" href="berita-detail.html?id=${encodeURIComponent(n.id)}">
                          <img src="${window.escapeHtml(n.image)}" alt="${window.escapeHtml(n.title)}" loading="lazy" />
                        </a>
                        <div class="news-card__body">
                          <div class="news-card__meta">
                            <span class="badge badge--blue">${window.escapeHtml(n.category)}</span>
                            <span>${window.escapeHtml(n.dateLabel)}</span>
                          </div>
                          <h3 class="news-card__title">
                            <a href="berita-detail.html?id=${encodeURIComponent(n.id)}">${window.escapeHtml(n.title)}</a>
                          </h3>
                          <p class="news-card__excerpt">${window.escapeHtml(n.excerpt)}</p>
                          <a class="service-card__link" href="berita-detail.html?id=${encodeURIComponent(n.id)}">
                            <span>Baca Selengkapnya</span>
                            ${window.getBalmonIcon("arrowRight")}
                          </a>
                        </div>
                      </article>`
                    )
                    .join("")}</div>`
                : `<div class="empty-state">Tidak ada artikel berita yang sesuai dengan pencarian saat ini.</div>`
            }
          </div>`;
        return;
      }

      if (beritaElfsightPanel) beritaElfsightPanel.hidden = true;
      contentHost.hidden = false;

      const items = getItemsForTab(activeTab).filter((item) => {
        const textBlob = `${item.title || ""} ${item.excerpt || ""} ${item.summary || ""} ${item.caption || ""}`.toLowerCase();
        const matchQ = !q || textBlob.includes(q);
        const matchCat = !cat || item.category === cat;
        const matchYr = !yr || String(item.year) === yr;
        return matchQ && matchCat && matchYr;
      });

      if (!items.length) {
        const storeErr = activeTab === "laporan" && window.BalmonReportsStore?.getLastError ? window.BalmonReportsStore.getLastError() : "";
        const emptyMsg =
          activeTab === "laporan" && storeErr
            ? storeErr
            : activeTab !== "laporan" && cmsLoadError
              ? cmsLoadError
              : activeTab === "laporan" && !cachedReports.length
                ? "Belum ada dokumen laporan kinerja yang dipublikasikan."
                : activeTab === "galeri" && !cachedGallery.length
                  ? "Belum ada foto galeri kegiatan yang dipublikasikan."
                  : activeTab === "regulasi" && !cachedRegulations.length
                    ? "Belum ada dokumen regulasi yang dipublikasikan."
                    : "Tidak ada publikasi yang sesuai dengan filter pencarian saat ini.";
        contentHost.innerHTML = `<div class="empty-state">${window.escapeHtml(emptyMsg)}</div>`;
        return;
      }

      if (activeTab === "galeri") {
        contentHost.innerHTML = `<div class="gallery-grid">${items
          .map(
            (g) => `
            <figure class="gallery-item" tabindex="0" role="button" data-gallery-id="${window.escapeHtml(g.id)}" aria-label="Lihat foto: ${window.escapeHtml(g.title)}">
              <img src="${window.escapeHtml(g.image)}" alt="${window.escapeHtml(g.title)}" loading="lazy" onerror="this.onerror=null;this.src='assets/images/tentang/kegiatan-kantor.svg';" />
            </figure>`
          )
          .join("")}</div>`;
      } else if (activeTab === "laporan") {
        contentHost.innerHTML = `<div class="reports-grid">${items
          .map((r) => window.BalmonReportsStore.renderReportCardHtml(r))
          .join("")}</div>`;
      } else if (activeTab === "regulasi") {
        contentHost.innerHTML = `
          <div class="regulasi-card">
            <div class="regulasi-card__head">
              <div>
                <h2 style="font-size:1.25rem;margin-bottom:0.25rem;">Daftar Peraturan Perundang-Undangan Terkait</h2>
                <p style="font-size:0.88rem;color:var(--text-muted);margin:0;">
                  Landasan hukum pelaksanaan tugas dan fungsi pengawasan, pengendalian spektrum frekuensi radio, serta infrastruktur digital Balai Monitor SFRID Kelas II Padang.
                </p>
              </div>
              <a class="btn btn--sm btn--outline" href="https://jdih.komdigi.go.id/" target="_blank" rel="noopener noreferrer">
                ${window.getBalmonIcon("externalLink")}<span>Portal JDIH Komdigi</span>
              </a>
            </div>
            <div class="regulasi-table-wrap">
              <table class="regulasi-table">
                <thead>
                  <tr>
                    <th class="regulasi-col-no">No</th>
                    <th class="regulasi-col-title">Peraturan Terkait</th>
                    <th class="regulasi-col-mandate">Amanat Peraturan yang Terkait</th>
                  </tr>
                </thead>
                <tbody>
                  ${items
                    .map(
                      (reg, idx) => `
                      <tr>
                        <td class="regulasi-col-no" data-label="No">${idx + 1}</td>
                        <td class="regulasi-col-title" data-label="Peraturan Terkait">
                          <div class="regulasi-title-text">${window.escapeHtml(reg.title)}</div>
                          <div class="regulasi-meta-row">
                            <span class="badge badge--blue">${window.escapeHtml(reg.category)}</span>
                            ${reg.year ? `<span class="badge badge--gold">Tahun ${window.escapeHtml(reg.year)}</span>` : ""}
                            ${
                              reg.pdfUrl
                                ? `<a class="regulasi-jdih-link" href="${window.escapeHtml(reg.pdfUrl)}" target="_blank" rel="noopener noreferrer">Sumber Resmi</a>`
                                : ""
                            }
                          </div>
                        </td>
                        <td class="regulasi-col-mandate" data-label="Amanat Peraturan yang Terkait">
                          <p class="regulasi-mandate-text">${window.escapeHtml(reg.summary)}</p>
                        </td>
                      </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>`;
      }
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", async () => {
        activeTab = btn.getAttribute("data-pub-tab");
        if (searchInput) searchInput.value = "";
        if (activeTab === "laporan") {
          await refreshReportsCache();
        }
        populateFilters();
        renderTabContent();
        const url = new URL(window.location.href);
        url.searchParams.set("tab", activeTab);
        window.history.replaceState({}, "", url.toString());
      });
    });

    if (searchInput) searchInput.addEventListener("input", renderTabContent);
    if (categorySelect) categorySelect.addEventListener("change", renderTabContent);
    if (yearSelect) yearSelect.addEventListener("change", renderTabContent);

    contentHost.addEventListener("click", (e) => {
      const galleryCard = e.target.closest("[data-gallery-id]");
      if (galleryCard) {
        const found = cachedGallery.find((g) => g.id === galleryCard.getAttribute("data-gallery-id"));
        window.openGalleryLightbox(found);
        return;
      }

      const docBtn = e.target.closest("[data-doc-action]");
      if (docBtn) {
        const kind = docBtn.getAttribute("data-doc-kind");
        const docId = docBtn.getAttribute("data-doc-id");
        if (kind === "laporan") {
          const doc = cachedReports.find((item) => item.id === docId);
          if (doc && window.BalmonReportsStore) {
            window.BalmonReportsStore.openReportDocument(doc, docBtn.getAttribute("data-doc-action"));
          }
          return;
        }
        const doc = cachedRegulations.find((item) => item.id === docId);
        if (doc) window.handleDocumentAction(doc.title, doc.pdfUrl, docBtn.getAttribute("data-doc-action"));
      }
    });

    (async () => {
      if (activeTab === "laporan") {
        if (beritaElfsightPanel) beritaElfsightPanel.hidden = true;
        contentHost.hidden = false;
        if (window.BalmonReportsStore?.renderLoadingSkeletons) {
          contentHost.innerHTML = `<div class="reports-grid">${window.BalmonReportsStore.renderLoadingSkeletons(3)}</div>`;
        } else {
          contentHost.innerHTML = `<div class="empty-state">Memuat daftar Laporan Kinerja...</div>`;
        }
      } else if (activeTab !== "berita") {
        if (beritaElfsightPanel) beritaElfsightPanel.hidden = true;
        contentHost.hidden = false;
        contentHost.innerHTML = `<div class="empty-state">Memuat data ${window.escapeHtml(activeTab)}...</div>`;
      }
      await Promise.all([refreshReportsCache(), refreshCmsCache()]);
      populateFilters();
      renderTabContent();

      if (window.BalmonReportsStore?.subscribeReportsChanges) {
        window.BalmonReportsStore.subscribeReportsChanges(async () => {
          await refreshReportsCache();
          if (activeTab === "laporan") {
            populateFilters();
            renderTabContent();
          }
        });
      }

      if (sbConfigured) {
        try {
          const client = window.BalmonSupabase.getClient();
          if (client && typeof client.channel === "function" && !window.__balmonPublikasiRealtimeChannel) {
            let pubTimer = null;
            const handleCmsChange = () => {
              if (pubTimer) clearTimeout(pubTimer);
              pubTimer = setTimeout(async () => {
                await refreshCmsCache();
                populateFilters();
                renderTabContent();
              }, 350);
            };
            window.__balmonPublikasiRealtimeChannel = client
              .channel("public-publikasi-cms-changes")
              .on("postgres_changes", { event: "*", schema: "public", table: "konten_berita" }, handleCmsChange)
              .on("postgres_changes", { event: "*", schema: "public", table: "galeri_kegiatan" }, handleCmsChange)
              .on("postgres_changes", { event: "*", schema: "public", table: "regulasi_dokumen" }, handleCmsChange)
              .subscribe();
          }
        } catch (_) {}
      }
    })();
  }

  async function initNewsDetail() {
    const articleHost = document.getElementById("article-detail-host");
    const relatedHost = document.getElementById("related-news-host");
    const breadcrumbTitle = document.getElementById("article-breadcrumb-title");
    if (!articleHost) return;

    const news = await loadPublishedNewsList();
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    const article = (id ? news.find((n) => n.id === id) : news[0]) || news[0];
    const igUrl = DATA.siteConfig?.socialMedia?.instagram || "https://www.instagram.com/balmonsfrid_padang/";

    if (!article) {
      articleHost.innerHTML = `
        <div class="info-box">
          <h1 style="font-size:1.5rem;margin-bottom:0.75rem;">Berita &amp; Informasi Resmi</h1>
          <p style="color:var(--text-muted);margin-bottom:1.25rem;">
            Publikasi berita dan informasi kegiatan Balai Monitor SFRID Kelas II Padang terhubung melalui akun Instagram resmi <strong>@balmonsfrid_padang</strong>.
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
            <a class="btn btn--instagram" href="${window.escapeHtml(igUrl)}" target="_blank" rel="noopener noreferrer">
              ${window.getBalmonIcon("instagramOfficial")}
              <span>Lihat Berita di Instagram</span>
            </a>
            <a class="btn btn--outline" href="publikasi.html?tab=berita">Kembali ke Publikasi</a>
          </div>
        </div>`;
      if (relatedHost) {
        relatedHost.innerHTML = `<a class="btn btn--outline btn--sm" href="publikasi.html?tab=laporan">Lihat Laporan Kinerja</a>`;
      }
      return;
    }

    document.title = `${article.title} — Balai Monitor SFRID Kelas II Padang`;
    if (breadcrumbTitle) breadcrumbTitle.textContent = article.title;

    articleHost.innerHTML = `
      <div class="news-card__meta" style="margin-bottom:0.85rem;">
        <span class="badge badge--blue">${window.escapeHtml(article.category)}</span>
        <span>${window.escapeHtml(article.dateLabel)}</span>
        <span>•</span>
        <span>${window.escapeHtml(article.author)}</span>
      </div>
      <h1 style="font-size:clamp(1.5rem, 3vw, 2.2rem);margin-bottom:1.25rem;">${window.escapeHtml(article.title)}</h1>
      <div class="article-cover">
        <img src="${window.escapeHtml(article.image)}" alt="${window.escapeHtml(article.title)}" />
      </div>
      <div class="article-prose">
        ${(article.content || []).map((p) => `<p>${window.escapeHtml(p)}</p>`).join("")}
      </div>
      <div style="margin-top:2rem;padding-top:1.25rem;border-top:1px solid var(--border-color);display:flex;flex-wrap:wrap;gap:0.75rem;justify-content:space-between;align-items:center;">
        <a class="btn btn--outline" href="publikasi.html?tab=berita">Kembali ke Daftar Berita</a>
        <button type="button" class="btn btn--primary" id="copy-article-link">Salin Tautan Artikel</button>
      </div>
    `;

    const copyBtn = document.getElementById("copy-article-link");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(window.location.href).catch(() => {});
        }
        copyBtn.textContent = "Tautan Disalin";
        setTimeout(() => {
          copyBtn.textContent = "Salin Tautan Artikel";
        }, 2000);
      });
    }

    if (relatedHost) {
      const others = news.filter((n) => n.id !== article.id);
      relatedHost.innerHTML = others.length
        ? others
            .map(
              (n) => `
              <a class="search-result-item" href="berita-detail.html?id=${encodeURIComponent(n.id)}">
                <span class="search-result-item__meta">${window.escapeHtml(n.category)} • ${window.escapeHtml(n.dateLabel)}</span>
                <span class="search-result-item__title">${window.escapeHtml(n.title)}</span>
              </a>`
            )
            .join("")
        : `<a class="btn btn--outline btn--sm" href="publikasi.html?tab=laporan">Lihat Laporan Kinerja</a>`;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initPublikasiHub();
    initNewsDetail();
  });
})();
