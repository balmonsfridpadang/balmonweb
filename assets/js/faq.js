/* ==========================================================================
   FAQ (FREQUENTLY ASKED QUESTIONS) — ACCORDION, SEARCH & CATEGORY FILTER
   ========================================================================== */

(function () {
  "use strict";

  const OFFICIAL_REFERENCES = [
    {
      title: "Direktorat Jenderal Infrastruktur Digital (DJID) Komdigi",
      url: "https://infradigital.komdigi.go.id/",
      note: "Referensi resmi kebijakan, layanan spektrum frekuensi radio, dan infrastruktur digital."
    },
    {
      title: "Jaringan Dokumentasi dan Informasi Hukum (JDIH) Komdigi",
      url: "https://jdih.komdigi.go.id/",
      note: "Referensi peraturan perundang-undangan bidang telekomunikasi, ISR, PNBP, dan UPT."
    },
    {
      title: "Portal Resmi e-Licensing IAR & IKRAP",
      url: "https://iar-ikrap.postel.go.id",
      note: "Sistem pendaftaran daring resmi Ujian Negara Amatir Radio (UNAR) dan perizinan amatir radio."
    }
  ];

  async function initFaqMount(mount) {
    if (!mount) return;

    const DATA = window.BALMON_DATA || {};
    const sbConfigured = Boolean(window.BalmonSupabase && window.BalmonSupabase.isConfigured());
    let faqs = sbConfigured ? [] : (DATA.faqs || []);
    let faqLoadError = "";

    if (sbConfigured) {
      mount.innerHTML = `<section class="section faq-section" id="faq"><div class="container"><div class="empty-state">Memuat daftar FAQ...</div></div></section>`;
      const sbFaqs = await window.BalmonSupabase.fetchPublishedContent("faq_layanan", [
        { col: "urutan", asc: true },
        { col: "created_at", asc: true }
      ]);
      if (sbFaqs === null) {
        faqLoadError = "Gagal memuat daftar FAQ dari server. Periksa koneksi internet Anda.";
      } else {
        faqs = sbFaqs.map((f) => ({
          id: f.id,
          category: f.kategori,
          question: f.pertanyaan,
          answer: f.jawaban,
          sources: Array.isArray(f.sumber) ? f.sumber : []
        }));
      }
    }

    const categories = sbConfigured
      ? [...new Set(faqs.map((f) => f.category).filter(Boolean))]
      : [...new Set([...(DATA.faqCategories || []), ...faqs.map((f) => f.category).filter(Boolean)])];

    let activeCategory = "ALL";
    let searchQuery = "";
    const openIds = new Set();

    mount.innerHTML = `
      <section class="section faq-section" id="faq" aria-labelledby="faq-heading">
        <div class="container">
          <div class="section-header section-header--split">
            <div>
              <span class="section-eyebrow">Pusat Bantuan Layanan</span>
              <h2 class="section-title" id="faq-heading">Pertanyaan yang Sering Diajukan (FAQ)</h2>
              <p class="section-subtitle">
                Informasi resmi terkait tugas, perizinan spektrum frekuensi radio, penanganan gangguan, sertifikasi operator, UNAR, dan infrastruktur digital berdasarkan ketentuan DJID Kementerian Komdigi.
              </p>
            </div>
          </div>

          <div class="faq-toolbar">
            <div class="faq-search-wrap">
              ${window.getBalmonIcon("search")}
              <input
                type="search"
                class="faq-search-input"
                id="faq-search-input"
                placeholder="Cari pertanyaan atau kata kunci (mis. UNAR, ISR, gangguan, sertifikasi)..."
                aria-label="Cari pertanyaan FAQ"
              />
            </div>

            <div class="faq-categories" role="tablist" aria-label="Filter Kategori FAQ" id="faq-category-pills">
              <button type="button" class="faq-cat-btn is-active" data-faq-cat="ALL" role="tab" aria-selected="true">
                Semua Kategori
              </button>
              ${categories
                .map(
                  (cat) => `
                  <button type="button" class="faq-cat-btn" data-faq-cat="${window.escapeHtml(cat)}" role="tab" aria-selected="false">
                    ${window.escapeHtml(cat)}
                  </button>`
                )
                .join("")}
            </div>
          </div>

          <div class="faq-list" id="faq-accordion-list"></div>

          <div class="faq-references" aria-label="Sumber Referensi Resmi FAQ">
            <div class="faq-references__header">
              ${window.getBalmonIcon("book-open")}
              <div>
                <h3 class="faq-references__title">Sumber Referensi Resmi FAQ</h3>
                <p class="faq-references__subtitle">
                  Seluruh materi disusun mengacu pada informasi Direktorat Jenderal Infrastruktur Digital (DJID), regulasi resmi, dan kanal pelayanan pemerintah.
                </p>
              </div>
            </div>
            <div class="faq-references__grid">
              ${OFFICIAL_REFERENCES.map(
                (ref) => `
                <a class="faq-ref-card" href="${window.escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">
                  <div class="faq-ref-card__top">
                    <span class="faq-ref-card__title">${window.escapeHtml(ref.title)}</span>
                    ${window.getBalmonIcon("externalLink")}
                  </div>
                  <span class="faq-ref-card__url">${window.escapeHtml(ref.url)}</span>
                  <span class="faq-ref-card__note">${window.escapeHtml(ref.note)}</span>
                </a>`
              ).join("")}
            </div>
          </div>
        </div>
      </section>
    `;

    const searchInput = mount.querySelector("#faq-search-input");
    const catWrap = mount.querySelector("#faq-category-pills");
    const listHost = mount.querySelector("#faq-accordion-list");

    function renderList() {
      const q = searchQuery.trim().toLowerCase();
      const filtered = faqs.filter((item) => {
        const matchCat = activeCategory === "ALL" || item.category === activeCategory;
        const textBlob = `${item.question} ${item.answer} ${item.category}`.toLowerCase();
        const matchQ = !q || textBlob.includes(q);
        return matchCat && matchQ;
      });

      if (!filtered.length) {
        if (faqLoadError) {
          listHost.innerHTML = `<div class="empty-state">${window.escapeHtml(faqLoadError)}</div>`;
        } else if (!faqs.length) {
          listHost.innerHTML = `<div class="empty-state">Belum ada pertanyaan FAQ yang dipublikasikan saat ini.</div>`;
        } else {
          listHost.innerHTML = `<div class="empty-state">Tidak ditemukan pertanyaan FAQ yang sesuai dengan filter atau kata kunci "<strong>${window.escapeHtml(searchQuery)}</strong>".</div>`;
        }
        return;
      }

      listHost.innerHTML = filtered
        .map((item) => {
          const isOpen = openIds.has(item.id);
          const sourcesHtml = (item.sources || [])
            .map(
              (src) => `
              <a class="faq-source-link" href="${window.escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">
                <span>${window.escapeHtml(src.label)}</span>
                ${window.getBalmonIcon("externalLink")}
              </a>`
            )
            .join("");

          return `
            <article class="faq-card ${isOpen ? "is-open" : ""}" data-faq-id="${window.escapeHtml(item.id)}">
              <h3 class="faq-card__heading">
                <button
                  type="button"
                  class="faq-trigger"
                  aria-expanded="${isOpen ? "true" : "false"}"
                  aria-controls="faq-panel-${window.escapeHtml(item.id)}"
                  id="faq-btn-${window.escapeHtml(item.id)}"
                >
                  <div class="faq-trigger__main">
                    <span class="badge badge--blue faq-trigger__cat">${window.escapeHtml(item.category)}</span>
                    <span class="faq-trigger__q">${window.escapeHtml(item.question)}</span>
                  </div>
                  <span class="faq-trigger__arrow" aria-hidden="true">
                    ${window.getBalmonIcon("chevronDown")}
                  </span>
                </button>
              </h3>
              <div
                class="faq-panel"
                id="faq-panel-${window.escapeHtml(item.id)}"
                role="region"
                aria-labelledby="faq-btn-${window.escapeHtml(item.id)}"
              >
                <div class="faq-panel__inner">
                  <div class="faq-panel__body">
                    <p>${window.escapeHtml(item.answer)}</p>
                    ${
                      sourcesHtml
                        ? `<div class="faq-panel__sources">
                             <span class="faq-panel__sources-label">Referensi:</span>
                             <div class="faq-panel__sources-list">${sourcesHtml}</div>
                           </div>`
                        : ""
                    }
                  </div>
                </div>
              </div>
            </article>`;
        })
        .join("");
    }

    catWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-faq-cat]");
      if (!btn) return;
      activeCategory = btn.getAttribute("data-faq-cat");
      catWrap.querySelectorAll("[data-faq-cat]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderList();
    });

    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderList();
    });

    listHost.addEventListener("click", (e) => {
      const trigger = e.target.closest(".faq-trigger");
      if (!trigger) return;
      const card = trigger.closest(".faq-card");
      if (!card) return;
      const id = card.getAttribute("data-faq-id");
      const nowOpen = !card.classList.contains("is-open");

      if (nowOpen) {
        openIds.add(id);
      } else {
        openIds.delete(id);
      }
      card.classList.toggle("is-open", nowOpen);
      trigger.setAttribute("aria-expanded", String(nowOpen));
    });

    renderList();

    if (sbConfigured) {
      try {
        const client = window.BalmonSupabase.getClient();
        if (client && typeof client.channel === "function" && !window.__balmonFaqRealtimeChannel) {
          let faqTimer = null;
          window.__balmonFaqRealtimeChannel = client
            .channel("public-faq-layanan-changes")
            .on("postgres_changes", { event: "*", schema: "public", table: "faq_layanan" }, () => {
              if (faqTimer) clearTimeout(faqTimer);
              faqTimer = setTimeout(async () => {
                const sbFaqs = await window.BalmonSupabase.fetchPublishedContent("faq_layanan", [
                  { col: "urutan", asc: true },
                  { col: "created_at", asc: true }
                ]);
                if (Array.isArray(sbFaqs)) {
                  faqLoadError = "";
                  faqs = sbFaqs.map((f) => ({
                    id: f.id,
                    category: f.kategori,
                    question: f.pertanyaan,
                    answer: f.jawaban,
                    sources: Array.isArray(f.sumber) ? f.sumber : []
                  }));
                  renderList();
                }
              }, 350);
            })
            .subscribe();
        }
      } catch (_) {}
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-faq-mount], #faq-section-mount").forEach((el) => {
      initFaqMount(el);
    });
  });
})();
