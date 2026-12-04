/* ==========================================================================
   BERITA & INFORMASI — INTEGRASI RESMI INSTAGRAM (@balmonsfrid_padang)
   - Tanpa scraping & tanpa postingan fiktif
   - Mendukung Instagram Graph API, Embed Resmi (blockquote), dan tautan langsung
   ========================================================================== */

(function () {
  "use strict";

  function getInstagramConfig() {
    const siteCfg = window.BALMON_DATA?.siteConfig || {};
    const igCfg = siteCfg.instagramConfig || {};
    const smCfg = siteCfg.socialMedia || {};
    return {
      handle: igCfg.handle || smCfg.instagramHandle || "@balmonsfrid_padang",
      profileUrl: igCfg.profileUrl || smCfg.instagram || "https://www.instagram.com/balmonsfrid_padang/",
      deepLink: smCfg.instagramDeepLink || "instagram://user?username=balmonsfrid_padang",
      accessToken: (igCfg.graphApiAccessToken || "").trim(),
      userId: (igCfg.graphApiUserId || "").trim(),
      maxPosts: Number(igCfg.maxPosts || 6),
      officialEmbedUrls: Array.isArray(igCfg.officialEmbedUrls) ? igCfg.officialEmbedUrls.filter(Boolean) : []
    };
  }

  function formatIndoDate(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function renderOfficialFallbackShowcase(host, cfg, statusNote) {
    const igIcon = window.getBalmonIcon ? window.getBalmonIcon("instagramOfficial") : "";
    const extIcon = window.getBalmonIcon ? window.getBalmonIcon("externalLink") : "";

    host.innerHTML = `
      <div class="ig-integration-card">
        <div class="ig-integration-card__main">
          <div class="ig-profile-badge">
            <span class="ig-profile-badge__icon">${igIcon}</span>
            <div>
              <div class="ig-profile-badge__label">Kanal Publikasi Resmi Instagram</div>
              <div class="ig-profile-badge__handle">${window.escapeHtml(cfg.handle)}</div>
            </div>
          </div>
          <h3 class="ig-integration-card__title">
            Berita, Informasi Kegiatan &amp; Edukasi Publik Terhubung dengan Instagram Resmi
          </h3>
          <p class="ig-integration-card__desc">
            Seluruh pembaruan berita kegiatan monitoring spektrum frekuensi radio, sosialisasi regulasi, pelaksanaan Ujian Negara Amatir Radio (UNAR), serta informasi layanan publik Balai Monitor SFRID Kelas II Padang dipublikasikan melalui akun Instagram resmi <strong>${window.escapeHtml(cfg.handle)}</strong>.
          </p>
          <div class="ig-integration-card__actions">
            <a
              class="btn btn--instagram btn--lg"
              href="${window.escapeHtml(cfg.profileUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              data-social-deeplink="${window.escapeHtml(cfg.deepLink)}"
              data-social-fallback="${window.escapeHtml(cfg.profileUrl)}"
            >
              ${igIcon}
              <span>Lihat Berita di Instagram</span>
              ${extIcon}
            </a>
            <a class="btn btn--outline" href="publikasi.html?tab=galeri">
              Lihat Galeri Kegiatan
            </a>
          </div>
        </div>

        <div class="ig-integration-card__aside">
          <div class="ig-status-box">
            <div class="ig-status-box__title">Status Integrasi Feed Resmi</div>
            <p class="ig-status-box__text">
              ${window.escapeHtml(statusNote || "Struktur integrasi Instagram Graph API & Official Embed telah disiapkan. Untuk menampilkan feed otomatis di website, pengelola dapat mengisi kredensial resmi pada konfigurasi.")}
            </p>
            <ul class="ig-status-box__list">
              <li>Akun Resmi: <strong>${window.escapeHtml(cfg.handle)}</strong></li>
              <li>Metode Didukung: <span>Instagram Graph API / Official Embed</span></li>
              <li>Kebijakan Data: <span>Tanpa scraping &amp; tanpa konten fiktif</span></li>
            </ul>
          </div>
        </div>
      </div>`;
  }

  function loadInstagramEmbedScript() {
    if (window.instgrm && window.instgrm.Embeds) {
      window.instgrm.Embeds.process();
      return;
    }
    if (document.querySelector('script[src*="instagram.com/embed.js"]')) return;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.instagram.com/embed.js";
    document.body.appendChild(s);
  }

  function renderOfficialEmbeds(host, cfg) {
    const igIcon = window.getBalmonIcon ? window.getBalmonIcon("instagramOfficial") : "";
    const embedsHtml = cfg.officialEmbedUrls
      .slice(0, cfg.maxPosts)
      .map(
        (url) => `
        <div class="ig-embed-item">
          <blockquote class="instagram-media" data-instgrm-captioned data-instgrm-permalink="${window.escapeHtml(url)}" data-instgrm-version="14" style="margin:0 auto; width:100%;">
            <a href="${window.escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Lihat kiriman di Instagram</a>
          </blockquote>
        </div>`
      )
      .join("");

    host.innerHTML = `
      <div class="ig-feed-header">
        <div class="ig-profile-badge">
          <span class="ig-profile-badge__icon">${igIcon}</span>
          <div>
            <div class="ig-profile-badge__label">Feed Resmi Terhubung</div>
            <div class="ig-profile-badge__handle">${window.escapeHtml(cfg.handle)}</div>
          </div>
        </div>
        <a class="btn btn--instagram btn--sm" href="${window.escapeHtml(cfg.profileUrl)}" target="_blank" rel="noopener noreferrer" data-social-deeplink="${window.escapeHtml(cfg.deepLink)}" data-social-fallback="${window.escapeHtml(cfg.profileUrl)}">
          ${igIcon}
          <span>Lihat Berita di Instagram</span>
        </a>
      </div>
      <div class="ig-embeds-grid">${embedsHtml}</div>`;

    loadInstagramEmbedScript();
  }

  async function fetchAndRenderGraphApi(host, cfg, limit) {
    const endpoint = `https://graph.instagram.com/v21.0/${encodeURIComponent(cfg.userId)}/media?fields=id,caption,media_type,media_url,permalink,thumbnail_url,timestamp&limit=${limit}&access_token=${encodeURIComponent(cfg.accessToken)}`;
    const res = await fetch(endpoint);
    if (!res.ok) {
      throw new Error(`Instagram Graph API status ${res.status}`);
    }
    const payload = await res.json();
    const posts = Array.isArray(payload.data) ? payload.data : [];
    if (!posts.length) {
      renderOfficialFallbackShowcase(host, cfg, "Belum ada postingan yang diterima dari Instagram Graph API.");
      return;
    }

    const igIcon = window.getBalmonIcon ? window.getBalmonIcon("instagramOfficial") : "";
    const extIcon = window.getBalmonIcon ? window.getBalmonIcon("externalLink") : "";

    host.innerHTML = `
      <div class="ig-feed-header">
        <div class="ig-profile-badge">
          <span class="ig-profile-badge__icon">${igIcon}</span>
          <div>
            <div class="ig-profile-badge__label">Instagram Resmi Terintegrasi</div>
            <div class="ig-profile-badge__handle">${window.escapeHtml(cfg.handle)}</div>
          </div>
        </div>
        <a class="btn btn--instagram btn--sm" href="${window.escapeHtml(cfg.profileUrl)}" target="_blank" rel="noopener noreferrer">
          ${igIcon}
          <span>Lihat Berita di Instagram</span>
        </a>
      </div>
      <div class="news-grid">
        ${posts
          .map((post) => {
            const imgSrc = post.media_type === "VIDEO" ? post.thumbnail_url || post.media_url : post.media_url;
            const rawCaption = (post.caption || "Publikasi resmi Balai Monitor SFRID Kelas II Padang").trim();
            const shortCaption = rawCaption.length > 150 ? `${rawCaption.slice(0, 147)}...` : rawCaption;
            const dateStr = formatIndoDate(post.timestamp);
            return `
              <article class="news-card">
                <a class="news-card__thumb" href="${window.escapeHtml(post.permalink)}" target="_blank" rel="noopener noreferrer">
                  <img src="${window.escapeHtml(imgSrc)}" alt="${window.escapeHtml(shortCaption)}" loading="lazy" />
                </a>
                <div class="news-card__body">
                  <div class="news-card__meta">
                    <span class="badge badge--blue">${window.escapeHtml(cfg.handle)}</span>
                    ${dateStr ? `<span>${window.escapeHtml(dateStr)}</span>` : ""}
                  </div>
                  <p class="news-card__excerpt" style="color:var(--text-heading);font-weight:500;">${window.escapeHtml(shortCaption)}</p>
                  <a class="service-card__link" href="${window.escapeHtml(post.permalink)}" target="_blank" rel="noopener noreferrer">
                    <span>Buka di Instagram</span>
                    ${extIcon}
                  </a>
                </div>
              </article>`;
          })
          .join("")}
      </div>`;
  }

  async function renderInstagramNewsSection(host, options = {}) {
    if (!host) return;
    const cfg = getInstagramConfig();
    const limit = Number(options.limit || cfg.maxPosts || 6);

    if (cfg.accessToken && cfg.userId) {
      host.innerHTML = `<div class="empty-state">Memuat berita resmi dari Instagram ${window.escapeHtml(cfg.handle)}...</div>`;
      try {
        await fetchAndRenderGraphApi(host, cfg, limit);
        return;
      } catch (_) {
        renderOfficialFallbackShowcase(
          host,
          cfg,
          "Koneksi otomatis Instagram Graph API belum dapat diakses atau token perlu diperbarui. Gunakan tombol di samping untuk membuka akun resmi secara langsung."
        );
        return;
      }
    }

    if (cfg.officialEmbedUrls.length) {
      renderOfficialEmbeds(host, cfg);
      return;
    }

    renderOfficialFallbackShowcase(
      host,
      cfg,
      "Integrasi feed otomatis membutuhkan token Instagram Graph API resmi atau daftar URL postingan resmi pada assets/js/data.js. Sementara itu, masyarakat dapat langsung mengakses pembaruan melalui tombol Lihat Berita di Instagram."
    );
  }

  window.BalmonInstagramFeed = {
    render: renderInstagramNewsSection,
    getConfig: getInstagramConfig
  };
})();
