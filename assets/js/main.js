/* ==========================================================================
   MAIN SHARED SCRIPT: NAVIGATION, SEARCH, ACCESSIBILITY, LOADER & MODALS
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.BALMON_DATA || {};
  const CONFIG = DATA.siteConfig || {};

  /* ------------------------------------------------------------------------
     SVG Icon Registry (Offline-safe, consistent Lucide-style & Official Brand SVGs)
     ------------------------------------------------------------------------ */
  const ICONS = {
    chevronDown:
      '<svg class="icon nav-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    chevronRight:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    arrowRight:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    search:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    menu:
      '<svg class="icon icon--lg" viewBox="0 0 24 24" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>',
    close:
      '<svg class="icon icon--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    mail:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    mapPin:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    clock:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    radio:
      '<svg class="icon icon--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg>',
    "message-square":
      '<svg class="icon icon--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    activity:
      '<svg class="icon icon--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    award:
      '<svg class="icon icon--lg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
    "book-open":
      '<svg class="icon icon--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    accessibility:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2"/><path d="m5 8 7 2 7-2"/><path d="M12 10v5"/><path d="m9 21 3-6 3 6"/></svg>',
    arrowUp:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>',
    whatsapp:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    fileText:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></svg>',
    download:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
    eye:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    externalLink:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg>',
    shieldCheck:
      '<svg class="icon icon--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    upload:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>',
    trash:
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
    instagramOfficial:
      '<svg class="social-brand-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffffff" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>',
    facebookOfficial:
      '<svg class="social-brand-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffffff" d="M15.12 5.32H17V2.14A26.11 26.11 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V7.05c0-1.05.29-1.73 1.76-1.73z"/></svg>'
  };

  window.getBalmonIcon = function (name) {
    return ICONS[name] || ICONS.radio;
  };

  /* ------------------------------------------------------------------------
     Navigation Structure (Synced across Desktop & Mobile — Title Only in Dropdowns)
     ------------------------------------------------------------------------ */
  const NAV_ITEMS = [
    { id: "beranda", label: "Beranda", href: "index.html" },
    {
      id: "profil",
      label: "Profil",
      href: "profil.html",
      children: [
        { label: "Tentang Kami", href: "profil.html#tentang-kami" },
        { label: "Tugas dan Fungsi", href: "profil.html#tugas-fungsi" },
        { label: "Visi dan Misi", href: "profil.html#visi-misi" },
        { label: "Struktur Organisasi", href: "profil.html#struktur-organisasi" },
        { label: "Wilayah Kerja", href: "profil.html#wilayah-kerja" }
      ]
    },
    {
      id: "layanan",
      label: "Layanan",
      href: "layanan.html",
      children: [
        { label: "Maklumat Pelayanan", href: "layanan.html#maklumat-pelayanan" },
        { label: "Perizinan Spektrum Frekuensi Radio", href: "layanan.html#perizinan-sfr" },
        { label: "Konsultasi dan Informasi", href: "layanan.html#konsultasi-informasi" },
        { label: "Penanganan Gangguan Frekuensi Radio", href: "layanan.html#penanganan-gangguan" },
        { label: "Sertifikasi Operator Radio (SOR)", href: "layanan.html#sertifikasi-operator" },
        { label: "UNAR, IAR & IKRAP", href: "layanan.html#unar" },
        { label: "Komunikasi Radio Perikanan (IKRAN)", href: "layanan.html#komunikasi-radio-perikanan" },
        { label: "Kontak & Pengaduan Layanan", href: "layanan.html#informasi-kontak-pengaduan" },
        { label: "FAQ Layanan", href: "layanan.html#faq" }
      ]
    },
    {
      id: "publikasi",
      label: "Publikasi",
      href: "publikasi.html",
      children: [
        { label: "Berita & Informasi", href: "publikasi.html?tab=berita" },
        { label: "Galeri Kegiatan", href: "publikasi.html?tab=galeri" },
        { label: "Laporan Kinerja", href: "publikasi.html?tab=laporan" },
        { label: "Regulasi", href: "publikasi.html?tab=regulasi" }
      ]
    },
    { id: "kontak", label: "Kontak", href: "kontak.html" }
  ];

  /* ------------------------------------------------------------------------
     Render Shared Header, Footer, Floating Controls & Modals
     ------------------------------------------------------------------------ */
  function getActiveNavId() {
    return document.body.getAttribute("data-page") || "beranda";
  }

  function renderHeader() {
    const headerHost = document.getElementById("site-header-mount");
    if (!headerHost) return;

    const activeId = getActiveNavId();
    const sm = CONFIG.socialMedia || {};
    const igUrl = sm.instagram || "https://www.instagram.com/balmonsfrid_padang/";
    const igDeep = sm.instagramDeepLink || "instagram://user?username=balmonsfrid_padang";
    const fbUrl = sm.facebook || "https://www.facebook.com/profile.php?id=100069122885383";
    const fbDeep = sm.facebookDeepLink || "fb://profile/100069122885383";
    const headerBrandName = CONFIG.headerName || "Balai Monitor SFRID Kelas II Padang";

    const desktopItemsHtml = NAV_ITEMS.map((item) => {
      const isActive = item.id === activeId ? "is-active" : "";
      if (!item.children) {
        return `<li class="nav-item"><a class="nav-link ${isActive}" href="${item.href}">${item.label}</a></li>`;
      }
      const dropdownHtml = item.children
        .map(
          (sub) => `
          <a class="dropdown-link" href="${sub.href}" role="menuitem">
            <span class="dropdown-link__title">${sub.label}</span>
          </a>`
        )
        .join("");

      return `
        <li class="nav-item has-dropdown">
          <a class="nav-link ${isActive}" href="${item.href}" aria-expanded="false">
            <span>${item.label}</span>
            ${ICONS.chevronDown}
          </a>
          <div class="dropdown-menu" role="menu">
            ${dropdownHtml}
          </div>
        </li>`;
    }).join("");

    const mobileItemsHtml = NAV_ITEMS.map((item, idx) => {
      const isActive = item.id === activeId ? "is-active" : "";
      if (!item.children) {
        return `<li><a class="mobile-nav-link ${isActive}" href="${item.href}">${item.label}</a></li>`;
      }
      const subLinks = item.children
        .map((sub) => `<a href="${sub.href}">${sub.label}</a>`)
        .join("");

      return `
        <li>
          <button type="button" class="mobile-nav-link ${isActive}" data-mobile-toggle="sub-${idx}" aria-expanded="false">
            <span>${item.label}</span>
            ${ICONS.chevronDown}
          </button>
          <div class="mobile-submenu" id="sub-${idx}">
            <a href="${item.href}"><strong>Semua ${item.label}</strong></a>
            ${subLinks}
          </div>
        </li>`;
    }).join("");

    headerHost.innerHTML = `
      <header class="site-header" id="site-header">
        <div class="container navbar">
          <a class="brand" href="index.html" aria-label="Beranda ${window.escapeHtml(headerBrandName)}">
            <img class="brand__logo" src="${CONFIG.logoPath}" alt="Logo Balai Monitor SFRID Kelas II Padang" />
            <div class="brand__text">
              <span class="brand__name">${window.escapeHtml(headerBrandName)}</span>
            </div>
          </a>

          <nav class="nav-desktop" aria-label="Navigasi Utama">
            <ul class="nav-desktop__list">
              ${desktopItemsHtml}
            </ul>
          </nav>

          <div class="navbar-actions">
            <button type="button" class="icon-btn" id="open-search-btn" aria-label="Pencarian konten website" title="Pencarian" data-tooltip="Pencarian">
              ${ICONS.search}
            </button>
            <a
              class="social-header-btn social-header-btn--instagram"
              href="${window.escapeHtml(igUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram Resmi Balmon Padang (@balmonsfrid_padang)"
              title="Instagram"
              data-tooltip="Instagram"
              data-social-deeplink="${window.escapeHtml(igDeep)}"
              data-social-fallback="${window.escapeHtml(igUrl)}"
            >
              ${ICONS.instagramOfficial}
            </a>
            <a
              class="social-header-btn social-header-btn--facebook"
              href="${window.escapeHtml(fbUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook Resmi Balmon Padang"
              title="Facebook"
              data-tooltip="Facebook"
              data-social-deeplink="${window.escapeHtml(fbDeep)}"
              data-social-fallback="${window.escapeHtml(fbUrl)}"
            >
              ${ICONS.facebookOfficial}
            </a>
            <button type="button" class="icon-btn hamburger-btn" id="open-drawer-btn" aria-label="Buka menu navigasi" aria-expanded="false" aria-controls="mobile-drawer">
              ${ICONS.menu}
            </button>
          </div>
        </div>
      </header>

      <div class="mobile-drawer-backdrop" id="mobile-drawer-backdrop"></div>
      <aside class="mobile-drawer" id="mobile-drawer" aria-label="Menu Navigasi Seluler" aria-hidden="true">
        <div class="mobile-drawer__header">
          <span class="mobile-drawer__title">Menu Navigasi</span>
          <button type="button" class="icon-btn" id="close-drawer-btn" aria-label="Tutup menu navigasi">
            ${ICONS.close}
          </button>
        </div>
        <div class="mobile-drawer__body">
          <ul class="mobile-nav-list">
            ${mobileItemsHtml}
          </ul>

          <div class="mobile-drawer__social">
            <div class="mobile-drawer__social-label">Media Sosial Resmi</div>
            <div class="mobile-drawer__social-links">
              <a
                class="mobile-social-pill mobile-social-pill--instagram"
                href="${window.escapeHtml(igUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                data-social-deeplink="${window.escapeHtml(igDeep)}"
                data-social-fallback="${window.escapeHtml(igUrl)}"
              >
                ${ICONS.instagramOfficial}
                <span>@balmonsfrid_padang</span>
              </a>
              <a
                class="mobile-social-pill mobile-social-pill--facebook"
                href="${window.escapeHtml(fbUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                data-social-deeplink="${window.escapeHtml(fbDeep)}"
                data-social-fallback="${window.escapeHtml(fbUrl)}"
              >
                ${ICONS.facebookOfficial}
                <span>Balmon Padang</span>
              </a>
            </div>
          </div>
        </div>
        <div class="mobile-drawer__footer">
          <strong>${window.escapeHtml(headerBrandName)}</strong><br/>
          <a href="mailto:${window.escapeHtml(CONFIG.email)}">${window.escapeHtml(CONFIG.email)}</a>
        </div>
      </aside>
    `;
  }

  function renderFooter() {
    const footerHost = document.getElementById("site-footer-mount");
    if (!footerHost) return;

    const footerLogoSrc = CONFIG.footerLogoPath || "assets/images/logo/logo-balmon.png";
    const officialName = CONFIG.fullName || "Balai Monitor SFRID Kelas II Padang";
    const officialEmail = CONFIG.email || "upt_padang@postel.go.id";

    footerHost.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <div class="footer-brand">
                <img class="footer-brand__logo" src="${footerLogoSrc}" alt="Logo ${window.escapeHtml(officialName)}" />
                <div>
                  <div class="footer-brand__title">${window.escapeHtml(officialName)}</div>
                  <div class="footer-brand__sub">${window.escapeHtml(CONFIG.parentAgency)}</div>
                </div>
              </div>
              <p class="footer-text">
                Unit Pelaksana Teknis di bawah Direktorat Jenderal Infrastruktur Digital yang bertugas melaksanakan pengawasan, pemantauan, penertiban spektrum frekuensi radio, dan pelayanan publik di wilayah Provinsi Sumatera Barat.
              </p>
            </div>

            <div>
              <h3 class="footer-heading">Tautan Navigasi</h3>
              <ul class="footer-links">
                <li><a href="index.html">Beranda</a></li>
                <li><a href="profil.html">Profil Instansi</a></li>
                <li><a href="layanan.html">Layanan Publik</a></li>
                <li><a href="index.html#faq">FAQ Layanan</a></li>
                <li><a href="publikasi.html?tab=berita">Berita &amp; Informasi</a></li>
                <li><a href="publikasi.html?tab=laporan">Laporan Kinerja</a></li>
                <li><a href="publikasi.html?tab=regulasi">Regulasi</a></li>
                <li><a href="kontak.html">Kontak &amp; Pengaduan</a></li>
              </ul>
            </div>

            <div>
              <h3 class="footer-heading">Layanan Utama</h3>
              <ul class="footer-links">
                <li><a href="layanan.html#perizinan-sfr">Perizinan Spektrum Frekuensi Radio</a></li>
                <li><a href="layanan.html#konsultasi-informasi">Konsultasi dan Informasi</a></li>
                <li><a href="layanan.html#penanganan-gangguan">Penanganan Gangguan Frekuensi</a></li>
                <li><a href="layanan.html#sertifikasi-operator">Sertifikasi Operator Radio</a></li>
                <li><a href="layanan.html#unar">Ujian Negara Amatir Radio (UNAR)</a></li>
              </ul>
            </div>

            <div>
              <h3 class="footer-heading">Informasi Kontak</h3>
              <div class="footer-contact-list">
                <div class="footer-contact-item">
                  ${ICONS.mapPin}
                  <span>${window.escapeHtml(CONFIG.address)}</span>
                </div>
                <div class="footer-contact-item">
                  ${ICONS.mail}
                  <a class="footer-contact-link" href="mailto:${window.escapeHtml(officialEmail)}">${window.escapeHtml(officialEmail)}</a>
                </div>
                <div class="footer-contact-item">
                  ${ICONS.clock}
                  <span>${window.escapeHtml(CONFIG.serviceHours)}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="footer-bottom">
            <span>&copy; ${window.escapeHtml(CONFIG.copyrightYear)} ${window.escapeHtml(officialName)}. Hak Cipta Dilindungi Undang-Undang.</span>
            <span>
              Dikelola oleh Tim Pengelola Informasi &amp; Dokumentasi Publik
              <span aria-hidden="true"> • </span>
              <a href="admin/login.html" style="color:var(--color-slate-300);text-decoration:underline;text-underline-offset:2px;">Portal Admin</a>
            </span>
          </div>
        </div>
      </footer>
    `;

    const footerLogo = footerHost.querySelector(".footer-brand__logo");
    if (footerLogo) {
      const applyFallback = () => {
        if (!footerLogo.dataset.fallbackApplied) {
          footerLogo.dataset.fallbackApplied = "true";
          footerLogo.src = CONFIG.logoPath || "assets/images/logo/logo-balmon.png";
        }
      };
      footerLogo.addEventListener("error", applyFallback);
      if (footerLogo.complete && footerLogo.naturalWidth === 0) {
        applyFallback();
      }
    }
  }

  function renderFloatingAndModals() {
    const mount = document.getElementById("floating-ui-mount");
    if (!mount) return;

    mount.innerHTML = `
      <!-- Floating Accessibility Button & Panel -->
      <div class="floating-left">
        <button type="button" class="fab-btn fab-btn--a11y" id="a11y-toggle-btn" aria-label="Menu Aksesibilitas" aria-expanded="false" aria-controls="a11y-panel">
          ${ICONS.accessibility}
          <span class="fab-label">Aksesibilitas</span>
        </button>
      </div>

      <div class="a11y-panel" id="a11y-panel" role="dialog" aria-label="Pengaturan Aksesibilitas">
        <div class="a11y-panel__header">
          <span class="a11y-panel__title">Menu Aksesibilitas</span>
          <button type="button" class="btn btn--sm btn--outline" id="a11y-reset-btn">Reset</button>
        </div>
        <div class="a11y-grid">
          <button type="button" class="a11y-option" id="a11y-font-inc"><span>Perbesar Teks</span><small>A+</small></button>
          <button type="button" class="a11y-option" id="a11y-font-dec"><span>Perkecil Teks</span><small>A-</small></button>
          <button type="button" class="a11y-option" data-a11y-class="a11y-high-contrast"><span>Kontras Tinggi</span><small>Warna</small></button>
          <button type="button" class="a11y-option" data-a11y-class="a11y-grayscale"><span>Skala Abu-Abu</span><small>Grayscale</small></button>
          <button type="button" class="a11y-option" data-a11y-class="a11y-underline-links"><span>Garis Bawah Tautan</span><small>Link</small></button>
          <button type="button" class="a11y-option" data-a11y-class="a11y-readable-spacing"><span>Spasi Teks Lebar</span><small>Baca</small></button>
        </div>
      </div>

      <!-- Floating Right: WhatsApp & Back To Top -->
      <div class="floating-right">
        <button type="button" class="fab-btn fab-btn--top" id="back-to-top-btn" aria-label="Kembali ke atas">
          ${ICONS.arrowUp}
        </button>
        <button type="button" class="fab-btn fab-btn--wa" id="wa-float-btn" aria-label="Layanan WhatsApp Resmi">
          ${ICONS.whatsapp}
          <span class="fab-label">WhatsApp Resmi</span>
        </button>
      </div>

      <!-- Global Search Modal -->
      <div class="modal-backdrop" id="search-modal" role="dialog" aria-modal="true" aria-labelledby="search-modal-title">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2 class="modal-title" id="search-modal-title">Pencarian Konten Website</h2>
            <button type="button" class="icon-btn" data-close-modal="search-modal" aria-label="Tutup pencarian">
              ${ICONS.close}
            </button>
          </div>
          <div class="modal-body">
            <div class="search-input-wrap">
              ${ICONS.search}
              <input type="search" class="search-input" id="global-search-input" placeholder="Cari layanan, FAQ, regulasi, atau laporan kinerja..." autocomplete="off" />
            </div>
            <div class="search-results" id="global-search-results"></div>
          </div>
        </div>
      </div>

      <!-- General Preview / Info Modal (Lightbox, Document Preview, Notice) -->
      <div class="modal-backdrop" id="info-modal" role="dialog" aria-modal="true" aria-labelledby="info-modal-title">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2 class="modal-title" id="info-modal-title">Informasi</h2>
            <button type="button" class="icon-btn" data-close-modal="info-modal" aria-label="Tutup dialog">
              ${ICONS.close}
            </button>
          </div>
          <div class="modal-body" id="info-modal-body"></div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Modal Helpers
     ------------------------------------------------------------------------ */
  window.openBalmonModal = function (title, htmlContent) {
    const modal = document.getElementById("info-modal");
    const titleEl = document.getElementById("info-modal-title");
    const bodyEl = document.getElementById("info-modal-body");
    if (!modal || !titleEl || !bodyEl) return;
    titleEl.textContent = title;
    bodyEl.innerHTML = htmlContent;
    modal.classList.add("is-open");
  };

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove("is-open");
  }

  /* ------------------------------------------------------------------------
     Global Search Engine
     ------------------------------------------------------------------------ */
  function buildSearchIndex() {
    const index = [];

    (DATA.services || []).forEach((s) => {
      index.push({
        type: "Layanan",
        title: s.title,
        desc: s.shortDesc,
        url: `layanan.html#${s.id}`
      });
    });

    (DATA.faqs || []).forEach((f) => {
      index.push({
        type: `FAQ • ${f.category}`,
        title: f.question,
        desc: f.answer.length > 140 ? `${f.answer.slice(0, 137)}...` : f.answer,
        url: "index.html#faq"
      });
    });

    (DATA.reports || []).forEach((r) => {
      index.push({
        type: `Laporan Kinerja • ${r.year}`,
        title: r.title,
        desc: r.summary,
        url: "publikasi.html?tab=laporan"
      });
    });

    (DATA.regulations || []).forEach((reg) => {
      index.push({
        type: `Regulasi • ${reg.year}`,
        title: reg.title,
        desc: reg.summary,
        url: "publikasi.html?tab=regulasi"
      });
    });

    index.push(
      { type: "Publikasi", title: "Berita & Informasi (@balmonsfrid_padang)", desc: "Informasi resmi terintegrasi dengan Instagram @balmonsfrid_padang.", url: "publikasi.html?tab=berita" },
      { type: "Profil", title: "Tentang Kami, Tugas & Fungsi", desc: "Profil kelembagaan Balai Monitor SFRID Kelas II Padang.", url: "profil.html#tentang-kami" },
      { type: "Profil", title: "Visi, Misi & Struktur Organisasi", desc: "Susunan organisasi dan arah layanan instansi.", url: "profil.html#visi-misi" },
      { type: "Profil", title: "Wilayah Kerja Provinsi Sumatera Barat", desc: "Peta interaktif dan 19 kabupaten/kota cakupan pengawasan.", url: "profil.html#wilayah-kerja" },
      { type: "Kontak", title: "Kontak Resmi & SP4N-LAPOR!", desc: "Email resmi upt_padang@postel.go.id dan formulir pengaduan.", url: "kontak.html" }
    );

    return index;
  }

  function initSearch() {
    const openBtn = document.getElementById("open-search-btn");
    const searchModal = document.getElementById("search-modal");
    const input = document.getElementById("global-search-input");
    const resultsBox = document.getElementById("global-search-results");
    if (!openBtn || !searchModal || !input || !resultsBox) return;

    const searchIndex = buildSearchIndex();
    let liveIndexLoaded = false;

    async function enrichSearchIndexFromSupabase() {
      if (liveIndexLoaded || !window.BalmonSupabase || !window.BalmonSupabase.isConfigured()) return;
      liveIndexLoaded = true;
      try {
        const [reports, news, gallery, regulations, faqs] = await Promise.all([
          window.BalmonReportsStore ? window.BalmonReportsStore.getAllReports() : Promise.resolve([]),
          window.BalmonSupabase.fetchPublishedContent("konten_berita", [{ col: "tanggal_publikasi", asc: false }]),
          window.BalmonSupabase.fetchPublishedContent("galeri_kegiatan", [{ col: "urutan", asc: true }]),
          window.BalmonSupabase.fetchPublishedContent("regulasi_dokumen", [{ col: "urutan", asc: true }]),
          window.BalmonSupabase.fetchPublishedContent("faq_layanan", [{ col: "urutan", asc: true }])
        ]);

        const existingKeys = new Set(searchIndex.map((i) => `${i.type}::${i.title}`));
        const pushUnique = (entry) => {
          const k = `${entry.type}::${entry.title}`;
          if (!existingKeys.has(k)) {
            existingKeys.add(k);
            searchIndex.push(entry);
          }
        };

        (reports || []).forEach((r) => {
          pushUnique({
            type: `Laporan Kinerja • ${r.year}`,
            title: r.title,
            desc: r.summary || r.originalFilename || "",
            url: "publikasi.html?tab=laporan"
          });
        });

        (news || []).forEach((n) => {
          pushUnique({
            type: `Berita • ${n.kategori || "Informasi"}`,
            title: n.judul,
            desc: n.ringkasan || "",
            url: `berita-detail.html?id=${encodeURIComponent(n.id)}`
          });
        });

        (gallery || []).forEach((g) => {
          pushUnique({
            type: `Galeri • ${g.tahun}`,
            title: g.judul,
            desc: g.deskripsi || "",
            url: "publikasi.html?tab=galeri"
          });
        });

        (regulations || []).forEach((reg) => {
          pushUnique({
            type: `Regulasi • ${reg.tahun}`,
            title: reg.judul,
            desc: reg.ringkasan || "",
            url: "publikasi.html?tab=regulasi"
          });
        });

        (faqs || []).forEach((f) => {
          pushUnique({
            type: `FAQ • ${f.kategori}`,
            title: f.pertanyaan,
            desc: (f.jawaban || "").length > 140 ? `${f.jawaban.slice(0, 137)}...` : (f.jawaban || ""),
            url: "index.html#faq"
          });
        });

        renderResults(input.value);
      } catch (_) {}
    }

    function renderResults(query) {
      const q = query.trim().toLowerCase();
      const matches = q
        ? searchIndex.filter(
            (item) =>
              item.title.toLowerCase().includes(q) ||
              item.desc.toLowerCase().includes(q) ||
              item.type.toLowerCase().includes(q)
          )
        : searchIndex.slice(0, 6);

      if (!matches.length) {
        resultsBox.innerHTML = `<div class="empty-state">Tidak ditemukan hasil untuk kata kunci "<strong>${window.escapeHtml(query)}</strong>".</div>`;
        return;
      }

      resultsBox.innerHTML = matches
        .slice(0, 10)
        .map(
          (item) => `
          <a class="search-result-item" href="${item.url}">
            <span class="search-result-item__meta">${window.escapeHtml(item.type)}</span>
            <span class="search-result-item__title">${window.escapeHtml(item.title)}</span>
            <span class="search-result-item__desc">${window.escapeHtml(item.desc)}</span>
          </a>`
        )
        .join("");
    }

    openBtn.addEventListener("click", () => {
      searchModal.classList.add("is-open");
      renderResults(input.value);
      enrichSearchIndexFromSupabase();
      setTimeout(() => input.focus(), 60);
    });

    input.addEventListener("input", (e) => renderResults(e.target.value));
  }

  /* ------------------------------------------------------------------------
     Accessibility Persistence & Controls
     ------------------------------------------------------------------------ */
  function initAccessibility() {
    const toggleBtn = document.getElementById("a11y-toggle-btn");
    const panel = document.getElementById("a11y-panel");
    const resetBtn = document.getElementById("a11y-reset-btn");
    const incBtn = document.getElementById("a11y-font-inc");
    const decBtn = document.getElementById("a11y-font-dec");
    if (!toggleBtn || !panel) return;

    const STORAGE_KEY = "balmon_padang_a11y";
    let state = { scale: 1, classes: [] };

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved === "object") state = saved;
    } catch (_) {}

    function applyState() {
      document.documentElement.style.setProperty("--font-scale", String(state.scale || 1));
      const allClasses = ["a11y-high-contrast", "a11y-grayscale", "a11y-underline-links", "a11y-readable-spacing"];
      allClasses.forEach((cls) => {
        const active = (state.classes || []).includes(cls);
        document.documentElement.classList.toggle(cls, active);
        const btn = panel.querySelector(`[data-a11y-class="${cls}"]`);
        if (btn) btn.classList.toggle("is-active", active);
      });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (_) {}
    }

    applyState();

    toggleBtn.addEventListener("click", () => {
      const open = panel.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", String(open));
    });

    panel.querySelectorAll("[data-a11y-class]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cls = btn.getAttribute("data-a11y-class");
        const exists = state.classes.includes(cls);
        state.classes = exists ? state.classes.filter((c) => c !== cls) : [...state.classes, cls];
        applyState();
      });
    });

    if (incBtn) {
      incBtn.addEventListener("click", () => {
        state.scale = Math.min(1.25, Number(((state.scale || 1) + 0.08).toFixed(2)));
        applyState();
      });
    }

    if (decBtn) {
      decBtn.addEventListener("click", () => {
        state.scale = Math.max(0.88, Number(((state.scale || 1) - 0.08).toFixed(2)));
        applyState();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state = { scale: 1, classes: [] };
        applyState();
      });
    }
  }

  /* ------------------------------------------------------------------------
     Mobile Deep Linking Helper (Instagram / Facebook App with Browser Fallback)
     ------------------------------------------------------------------------ */
  function initSocialDeepLinking() {
    const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
    if (!isMobileDevice) return;

    document.addEventListener("click", (e) => {
      const link = e.target.closest("[data-social-deeplink]");
      if (!link) return;

      const deepLink = link.getAttribute("data-social-deeplink");
      const fallbackUrl = link.getAttribute("data-social-fallback") || link.getAttribute("href");
      if (!deepLink || !fallbackUrl) return;

      e.preventDefault();
      let appOpened = false;

      const onVisibilityChange = () => {
        if (document.hidden) {
          appOpened = true;
        }
      };
      document.addEventListener("visibilitychange", onVisibilityChange, { once: true });

      const started = Date.now();
      window.location.href = deepLink;

      setTimeout(() => {
        document.removeEventListener("visibilitychange", onVisibilityChange);
        if (!appOpened && !document.hidden && Date.now() - started < 2000) {
          window.open(fallbackUrl, "_blank", "noopener,noreferrer") || (window.location.href = fallbackUrl);
        }
      }, 950);
    });
  }

  /* ------------------------------------------------------------------------
     Interactions: Drawer, Sticky Header, Scroll Reveal, Back-to-top, WA
     ------------------------------------------------------------------------ */
  function initNavigationInteractions() {
    const header = document.getElementById("site-header");
    const openDrawerBtn = document.getElementById("open-drawer-btn");
    const closeDrawerBtn = document.getElementById("close-drawer-btn");
    const drawer = document.getElementById("mobile-drawer");
    const backdrop = document.getElementById("mobile-drawer-backdrop");
    const backTopBtn = document.getElementById("back-to-top-btn");

    function setDrawer(open) {
      if (!drawer || !backdrop || !openDrawerBtn) return;
      drawer.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-open", open);
      drawer.setAttribute("aria-hidden", String(!open));
      openDrawerBtn.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
    }

    if (openDrawerBtn) openDrawerBtn.addEventListener("click", () => setDrawer(true));
    if (closeDrawerBtn) closeDrawerBtn.addEventListener("click", () => setDrawer(false));
    if (backdrop) backdrop.addEventListener("click", () => setDrawer(false));

    document.querySelectorAll("[data-mobile-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-mobile-toggle");
        const submenu = document.getElementById(targetId);
        if (!submenu) return;
        const expanded = submenu.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(expanded));
      });
    });

    if (drawer) {
      drawer.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setDrawer(false));
      });
    }

    function onScroll() {
      const y = window.scrollY || window.pageYOffset;
      if (header) header.classList.toggle("is-scrolled", y > 16);
      if (backTopBtn) backTopBtn.classList.toggle("is-visible", y > 360);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (backTopBtn) {
      backTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    document.addEventListener("click", (e) => {
      const closeTarget = e.target.closest("[data-close-modal]");
      if (closeTarget) {
        closeModal(closeTarget.getAttribute("data-close-modal"));
      }
      if (e.target.classList.contains("modal-backdrop")) {
        e.target.classList.remove("is-open");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        setDrawer(false);
        closeModal("search-modal");
        closeModal("info-modal");
        const a11yPanel = document.getElementById("a11y-panel");
        if (a11yPanel) a11yPanel.classList.remove("is-open");
      }
    });

    const normalizeWa = (raw) => {
      const digits = String(raw || "").replace(/[^0-9]/g, "");
      if (!digits) return "";
      return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
    };

    window.getBalmonWhatsappUrl = function () {
      const waNum = normalizeWa(CONFIG.whatsappNumber);
      if (!waNum) return "";
      const waMsg = (
        CONFIG.whatsappMessage ||
        "Assalamu'alaikum warahmatullahi wabarakatuh.\n\nYth. Bapak/Ibu Admin Balai Monitor Spektrum Frekuensi Radio Kelas II Padang,\n\nPerkenalkan, saya ingin menghubungi pihak Balai Monitor Spektrum Frekuensi Radio Kelas II Padang untuk memperoleh informasi lebih lanjut terkait layanan atau keperluan yang ingin saya sampaikan.\n\nMohon kiranya Bapak/Ibu berkenan memberikan informasi dan arahan lebih lanjut.\n\nAtas perhatian dan bantuan Bapak/Ibu, saya ucapkan terima kasih.\n\nWassalamu'alaikum warahmatullahi wabarakatuh."
      ).trim();
      return waMsg
        ? `https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}`
        : `https://wa.me/${waNum}`;
    };

    const waBtn = document.getElementById("wa-float-btn");
    if (waBtn) {
      waBtn.addEventListener("click", () => {
        const waUrl = window.getBalmonWhatsappUrl();
        const officialEmail = CONFIG.email || "upt_padang@postel.go.id";
        if (waUrl) {
          window.open(waUrl, "_blank", "noopener,noreferrer");
        } else {
          window.openBalmonModal(
            "Saluran Komunikasi Resmi",
            `<p>Layanan komunikasi resmi <strong>${window.escapeHtml(CONFIG.headerName || "Balai Monitor SFRID Kelas II Padang")}</strong> tersedia melalui email resmi dan portal kontak.</p>
             <p style="margin-bottom:1rem;">Email Resmi: <a href="mailto:${window.escapeHtml(officialEmail)}" style="color:var(--color-blue-600);font-weight:600;text-decoration:underline;">${window.escapeHtml(officialEmail)}</a></p>
             <div style="display:flex;flex-wrap:wrap;gap:0.65rem;">
               <a class="btn btn--primary" href="kontak.html">Buka Halaman Kontak</a>
               <a class="btn btn--outline" href="mailto:${window.escapeHtml(officialEmail)}">Kirim Email</a>
             </div>`
          );
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     Shared Helper: Document Preview & Lightbox
     ------------------------------------------------------------------------ */
  window.handleDocumentAction = function (docTitle, pdfUrl, actionType) {
    if (pdfUrl) {
      if (actionType === "download") {
        const a = document.createElement("a");
        a.href = pdfUrl;
        a.download = "";
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        window.open(pdfUrl, "_blank", "noopener,noreferrer");
      }
      return;
    }

    window.openBalmonModal(
      actionType === "download" ? "Unduh Dokumen PDF" : "Pratinjau Dokumen",
      `<p>Berkas PDF untuk <strong>${window.escapeHtml(docTitle)}</strong> belum tersedia untuk diunduh saat ini.</p>
       <p style="color:var(--text-muted);font-size:0.9rem;">Dokumen resmi akan tersedia secara otomatis setelah dipublikasikan oleh administrator instansi.</p>`
    );
  };

  window.openGalleryLightbox = function (item) {
    if (!item) return;
    window.openBalmonModal(
      item.title,
      `<div style="border-radius:12px;overflow:hidden;border:1px solid var(--border-color);margin-bottom:1rem;">
         <img src="${item.image}" alt="${window.escapeHtml(item.title)}" style="width:100%;max-height:58vh;object-fit:contain;background:#061326;" />
       </div>
       <span class="badge badge--blue" style="margin-bottom:0.5rem;">${window.escapeHtml(item.category)} • ${window.escapeHtml(item.year)}</span>
       <p style="color:var(--text-body);">${window.escapeHtml(item.caption)}</p>`
    );
  };

  window.escapeHtml = function (str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  function initRevealAndLoader() {
    const loader = document.getElementById("page-loader");
    const hideLoader = () => {
      if (loader) loader.classList.add("is-hidden");
    };
    window.addEventListener("load", hideLoader);
    setTimeout(hideLoader, 650);

    const reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && reveals.length) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );
      reveals.forEach((el) => observer.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add("is-visible"));
    }
  }

  async function hydrateLiveSiteSettings() {
    if (!window.BalmonSupabase || !window.BalmonSupabase.isConfigured()) return;
    try {
      const s = await window.BalmonSupabase.fetchPublicSettings();
      if (!s) return;
      if (s.official_email) CONFIG.email = s.official_email;
      if (s.office_address) CONFIG.address = s.office_address;
      if (s.service_hours) CONFIG.serviceHours = s.service_hours;
      const rawPrimaryWa = (s.whatsapp_number || "").trim();
      const rawFallbackWa = (s.official_whatsapp_number || "").trim();
      const chosenWa = (rawPrimaryWa || rawFallbackWa).replace(/[^0-9]/g, "");
      const normalizedWa = chosenWa.startsWith("0") ? `62${chosenWa.slice(1)}` : chosenWa;
      if (/^628[0-9]{7,13}$/.test(normalizedWa) && normalizedWa !== ["62853", "35477338"].join("")) {
        CONFIG.whatsappNumber = normalizedWa;
      }
      if (typeof window.getBalmonWhatsappUrl === "function") {
        const updatedWaUrl = window.getBalmonWhatsappUrl();
        if (updatedWaUrl) {
          document.querySelectorAll('a[data-wa-official-link="true"]').forEach((el) => {
            el.setAttribute("href", updatedWaUrl);
          });
        }
      }
      if (s.sp4n_lapor_url) CONFIG.sp4nLaporUrl = s.sp4n_lapor_url;
      if (CONFIG.socialMedia) {
        if (s.instagram_url) CONFIG.socialMedia.instagram = s.instagram_url;
        if (s.instagram_handle) CONFIG.socialMedia.instagramHandle = s.instagram_handle;
        if (s.facebook_url) CONFIG.socialMedia.facebook = s.facebook_url;
      }
      renderFooter();

      if (s.announcement_banner && s.announcement_banner.trim()) {
        const headerEl = document.getElementById("site-header");
        if (headerEl && !document.getElementById("site-announcement-bar")) {
          const bar = document.createElement("div");
          bar.id = "site-announcement-bar";
          bar.style.cssText =
            "background:var(--color-navy-900);color:#fff;padding:0.55rem 1rem;font-size:0.85rem;text-align:center;border-bottom:2px solid var(--color-cyan-500);";
          bar.textContent = s.announcement_banner.trim();
          headerEl.insertAdjacentElement("beforebegin", bar);
        }
      }
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    renderHeader();
    renderFooter();
    renderFloatingAndModals();
    initNavigationInteractions();
    initSocialDeepLinking();
    initSearch();
    initAccessibility();
    initRevealAndLoader();
    hydrateLiveSiteSettings();
  });
})();
