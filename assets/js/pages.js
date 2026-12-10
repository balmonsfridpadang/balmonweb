/* ==========================================================================
   INNER PAGES SCRIPT: PROFIL (PETA INTERAKTIF 19 WILAYAH), LAYANAN, KONTAK
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.BALMON_DATA || {};
  const CONFIG = DATA.siteConfig || {};

  function getMapsEmbedUrl(queryOverride) {
    const mapsCfg = CONFIG.mapsConfig || {};
    const query = encodeURIComponent(queryOverride || mapsCfg.regionQuery || "Provinsi Sumatera Barat, Indonesia");
    const apiKey = (mapsCfg.googleMapsEmbedApiKey || "").trim();
    if (apiKey) {
      return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(apiKey)}&q=${query}&zoom=8`;
    }
    return `https://maps.google.com/maps?q=${query}&t=&z=8&ie=UTF8&iwloc=&output=embed`;
  }

  function getOpenMapsUrl(queryOverride) {
    if (queryOverride) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryOverride)}`;
    }
    const mapsCfg = CONFIG.mapsConfig || {};
    return mapsCfg.openMapsUrl || "https://www.google.com/maps/search/?api=1&query=Provinsi+Sumatera+Barat+Indonesia";
  }

  function observeDynamicReveals(root) {
    if (!root) return;
    const reveals = root.querySelectorAll(".reveal");
    if (!reveals.length) return;

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 }
      );
      reveals.forEach((el) => observer.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add("is-visible"));
    }
  }

  function getStaffAvatarSvg() {
    return `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20 21a8 8 0 0 0-16 0" />
        <circle cx="12" cy="8" r="4.5" />
      </svg>`;
  }

  function loadImageAsset(img) {
    return new Promise((resolve) => {
      if (!img) {
        resolve(false);
        return;
      }
      const finish = () => {
        const ok = img.naturalWidth > 0;
        if (ok && typeof img.decode === "function") {
          img.decode().then(() => resolve(true)).catch(() => resolve(true));
        } else {
          resolve(ok);
        }
      };
      if (img.complete) {
        finish();
        return;
      }
      img.addEventListener("load", finish, { once: true });
      img.addEventListener("error", () => resolve(false), { once: true });
    });
  }

  function hydrateStaffPhotos(root) {
    if (!root) return;
    if (root._headPhotoTimer) {
      window.clearInterval(root._headPhotoTimer);
      root._headPhotoTimer = null;
    }

    root.querySelectorAll(".staff-card__photo-frame").forEach((frame) => {
      const baseImg = frame.querySelector(".staff-card__photo--base, .staff-card__photo");
      const overlayImg = frame.querySelector(".staff-card__photo--overlay");
      if (!baseImg) return;

      loadImageAsset(baseImg).then((baseOk) => {
        if (baseOk) {
          frame.classList.add("has-photo");
          frame.classList.remove("is-missing");
        } else {
          baseImg.style.display = "none";
          frame.classList.remove("has-photo");
          frame.classList.add("is-missing");
        }

        if (!overlayImg || frame.getAttribute("data-photo-rotator") !== "true") return;

        loadImageAsset(overlayImg).then((overlayOk) => {
          if (!overlayOk) {
            overlayImg.style.display = "none";
            return;
          }
          if (!baseOk) {
            frame.classList.add("has-photo");
            frame.classList.remove("is-missing");
            overlayImg.classList.add("is-active");
            return;
          }

          let showSecond = false;
          root._headPhotoTimer = window.setInterval(() => {
            if (!document.body.contains(overlayImg)) {
              window.clearInterval(root._headPhotoTimer);
              root._headPhotoTimer = null;
              return;
            }
            showSecond = !showSecond;
            overlayImg.classList.toggle("is-active", showSecond);
          }, 5000);
        });
      });
    });
  }

  function renderOrganizationStructure(orgData) {
    const host = document.getElementById("org-structure-chart");
    if (!host || !orgData || !orgData.head || !orgData.subhead) return;

    const teams = Array.isArray(orgData.teams) ? orgData.teams : [];
    host.innerHTML = `
      <div class="org-tier org-tier--head">
        <article class="org-node org-node--head reveal">
          <div class="org-node__tier-badge">Pimpinan Unit</div>
          <div class="org-node__role">${window.escapeHtml(orgData.head.levelLabel || "Pimpinan Unit Pelaksana Teknis")}</div>
          <h3 class="org-node__name">${window.escapeHtml(orgData.head.title)}</h3>
          <div class="org-node__person">${window.escapeHtml(orgData.head.name)}</div>
        </article>
      </div>

      <div class="org-connector-vertical" aria-hidden="true"></div>

      <div class="org-tier org-tier--subhead">
        <article class="org-node org-node--subhead reveal">
          <div class="org-node__tier-badge org-node__tier-badge--blue">${window.escapeHtml(orgData.subhead.levelLabel || "Kesekretariatan")}</div>
          <h3 class="org-node__name">${window.escapeHtml(orgData.subhead.title)}</h3>
          <div class="org-node__person">${window.escapeHtml(orgData.subhead.name)}</div>
        </article>
      </div>

      <div class="org-connector-vertical org-connector-vertical--stem" aria-hidden="true"></div>

      <div class="org-branches-grid">
        ${teams
          .map(
            (team) => `
          <div class="org-branch-col">
            <article class="org-node org-node--team reveal">
              <div class="org-node__tier-badge org-node__tier-badge--subtle">${window.escapeHtml(team.levelLabel || "Tim Pelaksana")}</div>
              <h3 class="org-node__name">${window.escapeHtml(team.teamName)}</h3>
              <div class="org-node__leader">
                <span class="org-node__leader-label">Ketua Tim</span>
                <strong class="org-node__leader-name">${window.escapeHtml(team.leaderName)}</strong>
              </div>
            </article>
          </div>`
          )
          .join("")}
      </div>
    `;

    observeDynamicReveals(host);
    centerOrgChartScroll(host);
  }

  function centerOrgChartScroll(host) {
    if (!host) return;
    const scroller = host.closest(".org-chart-scroll");
    if (!scroller) return;

    window.requestAnimationFrame(() => {
      const overflow = scroller.scrollWidth - scroller.clientWidth;
      if (overflow > 8) {
        scroller.scrollLeft = Math.round(overflow / 2);
      }
    });
  }

  function getChevronDownSvg() {
    return `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="6 9 12 15 18 9"></polyline>
      </svg>
    `;
  }

  function renderStaffPhotoCard({ badge, name, role, photo, photos, variantClass, toggle }) {
    const safeName = window.escapeHtml(name);
    const safeRole = window.escapeHtml(role);
    const photoList = (Array.isArray(photos) && photos.length ? photos : photo ? [photo] : []).filter(Boolean);
    const hasRotator = photoList.length > 1;
    const avatarSvg = getStaffAvatarSvg();

    const photoTags = photoList.length
      ? hasRotator
        ? `<img class="staff-card__photo staff-card__photo--base is-active" src="${window.escapeHtml(photoList[0])}" alt="Foto ${safeName} — ${safeRole}" loading="eager" decoding="async" />
           <img class="staff-card__photo staff-card__photo--overlay" src="${window.escapeHtml(photoList[1])}" alt="Foto ${safeName} — ${safeRole}" loading="eager" decoding="async" aria-hidden="true" />`
        : `<img class="staff-card__photo staff-card__photo--base is-active" src="${window.escapeHtml(photoList[0])}" alt="Foto ${safeName} — ${safeRole}" loading="eager" decoding="async" />`
      : "";

    const innerContent = `
      <div class="staff-card__photo-frame"${hasRotator ? ' data-photo-rotator="true"' : ""}>
        <div class="staff-card__placeholder" aria-hidden="true">
          ${avatarSvg}
          <span class="staff-card__placeholder-text">Foto Resmi</span>
        </div>
        ${photoTags}
      </div>
      <span class="staff-card__badge">${window.escapeHtml(badge)}</span>
      ${
        toggle
          ? `<span class="staff-card__name" role="heading" aria-level="3">${safeName}</span>
             <span class="staff-card__role">${safeRole}</span>
             <span class="staff-card__toggle-hint">
               <span class="staff-card__toggle-text">Lihat ${window.escapeHtml(toggle.entityLabel)} (${toggle.count})</span>
               <span class="staff-card__toggle-chevron" aria-hidden="true">${getChevronDownSvg()}</span>
             </span>`
          : `<h3 class="staff-card__name">${safeName}</h3>
             <p class="staff-card__role">${safeRole}</p>`
      }
    `;

    if (toggle) {
      const safePanelId = window.escapeHtml(toggle.panelId);
      const safeLabel = window.escapeHtml(toggle.entityLabel);
      return `
        <button
          type="button"
          class="staff-card staff-card--interactive ${variantClass} reveal"
          aria-expanded="false"
          aria-controls="${safePanelId}"
          data-staff-toggle="${safePanelId}"
          data-entity-label="${safeLabel}"
          data-member-count="${Number(toggle.count) || 0}"
        >
          ${innerContent}
        </button>
      `;
    }

    return `
      <article class="staff-card ${variantClass} reveal">
        ${innerContent}
      </article>
    `;
  }

  function renderStaffMembersList(members, options) {
    const list = Array.isArray(members) ? members : [];
    const opts = options || {};
    const title = window.escapeHtml(opts.title || "Anggota Tim");
    const isSubhead = Boolean(opts.isSubhead);
    const safePanelId = window.escapeHtml(opts.panelId || "");
    const branchClass = isSubhead ? "staff-members-branch staff-members-branch--subhead" : "staff-members-branch";
    const boxClass = isSubhead ? "staff-members-box staff-members-box--subhead" : "staff-members-box";
    const listClass = isSubhead ? "staff-members-list staff-members-list--grid" : "staff-members-list";

    const boxInner = !list.length
      ? `
        <div class="${boxClass}">
          <div class="staff-members-box__header">
            <span class="staff-members-box__title">${title}</span>
            <span class="staff-members-box__count">Tim Pelaksana</span>
          </div>
          <div class="staff-members-placeholder">
            <strong>Daftar Anggota Tim</strong>
            Daftar pegawai pelaksana tim ini akan ditampilkan sesuai pembaruan data kepegawaian resmi.
          </div>
        </div>
      `
      : `
        <div class="${boxClass}">
          <div class="staff-members-box__header">
            <span class="staff-members-box__title">${title}</span>
            <span class="staff-members-box__count">${list.length} Pegawai</span>
          </div>
          <ol class="${listClass}">
            ${list
              .map((member, idx) => {
                const rawName = typeof member === "string" ? member : member && member.name ? member.name : "";
                const mName = window.escapeHtml(rawName);
                const mRole = member && member.role ? window.escapeHtml(member.role) : "";
                return `
                  <li class="staff-member-item">
                    <span class="staff-member-item__num" aria-hidden="true">${idx + 1}</span>
                    <div class="staff-member-item__info">
                      <div class="staff-member-item__name">${mName}</div>
                      ${mRole ? `<div class="staff-member-item__role">${mRole}</div>` : ""}
                    </div>
                  </li>
                `;
              })
              .join("")}
          </ol>
        </div>
      `;

    return `
      <div class="staff-members-collapse" id="${safePanelId}" aria-hidden="true" data-staff-panel="${safePanelId}">
        <div class="staff-members-collapse__inner">
          <div class="${branchClass}">
            ${boxInner}
          </div>
        </div>
      </div>
    `;
  }

  function syncStaffCardHeights(host) {
    if (!host) return;
    const teamCards = Array.from(host.querySelectorAll(".staff-card--team"));

    teamCards.forEach((el) => {
      el.style.minHeight = "";
    });

    const branchesGrid = host.querySelector(".org-branches-grid");
    if (branchesGrid && window.getComputedStyle(branchesGrid).display !== "grid") return;

    const maxCardHeight = teamCards.reduce((max, el) => Math.max(max, el.getBoundingClientRect().height), 0);
    if (maxCardHeight > 0) {
      teamCards.forEach((el) => {
        el.style.minHeight = `${Math.ceil(maxCardHeight)}px`;
      });
    }
  }

  function bindStaffOrgChartToggles(host) {
    if (!host || host.dataset.togglesBound === "true") return;
    host.dataset.togglesBound = "true";

    host.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-staff-toggle]");
      if (!btn || !host.contains(btn)) return;

      const panelId = btn.getAttribute("data-staff-toggle");
      if (!panelId) return;
      const panel = document.getElementById(panelId);
      if (!panel) return;

      const isExpanded = btn.getAttribute("aria-expanded") === "true";
      const nextExpanded = !isExpanded;

      btn.setAttribute("aria-expanded", String(nextExpanded));
      btn.classList.toggle("is-open", nextExpanded);
      panel.classList.toggle("is-open", nextExpanded);
      panel.setAttribute("aria-hidden", String(!nextExpanded));

      const textEl = btn.querySelector(".staff-card__toggle-text");
      if (textEl) {
        const entityLabel = btn.getAttribute("data-entity-label") || "Anggota";
        const count = btn.getAttribute("data-member-count") || "0";
        textEl.textContent = nextExpanded
          ? `Tutup ${entityLabel} (${count})`
          : `Lihat ${entityLabel} (${count})`;
      }
    });
  }

  function renderStaffOrgChart(orgData) {
    const host = document.getElementById("staff-org-chart");
    if (!host || !orgData || !orgData.head || !orgData.subhead) return;

    const teams = Array.isArray(orgData.teams) ? orgData.teams : [];
    const subheadMembers = Array.isArray(orgData.subhead.members) ? orgData.subhead.members : [];
    const subheadPanelId = "staff-panel-subhead";

    host.innerHTML = `
      <div class="org-tier org-tier--head">
        ${renderStaffPhotoCard({
          badge: "Kepala Balmon",
          name: orgData.head.name,
          role: orgData.head.title,
          photo: orgData.head.photo,
          photos: orgData.head.photos,
          variantClass: "staff-card--head"
        })}
      </div>

      <div class="org-connector-vertical" aria-hidden="true"></div>

      <div class="org-tier org-tier--subhead org-tier--subhead-with-staff">
        ${renderStaffPhotoCard({
          badge: "Pejabat Struktural",
          name: orgData.subhead.name,
          role: orgData.subhead.title,
          photo: orgData.subhead.photo,
          variantClass: "staff-card--subhead",
          toggle: subheadMembers.length
            ? {
                panelId: subheadPanelId,
                entityLabel: "Staf",
                count: subheadMembers.length
              }
            : null
        })}
        ${
          subheadMembers.length
            ? renderStaffMembersList(subheadMembers, {
                panelId: subheadPanelId,
                title: orgData.subhead.membersTitle || "Staf Pelaksana Subbagian Tata Usaha",
                isSubhead: true
              })
            : ""
        }
      </div>

      <div class="org-connector-vertical org-connector-vertical--stem" aria-hidden="true"></div>

      <div class="org-branches-grid">
        ${teams
          .map((team, idx) => {
            const members = Array.isArray(team.members) ? team.members : [];
            const teamSlug = team.id ? String(team.id).replace(/[^a-zA-Z0-9_-]/g, "") : `team-${idx + 1}`;
            const panelId = `staff-panel-${teamSlug}`;
            return `
          <div class="org-branch-col">
            ${renderStaffPhotoCard({
              badge: "Ketua Tim",
              name: team.leaderName,
              role: team.leaderRole,
              photo: team.photo,
              variantClass: "staff-card--team",
              toggle: {
                panelId,
                entityLabel: "Anggota",
                count: members.length
              }
            })}
            ${renderStaffMembersList(members, { panelId })}
          </div>`;
          })
          .join("")}
      </div>
    `;

    bindStaffOrgChartToggles(host);
    hydrateStaffPhotos(host);
    observeDynamicReveals(host);
    syncStaffCardHeights(host);
    centerOrgChartScroll(host);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => syncStaffCardHeights(host)).catch(() => {});
    }

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => syncStaffCardHeights(host), 100);
    });
  }

  function initProfilPage() {
    renderOrganizationStructure(DATA.organizationData);
    renderStaffOrgChart(DATA.organizationData);

    const regionHost = document.getElementById("coverage-regions-grid");
    const mapFrameHost = document.getElementById("wilayah-map-frame-host");
    const openMapsBtn = document.getElementById("open-sumbar-gmaps-btn");
    const resetMapBtn = document.getElementById("reset-map-view-btn");
    const activeRegionLabel = document.getElementById("map-active-region-label");

    const regions = Array.isArray(DATA.coverageRegionDetails) && DATA.coverageRegionDetails.length
      ? DATA.coverageRegionDetails
      : (DATA.coverageRegions || []).map((name) => ({
          name,
          capital: name,
          lat: -0.9471,
          lng: 100.4172,
          zoom: 9
        }));

    if (regionHost) {
      regionHost.innerHTML = regions
        .map(
          (reg, idx) => `
          <button
            type="button"
            class="region-chip region-chip-btn"
            data-region-index="${idx}"
            aria-pressed="false"
            title="Tampilkan lokasi ${window.escapeHtml(reg.name)} pada peta"
          >
            <span class="region-chip__icon">${window.getBalmonIcon("mapPin")}</span>
            <span class="region-chip__text">
              <span class="region-chip__name">${window.escapeHtml(reg.name)}</span>
              ${reg.capital && reg.capital !== reg.name ? `<small class="region-chip__sub">${window.escapeHtml(reg.capital)}</small>` : ""}
            </span>
          </button>`
        )
        .join("");
    }

    if (openMapsBtn) {
      openMapsBtn.href = getOpenMapsUrl();
    }

    if (!mapFrameHost) return;

    let leafletMap = null;
    let activeMarker = null;
    let overviewMarkersLayer = null;
    let geoJsonLayer = null;
    let sumbarBounds = null;

    function updateRegionSelectionUI(selectedIndex) {
      if (!regionHost) return;
      regionHost.querySelectorAll(".region-chip-btn").forEach((btn) => {
        const isSelected = Number(btn.getAttribute("data-region-index")) === selectedIndex;
        btn.classList.toggle("is-active", isSelected);
        btn.setAttribute("aria-pressed", String(isSelected));
      });
    }

    function selectRegion(idx) {
      const reg = regions[idx];
      if (!reg) return;

      updateRegionSelectionUI(idx);
      if (activeRegionLabel) {
        activeRegionLabel.textContent = `${reg.name} (${reg.capital})`;
      }
      if (openMapsBtn) {
        openMapsBtn.href = getOpenMapsUrl(`${reg.name}, Sumatera Barat, Indonesia`);
      }

      if (leafletMap && window.L) {
        leafletMap.stop();
        leafletMap.flyTo([reg.lat, reg.lng], reg.zoom || 11, {
          animate: true,
          duration: 0.95
        });

        const popupHtml = `
          <div class="balmon-map-popup">
            <strong>${window.escapeHtml(reg.name)}</strong>
            <span>Pusat Wilayah: ${window.escapeHtml(reg.capital)}</span>
            <small>Koordinat: ${reg.lat.toFixed(4)}, ${reg.lng.toFixed(4)}</small>
          </div>`;

        if (!activeMarker) {
          const activePinIcon = window.L.divIcon({
            className: "balmon-map-pin-wrap",
            html: '<div class="balmon-map-pin"><span class="balmon-map-pin__pulse"></span><span class="balmon-map-pin__core"></span></div>',
            iconSize: [28, 28],
            iconAnchor: [14, 14],
            popupAnchor: [0, -14]
          });
          activeMarker = window.L.marker([reg.lat, reg.lng], { icon: activePinIcon }).addTo(leafletMap);
          activeMarker.bindPopup(popupHtml);
        } else {
          activeMarker.setLatLng([reg.lat, reg.lng]);
          activeMarker.setPopupContent(popupHtml);
        }
        activeMarker.openPopup();
      } else {
        mapFrameHost.innerHTML = `
          <iframe
            class="work-map-iframe"
            src="${window.escapeHtml(getMapsEmbedUrl(`${reg.name}, Sumatera Barat, Indonesia`))}"
            title="Peta ${window.escapeHtml(reg.name)}"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen
          ></iframe>`;
      }
    }

    function resetToAllRegions() {
      updateRegionSelectionUI(-1);
      if (activeRegionLabel) {
        activeRegionLabel.textContent = "Provinsi Sumatera Barat (19 Kab/Kota)";
      }
      if (openMapsBtn) {
        openMapsBtn.href = getOpenMapsUrl();
      }

      if (leafletMap && window.L) {
        leafletMap.stop();
        if (activeMarker) {
          activeMarker.closePopup();
          leafletMap.removeLayer(activeMarker);
          activeMarker = null;
        }
        if (sumbarBounds) {
          leafletMap.flyToBounds(sumbarBounds, { padding: [28, 28], maxZoom: 9, animate: true, duration: 0.95 });
        } else {
          leafletMap.flyTo([-0.85, 100.45], 8, { animate: true, duration: 0.95 });
        }
      } else {
        mapFrameHost.innerHTML = `
          <iframe
            class="work-map-iframe"
            src="${window.escapeHtml(getMapsEmbedUrl())}"
            title="Peta Interaktif Wilayah Kerja Provinsi Sumatera Barat"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen
          ></iframe>`;
      }
    }

    if (window.L) {
      mapFrameHost.innerHTML = '<div id="wilayah-leaflet-map" class="work-map-leaflet" aria-label="Peta Interaktif Sumatera Barat"></div>';
      const coords = regions.map((r) => [r.lat, r.lng]);
      sumbarBounds = window.L.latLngBounds(coords);

      leafletMap = window.L.map("wilayah-leaflet-map", {
        scrollWheelZoom: true,
        zoomControl: true
      }).fitBounds(sumbarBounds, { padding: [28, 28], maxZoom: 8 });

      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: "&copy; OpenStreetMap contributors"
      }).addTo(leafletMap);

      overviewMarkersLayer = window.L.layerGroup().addTo(leafletMap);
      regions.forEach((reg, idx) => {
        const dotMarker = window.L.circleMarker([reg.lat, reg.lng], {
          radius: 6,
          color: "#0b1f3a",
          weight: 2,
          fillColor: "#0ea5e9",
          fillOpacity: 0.9
        });
        dotMarker.bindTooltip(reg.name, { direction: "top", offset: [0, -6] });
        dotMarker.on("click", () => selectRegion(idx));
        dotMarker.addTo(overviewMarkersLayer);
      });

      const geoJsonUrl = (CONFIG.mapsConfig?.sumbarGeoJsonUrl || "").trim();
      if (geoJsonUrl) {
        fetch(geoJsonUrl)
          .then((r) => (r.ok ? r.json() : null))
          .then((geojson) => {
            if (!geojson) return;
            geoJsonLayer = window.L.geoJSON(geojson, {
              style: {
                color: "#1659b5",
                weight: 1.5,
                fillColor: "#38bdf8",
                fillOpacity: 0.12
              }
            }).addTo(leafletMap);
          })
          .catch(() => {});
      }
    } else {
      mapFrameHost.innerHTML = `
        <iframe
          class="work-map-iframe"
          src="${window.escapeHtml(getMapsEmbedUrl())}"
          title="Peta Interaktif Wilayah Kerja Provinsi Sumatera Barat"
          loading="lazy"
          referrerpolicy="no-referrer-when-downgrade"
          allowfullscreen
        ></iframe>`;
    }

    if (regionHost) {
      regionHost.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-region-index]");
        if (!btn) return;
        selectRegion(Number(btn.getAttribute("data-region-index")));
      });
    }

    if (resetMapBtn) {
      resetMapBtn.addEventListener("click", resetToAllRegions);
    }
  }

  function initLayananPage() {
    const listHost = document.getElementById("services-detail-list");
    if (!listHost) return;

    const getWhatsappUrl = () =>
      typeof window.getBalmonWhatsappUrl === "function"
        ? window.getBalmonWhatsappUrl()
        : CONFIG.whatsappNumber
          ? `https://wa.me/${String(CONFIG.whatsappNumber).replace(/[^0-9]/g, "")}`
          : "";

    const formatServiceText = (rawText) => {
      let html = window.escapeHtml(rawText || "");
      const officialEmail = CONFIG.email || "upt_padang@postel.go.id";
      const safeEmail = window.escapeHtml(officialEmail);
      const waUrl = getWhatsappUrl();

      html = html.replace(/(https:\/\/[^\s<>"')]+)/g, (match) => {
        const cleanUrl = match.replace(/[.,;:]+$/, "");
        const trailing = match.slice(cleanUrl.length);
        return `<a class="service-inline-link" href="${cleanUrl}" target="_blank" rel="noopener noreferrer">${cleanUrl}</a>${trailing}`;
      });

      html = html.replace(
        new RegExp(safeEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"),
        `<a class="service-inline-link" href="mailto:${safeEmail}">${safeEmail}</a>`
      );

      if (waUrl) {
        html = html.replace(
          /WhatsApp resmi Balmon Padang/g,
          `<a class="service-inline-link" href="${window.escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" data-wa-official-link="true">WhatsApp resmi Balmon Padang</a>`
        );
      }

      return html;
    };

    const renderNumberedItems = (items, isOrdered) => {
      const tag = isOrdered ? "ol" : "ul";
      return `
        <${tag} class="numbered-list">
          ${(items || [])
            .map(
              (item, idx) => `
              <li>
                <span class="numbered-list__num">${idx + 1}</span>
                <span>${formatServiceText(item)}</span>
              </li>`
            )
            .join("")}
        </${tag}>`;
    };

    const renderRequirementsCol = (s) => {
      if (Array.isArray(s.requirementGroups) && s.requirementGroups.length) {
        return s.requirementGroups
          .map(
            (grp) => `
            <div class="service-subgroup">
              <h5 class="service-subgroup__title">${window.escapeHtml(grp.title)}</h5>
              ${renderNumberedItems(grp.items, false)}
            </div>`
          )
          .join("");
      }
      return renderNumberedItems(s.requirements, false);
    };

    const renderProceduresCol = (s) => {
      if (Array.isArray(s.procedureGroups) && s.procedureGroups.length) {
        return s.procedureGroups
          .map(
            (grp) => `
            <div class="service-subgroup">
              <h5 class="service-subgroup__title">${window.escapeHtml(grp.title)}</h5>
              ${renderNumberedItems(grp.items, true)}
            </div>`
          )
          .join("");
      }
      return renderNumberedItems(s.procedures, true);
    };

    const renderActionButtons = (s) => {
      const links = Array.isArray(s.officialLinks) ? s.officialLinks : [];
      const waUrl = getWhatsappUrl();
      const centerLinks = links.filter((l) => l.kind !== "consult" && l.kind !== "consult-wa");
      const consultLinks = links.filter((l) => l.kind === "consult" || l.kind === "consult-wa");

      const centerHtml = centerLinks
        .map((l) => {
          const btnClass =
            l.kind === "standard"
              ? "btn btn--outline btn--sm service-action-btn--standard"
              : l.kind === "system"
                ? "btn btn--primary btn--sm"
                : "btn btn--outline btn--sm";
          const iconName = l.kind === "standard" ? "download" : "externalLink";
          return `
            <a class="${btnClass}" href="${window.escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">
              ${window.getBalmonIcon(iconName)}
              <span>${window.escapeHtml(l.label)}</span>
            </a>`;
        })
        .join("");

      const hasWaInConsult = consultLinks.some((l) => l.kind === "consult-wa");
      const consultHtml = [
        ...consultLinks.map((l) => {
          if (l.kind === "consult-wa") {
            const href = waUrl || l.url;
            return `
              <a class="btn btn--wa-official btn--sm" href="${window.escapeHtml(href)}" target="_blank" rel="noopener noreferrer" data-wa-official-link="true">
                ${window.getBalmonIcon("whatsapp")}
                <span>${window.escapeHtml(l.label)}</span>
              </a>`;
          }
          return `
            <a class="btn btn--balmon-consult btn--sm" href="${window.escapeHtml(l.url)}">
              ${window.getBalmonIcon("message-square")}
              <span>${window.escapeHtml(l.label)}</span>
            </a>`;
        }),
        !hasWaInConsult && waUrl
          ? `<a class="btn btn--wa-official btn--sm" href="${window.escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" data-wa-official-link="true">
               ${window.getBalmonIcon("whatsapp")}
               <span>WhatsApp Balmon Padang</span>
             </a>`
          : ""
      ].join("");

      return `
        <div class="service-links-panel">
          ${
            centerHtml
              ? `<div class="service-links-group">
                   <span class="service-links-group__label">Sistem &amp; Informasi Resmi DJID (Pusat)</span>
                   <div class="service-links-group__btns">${centerHtml}</div>
                 </div>`
              : ""
          }
          <div class="service-links-group">
            <span class="service-links-group__label">Konsultasi &amp; Pendampingan Balmon Padang (UPT)</span>
            <div class="service-links-group__btns">${consultHtml}</div>
          </div>
        </div>`;
    };

    const maklumat = DATA.maklumatPelayanan || {
      id: "maklumat-pelayanan",
      badge: "Komitmen Pelayanan Publik",
      title: "Maklumat Pelayanan",
      subtitle: "Balai Monitor Spektrum Frekuensi Radio dan Infrastruktur Digital Kelas II Padang",
      pdfUrl: "assets/documents/maklumat-pelayanan.pdf",
      downloadName: "Maklumat-Pelayanan-Balmon-SFRID-Kelas-II-Padang.pdf"
    };

    const renderServiceCardHtml = (s) => {
      const legalList = Array.isArray(s.legalBasis) ? s.legalBasis : [];
      const previewLegal = legalList.slice(0, 4);
      const extraLegalCount = Math.max(0, legalList.length - previewLegal.length);

      return `
      <article class="service-detail-card" id="${window.escapeHtml(s.id)}">
        <div class="service-detail-card__head">
          <div class="service-detail-card__title-group">
            <div class="service-card__icon" style="margin-bottom:0;">
              ${window.getBalmonIcon(s.icon)}
            </div>
            <div>
              <span class="badge badge--blue" style="margin-bottom:0.4rem;">${window.escapeHtml(s.categoryBadge || "Layanan Publik Resmi")}</span>
              <h2 style="font-size:1.375rem;">${window.escapeHtml(s.title)}</h2>
            </div>
          </div>
          <div class="service-detail-card__head-actions">
            <button type="button" class="btn btn--primary btn--sm" data-service-detail-btn="${window.escapeHtml(s.id)}">
              ${window.getBalmonIcon("eye")}
              <span>Detail Lengkap</span>
            </button>
            <a class="btn btn--balmon-consult btn--sm" href="kontak.html">
              ${window.getBalmonIcon("message-square")}
              <span>Ajukan Konsultasi</span>
            </a>
          </div>
        </div>

        <p class="service-detail-card__desc">${window.escapeHtml(s.description)}</p>

        ${
          s.authorityNote
            ? `<div class="service-authority-box">
                 <div class="service-authority-box__title">${window.getBalmonIcon("shieldCheck")} <span>Kewenangan Pusat (DJID) &amp; UPT Balmon Padang</span></div>
                 <p>${window.escapeHtml(s.authorityNote)}</p>
               </div>`
            : ""
        }

        ${
          Array.isArray(s.subTypes) && s.subTypes.length
            ? `<div class="service-subtypes">
                 <h3 class="service-section-label">Jenis / Klasifikasi Layanan</h3>
                 <div class="service-subtypes-grid">
                   ${s.subTypes
                     .map(
                       (item) => `
                       <div class="service-subtype-item">
                         <strong>${window.escapeHtml(item.name)}</strong>
                         <p>${window.escapeHtml(item.summary)}</p>
                       </div>`
                     )
                     .join("")}
                 </div>
               </div>`
            : ""
        }

        ${
          Array.isArray(s.applicantTracks) && s.applicantTracks.length
            ? `<div class="service-subtypes">
                 <h3 class="service-section-label">Jalur Pemohon Berdasarkan Ketentuan</h3>
                 <div class="service-tracks-grid">
                   ${s.applicantTracks
                     .map(
                       (tr) => `
                       <div class="service-track-item">
                         <strong>${window.escapeHtml(tr.title)}</strong>
                         <p>${formatServiceText(tr.desc)}</p>
                       </div>`
                     )
                     .join("")}
                 </div>
               </div>`
            : ""
        }

        <div class="service-detail-cols">
          <div class="service-subbox">
            <h4>${window.getBalmonIcon("fileText")} <span>Persyaratan Layanan</span></h4>
            ${renderRequirementsCol(s)}
          </div>

          <div class="service-subbox">
            <h4>${window.getBalmonIcon("activity")} <span>Prosedur / Mekanisme Pelayanan</span></h4>
            ${renderProceduresCol(s)}
          </div>
        </div>

        <div class="service-facts-grid" aria-label="Standar Pelayanan ${window.escapeHtml(s.title)}">
          <div class="service-fact-card service-fact-card--slate">
            <span class="service-fact-card__label">Jangka Waktu Penyelesaian</span>
            <p class="service-fact-card__value">${window.escapeHtml(s.completionTime || "Sesuai ketentuan standar pelayanan resmi DJID.")}</p>
          </div>
          <div class="service-fact-card service-fact-card--slate">
            <span class="service-fact-card__label">Biaya / Tarif</span>
            <p class="service-fact-card__value">${window.escapeHtml(s.fee || "Sesuai ketentuan peraturan perundang-undangan PNBP.")}</p>
          </div>
          <div class="service-fact-card">
            <span class="service-fact-card__label">Produk Pelayanan</span>
            <p class="service-fact-card__value">${window.escapeHtml(s.serviceProduct || "-")}</p>
          </div>
          <div class="service-fact-card">
            <span class="service-fact-card__label">Dasar Hukum (${legalList.length})</span>
            <ul class="service-legal-list">
              ${previewLegal.map((law) => `<li>${window.escapeHtml(law)}</li>`).join("")}
            </ul>
            ${
              extraLegalCount > 0
                ? `<button type="button" class="service-legal-more-btn" data-service-detail-btn="${window.escapeHtml(s.id)}">
                     Lihat ${extraLegalCount} dasar hukum lainnya &amp; detail lengkap →
                   </button>`
                : ""
            }
          </div>
        </div>

        ${renderActionButtons(s)}

        <div class="service-detail-card__footer">
          <span class="service-detail-card__note">${window.escapeHtml(s.contactNote)}</span>
          <button type="button" class="service-card__link service-card__link--btn" data-service-detail-btn="${window.escapeHtml(s.id)}">
            <span>Buka Detail Lengkap</span>
            ${window.getBalmonIcon("arrowRight")}
          </button>
        </div>
      </article>`;
    };

    const renderMaklumatCardHtml = () => {
      const safeTitle = window.escapeHtml(maklumat.title || "Maklumat Pelayanan");
      const safeBadge = window.escapeHtml(maklumat.badge || "Komitmen Pelayanan Publik");
      const safeSubtitle = window.escapeHtml(
        maklumat.subtitle || "Balai Monitor Spektrum Frekuensi Radio dan Infrastruktur Digital Kelas II Padang"
      );
      const safePdfUrl = window.escapeHtml(maklumat.pdfUrl || "assets/documents/maklumat-pelayanan.pdf");
      const safeDlName = window.escapeHtml(
        maklumat.downloadName || "Maklumat-Pelayanan-Balmon-SFRID-Kelas-II-Padang.pdf"
      );

      return `
      <article class="service-detail-card service-detail-card--maklumat" id="${window.escapeHtml(maklumat.id || "maklumat-pelayanan")}">
        <div class="service-detail-card__head">
          <div class="service-detail-card__title-group">
            <div class="service-card__icon" style="margin-bottom:0;">
              ${window.getBalmonIcon("shieldCheck")}
            </div>
            <div>
              <span class="badge badge--blue" style="margin-bottom:0.4rem;">${safeBadge}</span>
              <h2 style="font-size:1.375rem;">${safeTitle}</h2>
            </div>
          </div>
          <div class="maklumat-actions">
            <button type="button" class="btn btn--primary btn--sm" id="maklumat-zoom-btn">
              ${window.getBalmonIcon("eye")}
              <span>Perbesar Tampilan</span>
            </button>
            <a class="btn btn--outline btn--sm" href="${safePdfUrl}" target="_blank" rel="noopener noreferrer">
              ${window.getBalmonIcon("externalLink")}
              <span>Buka PDF</span>
            </a>
            <a class="btn btn--outline btn--sm" href="${safePdfUrl}" download="${safeDlName}">
              ${window.getBalmonIcon("download")}
              <span>Unduh PDF</span>
            </a>
          </div>
        </div>

        <p class="maklumat-card__intro">
          Dokumen resmi ${safeTitle} ${safeSubtitle} ditampilkan utuh sesuai naskah aslinya sebagai komitmen pelayanan publik sebelum seluruh daftar layanan.
        </p>

        <div class="maklumat-viewer-wrap">
          <div class="maklumat-viewer-stage" id="maklumat-viewer-stage">
            <div class="maklumat-viewer-status" id="maklumat-pdf-status">
              Memuat dokumen resmi Maklumat Pelayanan...
            </div>
            <canvas
              id="maklumat-pdf-canvas"
              class="maklumat-pdf-canvas"
              role="img"
              aria-label="Dokumen Resmi Maklumat Pelayanan Balai Monitor SFRID Kelas II Padang"
            ></canvas>
          </div>
        </div>

        <div class="maklumat-card__footer">
          <span class="maklumat-card__meta">Dokumen PDF Resmi (1 Halaman) — Klik <strong>Perbesar Tampilan</strong> untuk membaca detail lebih dekat.</span>
          <a class="service-card__link" href="${safePdfUrl}" target="_blank" rel="noopener noreferrer">Buka Dokumen Asli ${window.getBalmonIcon("arrowRight")}</a>
        </div>
      </article>`;
    };

    const renderContactAndComplaintHtml = () => {
      const officialEmail = CONFIG.email || "upt_padang@postel.go.id";
      const waUrl = getWhatsappUrl() || "https://wa.me/628116600111";
      const waRaw = String(CONFIG.whatsappNumber || "628116600111").replace(/[^0-9]/g, "");
      const center = CONFIG.centerContact || {};
      const centerCallCenter = center.callCenter || "159";
      const centerExt = center.callCenterExtension || "Ext. 2";
      const centerHours = center.callCenterHours || "Senin – Jumat: 07.00 – 17.00 WIB";
      const centerWa = center.whatsappNumber || "628111100159";
      const centerWaDisplay = center.whatsappDisplay || "0811-1100-159 (WAYAN)";
      const centerEmail = center.email || "callcenter_djid@komdigi.go.id";
      const portalUrl = center.portalUrl || "https://pelayanansdppi.postel.go.id/";
      const gangguanUrl = center.disturbancePortalUrl || "https://laporgangguansfr.postel.go.id/";
      const sp4nUrl = CONFIG.sp4nLaporUrl || "https://www.lapor.go.id";

      return `
      <section class="service-detail-card service-contact-section" id="informasi-kontak-pengaduan" aria-labelledby="kontak-pengaduan-layanan-heading">
        <div class="service-detail-card__head">
          <div class="service-detail-card__title-group">
            <div class="service-card__icon" style="margin-bottom:0;">
              ${window.getBalmonIcon("mail")}
            </div>
            <div>
              <span class="badge badge--blue" style="margin-bottom:0.4rem;">Kanal Resmi UPT &amp; Pusat</span>
              <h2 id="kontak-pengaduan-layanan-heading" style="font-size:1.375rem;">Informasi Kontak dan Pengaduan</h2>
            </div>
          </div>
          <a class="btn btn--balmon-consult btn--sm" href="kontak.html">
            ${window.getBalmonIcon("message-square")}
            <span>Buka Halaman Kontak</span>
          </a>
        </div>

        <p class="service-detail-card__desc">
          Kanal komunikasi resmi dipisahkan antara layanan Unit Pelaksana Teknis (UPT) Balai Monitor SFRID Kelas II Padang dan kanal pelayanan/pengaduan pusat Direktorat Jenderal Infrastruktur Digital (DJID) Kementerian Komdigi.
        </p>

        <div class="service-contact-grid">
          <div class="info-box service-contact-box">
            <span class="badge badge--blue" style="margin-bottom:0.65rem;">Kontak Resmi UPT Balmon Padang</span>
            <h3>Balai Monitor SFRID Kelas II Padang</h3>
            <p class="service-contact-box__sub">Untuk konsultasi layanan, pendampingan teknis, UNAR, Bimtek IKRAN/SJJD/SJJJ, dan laporan gangguan di wilayah Provinsi Sumatera Barat.</p>
            <ul class="service-contact-list">
              <li>
                <strong>Email Resmi:</strong>
                <a href="mailto:${window.escapeHtml(officialEmail)}">${window.escapeHtml(officialEmail)}</a>
              </li>
              <li>
                <strong>WhatsApp Resmi:</strong>
                <a href="${window.escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" data-wa-official-link="true">+${window.escapeHtml(waRaw)} (WhatsApp Balmon Padang)</a>
              </li>
              <li>
                <strong>Telepon / Kontak Resmi:</strong>
                <span>+${window.escapeHtml(waRaw)} (terintegrasi saluran resmi Balmon Padang)</span>
              </li>
              <li>
                <strong>Jam Pelayanan UPT:</strong>
                <span>${window.escapeHtml(CONFIG.serviceHours || "Senin – Kamis: 08.00 – 16.00 WIB | Jumat: 08.00 – 16.30 WIB")}</span>
              </li>
              <li>
                <strong>Wilayah Layanan:</strong>
                <span>${window.escapeHtml(CONFIG.address || "Kota Padang, Provinsi Sumatera Barat")}</span>
              </li>
            </ul>
            <div class="service-contact-box__actions">
              <a class="btn btn--balmon-consult btn--sm" href="kontak.html">Formulir Kontak &amp; Konsultasi</a>
              <a class="btn btn--wa-official btn--sm" href="${window.escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" data-wa-official-link="true">
                ${window.getBalmonIcon("whatsapp")}
                <span>Hubungi WhatsApp Resmi</span>
              </a>
            </div>
          </div>

          <div class="info-box info-box--navy service-contact-box service-contact-box--center">
            <span class="badge badge--cyan" style="margin-bottom:0.65rem;">Kanal Pusat DJID &amp; Pengaduan Nasional</span>
            <h3>Direktorat Jenderal Infrastruktur Digital (DJID)</h3>
            <p class="service-contact-box__sub">Untuk pengurusan izin pusat (ISR, IPFR, REOR, IAR/IKRAP), gangguan spektrum nasional, dan pengaduan pelayanan publik terpadu.</p>
            <ul class="service-contact-list service-contact-list--dark">
              <li>
                <strong>Call Center Komdigi / DJID:</strong>
                <span>${window.escapeHtml(centerCallCenter)} (${window.escapeHtml(centerExt)}) — ${window.escapeHtml(centerHours)}</span>
              </li>
              <li>
                <strong>WhatsApp Pelayanan DJID (WAYAN):</strong>
                <a href="https://wa.me/${window.escapeHtml(centerWa)}" target="_blank" rel="noopener noreferrer">${window.escapeHtml(centerWaDisplay)}</a>
              </li>
              <li>
                <strong>Email Contact Center DJID:</strong>
                <a href="mailto:${window.escapeHtml(centerEmail)}">${window.escapeHtml(centerEmail)}</a>
              </li>
              <li>
                <strong>Portal Pengaduan Gangguan SFR:</strong>
                <a href="${window.escapeHtml(gangguanUrl)}" target="_blank" rel="noopener noreferrer">${window.escapeHtml(gangguanUrl)}</a>
              </li>
              <li>
                <strong>Portal Pelayanan Frekuensi DJID:</strong>
                <a href="${window.escapeHtml(portalUrl)}" target="_blank" rel="noopener noreferrer">${window.escapeHtml(portalUrl)}</a>
              </li>
            </ul>
            <div class="service-contact-box__actions">
              <a class="btn btn--accent btn--sm" href="${window.escapeHtml(gangguanUrl)}" target="_blank" rel="noopener noreferrer">Lapor Gangguan SFR</a>
              <a class="btn btn--outline-white btn--sm" href="${window.escapeHtml(sp4nUrl)}" target="_blank" rel="noopener noreferrer">Akses SP4N-LAPOR!</a>
            </div>
          </div>
        </div>
      </section>`;
    };

    const openServiceDetailModal = (serviceId) => {
      const s = (DATA.services || []).find((item) => item.id === serviceId);
      if (!s) return;

      if (typeof window.openBalmonModal !== "function") {
        window.location.hash = s.id;
        return;
      }

      const infoModal = document.getElementById("info-modal");
      if (infoModal) {
        infoModal.classList.add("modal-backdrop--wide");
        if (!infoModal.dataset.maklumatObserverBound) {
          infoModal.dataset.maklumatObserverBound = "true";
          const observer = new MutationObserver(() => {
            if (!infoModal.classList.contains("is-open") && infoModal.classList.contains("modal-backdrop--wide")) {
              infoModal.classList.remove("modal-backdrop--wide");
            }
          });
          observer.observe(infoModal, { attributes: true, attributeFilter: ["class"] });
        }
      }

      const modalHtml = `
        <div class="service-modal-content">
          <div class="service-modal-summary">
            <span class="badge badge--blue">${window.escapeHtml(s.categoryBadge || "Layanan Publik Resmi")}</span>
            <p style="margin-top:0.6rem;">${window.escapeHtml(s.description)}</p>
          </div>

          ${
            s.authorityNote
              ? `<div class="service-authority-box">
                   <div class="service-authority-box__title">${window.getBalmonIcon("shieldCheck")} <span>Pembagian Kewenangan Pusat &amp; UPT</span></div>
                   <p>${window.escapeHtml(s.authorityNote)}</p>
                 </div>`
              : ""
          }

          ${
            Array.isArray(s.subTypes) && s.subTypes.length
              ? `<div class="service-subtypes">
                   <h3 class="service-section-label">Jenis / Klasifikasi Layanan</h3>
                   <div class="service-subtypes-grid">
                     ${s.subTypes
                       .map(
                         (item) => `
                         <div class="service-subtype-item">
                           <strong>${window.escapeHtml(item.name)}</strong>
                           <p>${window.escapeHtml(item.summary)}</p>
                         </div>`
                       )
                       .join("")}
                   </div>
                 </div>`
              : ""
          }

          ${
            Array.isArray(s.applicantTracks) && s.applicantTracks.length
              ? `<div class="service-subtypes">
                   <h3 class="service-section-label">Jalur Pemohon Berdasarkan Ketentuan</h3>
                   <div class="service-tracks-grid">
                     ${s.applicantTracks
                       .map(
                         (tr) => `
                         <div class="service-track-item">
                           <strong>${window.escapeHtml(tr.title)}</strong>
                           <p>${formatServiceText(tr.desc)}</p>
                         </div>`
                       )
                       .join("")}
                   </div>
                 </div>`
              : ""
          }

          <div class="service-detail-cols">
            <div class="service-subbox">
              <h4>${window.getBalmonIcon("fileText")} <span>Persyaratan Lengkap</span></h4>
              ${renderRequirementsCol(s)}
            </div>
            <div class="service-subbox">
              <h4>${window.getBalmonIcon("activity")} <span>Prosedur Lengkap</span></h4>
              ${renderProceduresCol(s)}
            </div>
          </div>

          <div class="service-facts-grid">
            <div class="service-fact-card service-fact-card--slate">
              <span class="service-fact-card__label">Jangka Waktu Penyelesaian</span>
              <p class="service-fact-card__value">${window.escapeHtml(s.completionTime || "-")}</p>
            </div>
            <div class="service-fact-card service-fact-card--slate">
              <span class="service-fact-card__label">Biaya / Tarif</span>
              <p class="service-fact-card__value">${window.escapeHtml(s.fee || "-")}</p>
            </div>
            <div class="service-fact-card">
              <span class="service-fact-card__label">Produk Pelayanan</span>
              <p class="service-fact-card__value">${window.escapeHtml(s.serviceProduct || "-")}</p>
            </div>
            <div class="service-fact-card">
              <span class="service-fact-card__label">Dasar Hukum Lengkap (${(s.legalBasis || []).length})</span>
              <ul class="service-legal-list">
                ${(s.legalBasis || []).map((law) => `<li>${window.escapeHtml(law)}</li>`).join("")}
              </ul>
            </div>
          </div>

          ${renderActionButtons(s)}
        </div>`;

      window.openBalmonModal(s.title, modalHtml);
    };

    const services = DATA.services || [];
    const cardsHtml = [
      renderMaklumatCardHtml(),
      ...services.map((s) => renderServiceCardHtml(s)),
      renderContactAndComplaintHtml()
    ];
    listHost.innerHTML = cardsHtml.join("");

    listHost.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-service-detail-btn]");
      if (!btn) return;
      const serviceId = btn.getAttribute("data-service-detail-btn");
      if (serviceId) openServiceDetailModal(serviceId);
    });

    initMaklumatPdfViewer(maklumat);
  }

  function initMaklumatPdfViewer(maklumat) {
    const pdfUrl = (maklumat && maklumat.pdfUrl) || "assets/documents/maklumat-pelayanan.pdf";
    const dlName = (maklumat && maklumat.downloadName) || "Maklumat-Pelayanan-Balmon-SFRID-Kelas-II-Padang.pdf";
    const stage = document.getElementById("maklumat-viewer-stage");
    const canvas = document.getElementById("maklumat-pdf-canvas");
    const statusEl = document.getElementById("maklumat-pdf-status");
    const zoomBtn = document.getElementById("maklumat-zoom-btn");
    if (!stage || !canvas) return;

    const PDFJS_WORKER_SRC = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    let pdfDocPromise = null;

    function getPdfDocument() {
      if (!window.pdfjsLib) {
        return Promise.reject(new Error("PDF.js tidak tersedia."));
      }
      if (window.pdfjsLib.GlobalWorkerOptions) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_SRC;
      }
      if (!pdfDocPromise) {
        pdfDocPromise = window.pdfjsLib.getDocument({ url: pdfUrl }).promise;
      }
      return pdfDocPromise;
    }

    async function renderPageToCanvas(targetCanvas, targetPixelWidth) {
      const pdfDoc = await getPdfDocument();
      const page = await pdfDoc.getPage(1);
      const unscaled = page.getViewport({ scale: 1 });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const scale = Math.max((targetPixelWidth * dpr) / unscaled.width, 1.5);
      const viewport = page.getViewport({ scale });

      targetCanvas.width = Math.floor(viewport.width);
      targetCanvas.height = Math.floor(viewport.height);

      const ctx = targetCanvas.getContext("2d", { alpha: false });
      await page.render({ canvasContext: ctx, viewport }).promise;
      return { width: unscaled.width, height: unscaled.height };
    }

    function renderFallbackObject() {
      if (statusEl) statusEl.style.display = "none";
      canvas.style.display = "none";
      if (stage.querySelector(".maklumat-pdf-fallback")) return;
      const fallback = document.createElement("div");
      fallback.className = "maklumat-pdf-fallback";
      fallback.innerHTML = `
        <object class="maklumat-pdf-object" data="${window.escapeHtml(pdfUrl)}#view=FitH" type="application/pdf" aria-label="Dokumen Maklumat Pelayanan">
          <div class="maklumat-pdf-fallback__msg">
            <p>Pratinjau PDF langsung tidak didukung pada peramban ini.</p>
            <a class="btn btn--primary btn--sm" href="${window.escapeHtml(pdfUrl)}" target="_blank" rel="noopener noreferrer">Buka PDF Maklumat Pelayanan</a>
          </div>
        </object>
      `;
      stage.appendChild(fallback);
    }

    const stageWidth = stage.clientWidth || 1100;
    renderPageToCanvas(canvas, Math.max(stageWidth, 1100))
      .then(() => {
        if (statusEl) statusEl.style.display = "none";
        canvas.classList.add("is-ready");
      })
      .catch(() => {
        renderFallbackObject();
      });

    if (zoomBtn) {
      zoomBtn.addEventListener("click", () => {
        if (typeof window.openBalmonModal !== "function") {
          window.open(pdfUrl, "_blank", "noopener,noreferrer");
          return;
        }

        const infoModal = document.getElementById("info-modal");
        if (infoModal) {
          infoModal.classList.add("modal-backdrop--wide");
          if (!infoModal.dataset.maklumatObserverBound) {
            infoModal.dataset.maklumatObserverBound = "true";
            const observer = new MutationObserver(() => {
  if (!infoModal.classList.contains("is-open") && infoModal.classList.contains("modal-backdrop--wide")) {
    infoModal.classList.remove("modal-backdrop--wide");
  }
});
            observer.observe(infoModal, { attributes: true, attributeFilter: ["class"] });
          }
        }

        window.openBalmonModal(
          "Maklumat Pelayanan — Balmon SFRID Kelas II Padang",
          `
            <div class="maklumat-modal-toolbar">
              <div class="maklumat-modal-zoom-group" role="group" aria-label="Kontrol Pembesaran PDF">
                <button type="button" class="btn btn--outline btn--sm" id="maklumat-zoom-out" aria-label="Perkecil tampilan">−</button>
                <span class="maklumat-modal-zoom-label" id="maklumat-zoom-label">100%</span>
                <button type="button" class="btn btn--outline btn--sm" id="maklumat-zoom-in" aria-label="Perbesar tampilan">+</button>
                <button type="button" class="btn btn--outline btn--sm" id="maklumat-zoom-reset">Reset</button>
              </div>
              <div class="maklumat-modal-link-group">
                <a class="btn btn--outline btn--sm" href="${window.escapeHtml(pdfUrl)}" target="_blank" rel="noopener noreferrer">Buka Tab Baru</a>
                <a class="btn btn--primary btn--sm" href="${window.escapeHtml(pdfUrl)}" download="${window.escapeHtml(dlName)}">Unduh PDF</a>
              </div>
            </div>
            <div class="maklumat-modal-viewport" id="maklumat-modal-viewport">
              <div class="maklumat-viewer-status" id="maklumat-modal-status">Menyiapkan tampilan resolusi tinggi...</div>
              <canvas id="maklumat-modal-canvas" class="maklumat-modal-canvas" role="img" aria-label="Pratinjau Penuh Maklumat Pelayanan"></canvas>
            </div>
          `
        );

        const modalCanvas = document.getElementById("maklumat-modal-canvas");
        const modalViewport = document.getElementById("maklumat-modal-viewport");
        const modalStatus = document.getElementById("maklumat-modal-status");
        const zoomOutBtn = document.getElementById("maklumat-zoom-out");
        const zoomInBtn = document.getElementById("maklumat-zoom-in");
        const zoomResetBtn = document.getElementById("maklumat-zoom-reset");
        const zoomLabel = document.getElementById("maklumat-zoom-label");
        let zoomPct = 100;

        const applyZoom = () => {
          if (!modalCanvas) return;
          modalCanvas.style.width = `${zoomPct}%`;
          if (zoomLabel) zoomLabel.textContent = `${zoomPct}%`;
        };

        if (zoomOutBtn) {
          zoomOutBtn.addEventListener("click", () => {
            zoomPct = Math.max(75, zoomPct - 25);
            applyZoom();
          });
        }
        if (zoomInBtn) {
          zoomInBtn.addEventListener("click", () => {
            zoomPct = Math.min(250, zoomPct + 25);
            applyZoom();
          });
        }
        if (zoomResetBtn) {
          zoomResetBtn.addEventListener("click", () => {
            zoomPct = 100;
            applyZoom();
          });
        }

        if (modalCanvas) {
          renderPageToCanvas(modalCanvas, 1600)
            .then(() => {
              if (modalStatus) modalStatus.style.display = "none";
              modalCanvas.classList.add("is-ready");
              applyZoom();
            })
            .catch(() => {
              if (modalStatus) modalStatus.style.display = "none";
              if (modalViewport) {
                modalViewport.innerHTML = `<iframe class="pdf-viewer-frame" src="${window.escapeHtml(pdfUrl)}#view=FitH" title="Pratinjau Maklumat Pelayanan"></iframe>`;
              }
            });
        }
      });
    }
  }

  function initKontakPage() {
    const infoHost = document.getElementById("contact-info-list");
    const form = document.getElementById("contact-form");
    const statusBox = document.getElementById("contact-form-status");
    const submitBtn = document.getElementById("contact-submit-btn");
    const kontakMapHost = document.getElementById("kontak-map-frame-host");
    const kontakOpenMapBtn = document.getElementById("kontak-open-gmaps-btn");
    const officialEmail = CONFIG.email || "upt_padang@postel.go.id";

    if (infoHost) {
      infoHost.innerHTML = `
        <div class="about-point">
          <span class="about-point__icon">${window.getBalmonIcon("mapPin")}</span>
          <div>
            <div class="about-point__title">Wilayah &amp; Lokasi Kantor</div>
            <div class="about-point__desc">${window.escapeHtml(CONFIG.address)}</div>
          </div>
        </div>
        <div class="about-point">
          <span class="about-point__icon">${window.getBalmonIcon("mail")}</span>
          <div>
            <div class="about-point__title">Email Resmi</div>
            <div class="about-point__desc">
              <a href="mailto:${window.escapeHtml(officialEmail)}" style="color:var(--color-blue-600);font-weight:600;text-decoration:underline;">
                ${window.escapeHtml(officialEmail)}
              </a>
            </div>
          </div>
        </div>
        <div class="about-point">
          <span class="about-point__icon">${window.getBalmonIcon("clock")}</span>
          <div>
            <div class="about-point__title">Jam Pelayanan</div>
            <div class="about-point__desc">${window.escapeHtml(CONFIG.serviceHours)}</div>
          </div>
        </div>
      `;
    }

    if (kontakMapHost) {
      kontakMapHost.innerHTML = `
        <iframe
          class="work-map-iframe"
          src="${window.escapeHtml(getMapsEmbedUrl())}"
          title="Peta Wilayah Kerja Provinsi Sumatera Barat"
          loading="lazy"
          referrerpolicy="no-referrer-when-downgrade"
          allowfullscreen
        ></iframe>`;
    }
    if (kontakOpenMapBtn) {
      kontakOpenMapBtn.href = getOpenMapsUrl();
    }

    function setContactStatus(type, message) {
      if (!statusBox) return;
      if (!type || !message) {
        statusBox.className = "contact-form-status";
        statusBox.textContent = "";
        return;
      }
      statusBox.className = `contact-form-status is-visible contact-form-status--${type}`;
      statusBox.textContent = message;
    }

    function setSubmitting(isBusy) {
      if (!submitBtn) return;
      submitBtn.disabled = isBusy;
      submitBtn.classList.toggle("is-loading", isBusy);
      const label = submitBtn.querySelector(".btn-label");
      if (label) {
        label.textContent = isBusy ? "Sedang mengirim pesan..." : "Kirim Pesan";
      }
    }

    const emailRegex = /^[^\s@<>()[\]\\,;:\s@"]+@[^\s@<>()[\]\\,;:\s@"]+\.[^\s@<>()[\]\\,;:\s@"]{2,}$/;
    const phoneRegex = /^[+0-9][0-9\s\-().]{6,22}$/;

    async function postContactPayload(payload) {
      const sb = window.BalmonSupabase;
      if (sb && sb.isConfigured()) {
        const cfg = sb.getConfig();
        const fnName = cfg.contactFunctionName || "contact-submit";
        const fnUrl = `${cfg.url}/functions/v1/${encodeURIComponent(fnName)}`;
        try {
          const res = await fetch(fnUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              apikey: cfg.anonKey,
              Authorization: `Bearer ${cfg.anonKey}`
            },
            body: JSON.stringify(payload)
          });
          if (res.status !== 401 && res.status !== 403 && res.status !== 404 && res.status < 500) {
            const contentType = res.headers.get("content-type") || "";
            const data = contentType.includes("application/json") ? await res.json().catch(() => ({})) : {};
            return { res, data };
          }
        } catch (_) {
          // Lanjut ke fallback /api/contact atau Supabase insert
        }
      }

      if (window.location.protocol.startsWith("http")) {
        const apiCfg = CONFIG.contactApiConfig || {};
        const primaryUrl = apiCfg.endpoint || "/api/contact";
        const fallbackUrl = apiCfg.nodeFallbackEndpoint || "/api/contact";

        try {
          let res = await fetch(primaryUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload)
          });

          const ctPrimary = res.headers.get("content-type") || "";
          if (
            (res.status === 403 || res.status === 404 || res.status === 405 || !ctPrimary.includes("application/json")) &&
            fallbackUrl &&
            fallbackUrl !== primaryUrl
          ) {
            res = await fetch(fallbackUrl, {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify(payload)
            });
          }

          const contentType = res.headers.get("content-type") || "";
          const data = contentType.includes("application/json") ? await res.json().catch(() => ({})) : {};
          if (res.status !== 404 && contentType.includes("application/json")) {
            return { res, data };
          }
        } catch (_) {
          // Lanjut ke fallback insert Supabase langsung bila tersedia
        }
      }

      if (sb && sb.isConfigured()) {
        const client = sb.getClient();
        if (client) {
          const rowPayload = {
            nama: payload.nama,
            instansi: payload.instansi || null,
            email: payload.email,
            topik: payload.topik || "Konsultasi dan Informasi",
            pesan: payload.pesan || null,
            status_pengaduan: "Baru",
            email_terkirim: false
          };
          if (payload.telepon) rowPayload.telepon = payload.telepon;
          const { error: insErr } = await client.from("pengaduan").insert(rowPayload);
          if (!insErr) {
            return {
              res: { ok: true, status: 200 },
              data: {
                ok: true,
                saved_to_db: true,
                email_sent: false,
                message: "Pengaduan Anda berhasil disimpan ke sistem. Terima kasih telah menghubungi Balmon Padang."
              }
            };
          }
          return {
            res: { ok: false, status: 503 },
            data: { ok: false, error: insErr.message || "Gagal menyimpan pengaduan ke database." }
          };
        }
      }

      return {
        res: { ok: false, status: 503 },
        data: { ok: false, error: "Layanan pengiriman pengaduan belum tersedia." }
      };
    }

    if (form) {
      let isSending = false;

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (isSending) return;

        const nama = (form.querySelector('[name="nama"]')?.value || "").trim();
        const instansi = (form.querySelector('[name="instansi"]')?.value || "").trim();
        const emailBalasan = (form.querySelector('[name="email"]')?.value || "").trim();
        const telepon = (form.querySelector('[name="telepon"]')?.value || "").trim();
        const topik = (form.querySelector('[name="topik"]')?.value || "").trim();
        const pesan = (form.querySelector('[name="pesan"]')?.value || "").trim();
        const websiteUrl = (form.querySelector('[name="website_url"]')?.value || "").trim();

        if (!nama || nama.length < 2) {
          setContactStatus("error", "Mohon isi Nama Lengkap Anda terlebih dahulu (minimal 2 karakter).");
          return;
        }
        if (!emailBalasan || (!emailRegex.test(emailBalasan) && !phoneRegex.test(emailBalasan))) {
          setContactStatus("error", "Format Email / Kontak Balasan tidak valid. Masukkan alamat email aktif atau nomor telepon/WhatsApp yang benar.");
          return;
        }
        if (telepon && !phoneRegex.test(telepon)) {
          setContactStatus("error", "Format Nomor Telepon / WhatsApp tidak valid (minimal 7 digit angka).");
          return;
        }
        if (pesan.length > 3000) {
          setContactStatus("error", "Uraian pesan maksimal 3000 karakter.");
          return;
        }

        isSending = true;
        setSubmitting(true);
        setContactStatus("loading", "Sedang mengirim pesan...");

        try {
          const { res, data } = await postContactPayload({
            nama,
            instansi,
            email: emailBalasan,
            telepon,
            topik,
            pesan,
            website_url: websiteUrl
          });

          if (res.ok && data.ok === true) {
            const statusKind = data.email_sent === false ? "warning" : "success";
            setContactStatus(
              statusKind,
              data.message || "Pengaduan Anda berhasil disimpan. Terima kasih telah menghubungi Balmon Padang."
            );
            if (data.saved_to_db !== false) {
              form.reset();
            }
          } else if (res.status === 400 || res.status === 429) {
            setContactStatus("error", data.error || "Pesan belum berhasil dikirim. Silakan coba kembali beberapa saat lagi.");
          } else {
            setContactStatus("error", data.error || "Pesan belum berhasil dikirim. Silakan coba kembali beberapa saat lagi.");
          }
        } catch (_) {
          setContactStatus("error", "Pesan belum berhasil dikirim. Silakan coba kembali beberapa saat lagi.");
        } finally {
          isSending = false;
          setSubmitting(false);
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initProfilPage();
    initLayananPage();
    initKontakPage();
  });
})();
