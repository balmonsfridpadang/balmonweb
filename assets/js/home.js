/* ==========================================================================
   HOMEPAGE SCRIPT: HERO CAROUSEL, INSTAGRAM BERITA & DYNAMIC HOME SECTIONS
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.BALMON_DATA || {};

  function initHeroBackgroundSlider() {
    const sliderHost = document.getElementById("hero-bg-slider");
    const indicatorsHost = document.getElementById("hero-bg-indicators");
    if (!sliderHost) return;

    const images = Array.isArray(DATA.heroBgImages) && DATA.heroBgImages.length
      ? DATA.heroBgImages
      : [
          "assets/images/hero/hero-1.jpg",
          "assets/images/hero/hero-2.jpg",
          "assets/images/hero/hero-3.jpg",
          "assets/images/hero/hero-4.jpg",
          "assets/images/hero/hero-5.jpg"
        ];

    const available = new Array(images.length).fill(true);

    sliderHost.innerHTML = images
      .map(
        (src, i) =>
          `<div class="hero-bg-slide ${i === 0 ? "is-active" : ""}" data-bg-index="${i}" style="background-image: url('${window.escapeHtml(src)}');"></div>`
      )
      .join("");

    if (indicatorsHost) {
      indicatorsHost.innerHTML = images
        .map(
          (_, i) =>
            `<button type="button" class="hero-bg-dot ${i === 0 ? "is-active" : ""}" data-bg-dot="${i}" aria-label="Pilih foto latar belakang ${i + 1}" aria-pressed="${i === 0 ? "true" : "false"}"></button>`
        )
        .join("");
    }

    const slides = [...sliderHost.querySelectorAll(".hero-bg-slide")];
    const dots = indicatorsHost ? [...indicatorsHost.querySelectorAll(".hero-bg-dot")] : [];

    // Preload seluruh 5 gambar latar belakang & fallback aman jika gambar gagal dimuat
    images.forEach((src, i) => {
      const preloader = new Image();
      preloader.onerror = () => {
        available[i] = false;
        if (slides[i]) {
          slides[i].style.backgroundImage = "none";
          slides[i].classList.add("is-fallback");
        }
      };
      preloader.src = src;
    });

    let current = 0;
    let timer = null;
    const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function goToBg(index) {
      let target = (index + images.length) % images.length;
      if (!available[target]) {
        const nextValid = available.findIndex((ok, idx) => ok && idx >= target);
        const firstValid = available.findIndex(Boolean);
        target = nextValid !== -1 ? nextValid : firstValid !== -1 ? firstValid : target;
      }

      current = target;
      slides.forEach((s, idx) => s.classList.toggle("is-active", idx === current));
      dots.forEach((d, idx) => {
        const active = idx === current;
        d.classList.toggle("is-active", active);
        d.setAttribute("aria-pressed", String(active));
      });
    }

    function startBgAuto() {
      if (prefersReducedMotion || images.length <= 1) return;
      stopBgAuto();
      timer = setInterval(() => {
        goToBg(current + 1);
      }, 5000);
    }

    function stopBgAuto() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    if (indicatorsHost) {
      indicatorsHost.addEventListener("click", (e) => {
        const dot = e.target.closest("[data-bg-dot]");
        if (!dot) return;
        goToBg(Number(dot.getAttribute("data-bg-dot")));
        startBgAuto();
      });
    }

    startBgAuto();
  }

  function initHeroCarousel() {
    const track = document.getElementById("hero-carousel-track");
    const dotsWrap = document.getElementById("hero-carousel-dots");
    const prevBtn = document.getElementById("hero-prev-btn");
    const nextBtn = document.getElementById("hero-next-btn");
    const carousel = document.getElementById("hero-carousel");
    if (!track || !dotsWrap) return;

    const slides = DATA.heroSlides || [];
    if (!slides.length) return;

    track.innerHTML = slides
      .map((slide, idx) => {
        const src = typeof slide === "string" ? slide : slide.image;
        const alt = typeof slide === "string"
          ? `Dokumentasi kegiatan Balai Monitor SFRID Kelas II Padang ${idx + 1}`
          : slide.alt || slide.title || `Dokumentasi kegiatan Balai Monitor SFRID Kelas II Padang ${idx + 1}`;
        return `
        <article class="hero-slide">
          <div class="hero-slide__media">
            <img src="${window.escapeHtml(src)}" alt="${window.escapeHtml(alt)}" loading="eager" />
          </div>
        </article>`;
      })
      .join("");

    dotsWrap.innerHTML = slides
      .map(
        (_, i) =>
          `<button type="button" class="carousel-dot ${i === 0 ? "is-active" : ""}" data-slide="${i}" aria-label="Slide ${i + 1}"></button>`
      )
      .join("");

    let current = 0;
    let timer = null;

    function goTo(index) {
      current = (index + slides.length) % slides.length;
      track.style.transform = `translateX(-${current * 100}%)`;
      dotsWrap.querySelectorAll(".carousel-dot").forEach((dot, idx) => {
        dot.classList.toggle("is-active", idx === current);
      });
    }

    function startAuto() {
      stopAuto();
      timer = setInterval(() => goTo(current + 1), 6000);
    }

    function stopAuto() {
      if (timer) clearInterval(timer);
    }

    if (prevBtn) prevBtn.addEventListener("click", () => { goTo(current - 1); startAuto(); });
    if (nextBtn) nextBtn.addEventListener("click", () => { goTo(current + 1); startAuto(); });

    dotsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-slide]");
      if (!btn) return;
      goTo(Number(btn.getAttribute("data-slide")));
      startAuto();
    });

    let startX = 0;
    let deltaX = 0;

    if (carousel) {
      carousel.addEventListener("mouseenter", stopAuto);
      carousel.addEventListener("mouseleave", startAuto);

      carousel.addEventListener(
        "touchstart",
        (e) => {
          startX = e.touches[0].clientX;
          deltaX = 0;
          stopAuto();
        },
        { passive: true }
      );

      carousel.addEventListener(
        "touchmove",
        (e) => {
          deltaX = e.touches[0].clientX - startX;
        },
        { passive: true }
      );

      carousel.addEventListener("touchend", () => {
        if (Math.abs(deltaX) > 45) {
          goTo(deltaX < 0 ? current + 1 : current - 1);
        }
        startAuto();
      });
    }

    startAuto();
  }

  function renderHomeServices() {
    const host = document.getElementById("home-services-grid");
    if (!host) return;

    const services = Array.isArray(DATA.homeServices) && DATA.homeServices.length
      ? DATA.homeServices
      : DATA.services || [];

    host.innerHTML = services
      .map(
        (s) => `
        <article class="service-card ${s.image ? "service-card--with-media" : ""} reveal is-visible">
          ${
            s.image
              ? `<a class="service-card__thumb" href="${s.linkUrl || `layanan.html#${s.id}`}">
                   <img
                     src="${window.escapeHtml(s.image)}"
                     alt="${window.escapeHtml(s.title)}"
                     style="object-position:${window.escapeHtml(s.imagePosition || "center center")};"
                     loading="lazy"
                   />
                 </a>`
              : ""
          }
          <div class="service-card__body">
            ${
              s.image
                ? ""
                : `<div class="service-card__icon">${window.getBalmonIcon(s.icon)}</div>`
            }
            <h3 class="service-card__title">${window.escapeHtml(s.title)}</h3>
            <p class="service-card__desc">${window.escapeHtml(s.shortDesc)}</p>
            <a class="service-card__link" href="${s.linkUrl || `layanan.html#${s.id}`}">
              <span>Selengkapnya</span>
              ${window.getBalmonIcon("arrowRight")}
            </a>
          </div>
        </article>`
      )
      .join("");
  }

  function renderHomeNews() {
    const host = document.getElementById("home-news-grid");
    if (!host) return;

    if (window.BalmonInstagramFeed) {
      window.BalmonInstagramFeed.render(host, { limit: 3 });
    }
  }

  async function renderHomeGallery() {
    const host = document.getElementById("home-gallery-grid");
    if (!host) return;

    const sbConfigured = Boolean(window.BalmonSupabase && window.BalmonSupabase.isConfigured());
    let gallerySource = sbConfigured ? [] : (DATA.gallery || []);

    async function loadAndPaintGallery() {
      if (sbConfigured) {
        host.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">Memuat galeri kegiatan...</div>`;
        const sbRows = await window.BalmonSupabase.fetchPublishedContent("galeri_kegiatan", [
          { col: "urutan", asc: true },
          { col: "tahun", asc: false },
          { col: "created_at", asc: false }
        ]);
        if (sbRows === null) {
          gallerySource = DATA.gallery || [];
        } else {
          gallerySource = sbRows.map((g) => ({
            id: g.id,
            title: g.judul,
            category: g.kategori,
            year: String(g.tahun),
            image: window.BalmonSupabase.getPublicMediaUrl(g.gambar_storage_path || g.gambar_url || "assets/images/tentang/kegiatan-kantor.svg"),
            caption: g.deskripsi || ""
          }));
        }
      }

      const gallery = gallerySource.slice(0, 5);
      if (!gallery.length) {
        host.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">Belum ada foto galeri kegiatan yang dipublikasikan.</div>`;
        return;
      }

      host.innerHTML = gallery
        .map(
          (item, idx) => `
          <figure class="gallery-item ${idx === 0 ? "gallery-item--featured" : ""}" tabindex="0" role="button" data-gallery-id="${window.escapeHtml(item.id)}" aria-label="Lihat foto: ${window.escapeHtml(item.title)}">
            <img src="${window.escapeHtml(item.image)}" alt="${window.escapeHtml(item.title)}" loading="lazy" onerror="this.onerror=null;this.src='assets/images/tentang/kegiatan-kantor.svg';" />
          </figure>`
        )
        .join("");
    }

    await loadAndPaintGallery();

    if (sbConfigured) {
      try {
        const client = window.BalmonSupabase.getClient();
        if (client && typeof client.channel === "function" && !window.__balmonHomeGalleryChannel) {
          let galTimer = null;
          window.__balmonHomeGalleryChannel = client
            .channel("public-home-galeri-changes")
            .on("postgres_changes", { event: "*", schema: "public", table: "galeri_kegiatan" }, () => {
              if (galTimer) clearTimeout(galTimer);
              galTimer = setTimeout(loadAndPaintGallery, 300);
            })
            .subscribe();
        }
      } catch (_) {}
    }

    host.addEventListener("click", (e) => {
      const card = e.target.closest("[data-gallery-id]");
      if (!card) return;
      const found = gallerySource.find((g) => g.id === card.getAttribute("data-gallery-id"));
      window.openGalleryLightbox(found);
    });

    host.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest("[data-gallery-id]");
      if (!card) return;
      e.preventDefault();
      const found = gallerySource.find((g) => g.id === card.getAttribute("data-gallery-id"));
      window.openGalleryLightbox(found);
    });
  }

  async function renderHomeReports() {
    const host = document.getElementById("home-reports-grid");
    if (!host) return;

    if (window.BalmonReportsStore?.renderLoadingSkeletons) {
      host.innerHTML = window.BalmonReportsStore.renderLoadingSkeletons(3);
    } else {
      host.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">Memuat dokumen laporan kinerja...</div>`;
    }

    let reports = [];
    async function loadAndPaint() {
      if (!window.BalmonReportsStore) {
        host.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">Belum ada dokumen laporan kinerja yang dipublikasikan saat ini.</div>`;
        return;
      }
      reports = await window.BalmonReportsStore.getAllReports();
      if (!reports.length) {
        const errMsg = window.BalmonReportsStore.getLastError ? window.BalmonReportsStore.getLastError() : "";
        host.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">${window.escapeHtml(errMsg || "Belum ada dokumen laporan kinerja yang dipublikasikan saat ini.")}</div>`;
        return;
      }
      host.innerHTML = reports
        .slice(0, 6)
        .map((r) => window.BalmonReportsStore.renderReportCardHtml(r))
        .join("");
    }

    await loadAndPaint();

    if (window.BalmonReportsStore?.subscribeReportsChanges) {
      window.BalmonReportsStore.subscribeReportsChanges(loadAndPaint);
    }

    host.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-doc-action]");
      if (!btn) return;
      const doc = reports.find((r) => r.id === btn.getAttribute("data-doc-id"));
      if (!doc) return;
      if (window.BalmonReportsStore) {
        window.BalmonReportsStore.openReportDocument(doc, btn.getAttribute("data-doc-action"));
      } else {
        window.handleDocumentAction(doc.title, doc.pdfUrl, btn.getAttribute("data-doc-action"));
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initHeroBackgroundSlider();
    initHeroCarousel();
    renderHomeServices();
    renderHomeGallery();
    renderHomeReports();
  });
})();
