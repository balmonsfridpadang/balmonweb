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

  function hydrateStaffPhotos(root) {
    if (!root) return;
    root.querySelectorAll(".staff-card__photo").forEach((img) => {
      const frame = img.closest(".staff-card__photo-frame, .staff-member-item__photo-frame");
      if (!frame) return;

      const handleSuccess = () => {
        frame.classList.add("has-photo");
        frame.classList.remove("is-missing");
      };

      const handleError = () => {
        img.style.display = "none";
        frame.classList.remove("has-photo");
        frame.classList.add("is-missing");
      };

      if (img.complete) {
        if (img.naturalWidth > 0) {
          handleSuccess();
        } else {
          handleError();
        }
      } else {
        img.addEventListener("load", handleSuccess, { once: true });
        img.addEventListener("error", handleError, { once: true });
      }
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

  function renderStaffPhotoCard({ badge, name, role, photo, variantClass, toggle }) {
    const safeName = window.escapeHtml(name);
    const safeRole = window.escapeHtml(role);
    const safePhoto = window.escapeHtml(photo || "");
    const avatarSvg = getStaffAvatarSvg();

    const innerContent = `
      <div class="staff-card__photo-frame">
        <div class="staff-card__placeholder" aria-hidden="true">
          ${avatarSvg}
          <span class="staff-card__placeholder-text">Foto Resmi</span>
        </div>
        ${
          safePhoto
            ? `<img class="staff-card__photo" src="${safePhoto}" alt="Foto ${safeName} — ${safeRole}" />`
            : ""
        }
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

    const formatProcedureText = (proc) => {
      let html = window.escapeHtml(proc);
      const officialEmail = CONFIG.email || "upt_padang@postel.go.id";
      const safeEmail = window.escapeHtml(officialEmail);
      html = html.replace(
        safeEmail,
        `<a href="mailto:${safeEmail}" style="color:var(--color-blue-600);font-weight:600;text-decoration:underline;">${safeEmail}</a>`
      );
      const waUrl =
        typeof window.getBalmonWhatsappUrl === "function"
          ? window.getBalmonWhatsappUrl()
          : CONFIG.whatsappNumber
            ? `https://wa.me/${String(CONFIG.whatsappNumber).replace(/[^0-9]/g, "")}`
            : "";
      if (waUrl) {
        html = html.replace(
          "WhatsApp resmi Balmon Padang",
          `<a href="${window.escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" data-wa-official-link="true" style="color:var(--color-blue-600);font-weight:600;text-decoration:underline;">WhatsApp resmi Balmon Padang</a>`
        );
      }
      return html;
    };

    const services = DATA.services || [];
    listHost.innerHTML = services
      .map(
        (s) => `
        <article class="service-detail-card" id="${s.id}">
          <div class="service-detail-card__head">
            <div class="service-detail-card__title-group">
              <div class="service-card__icon" style="margin-bottom:0;">
                ${window.getBalmonIcon(s.icon)}
              </div>
              <div>
                <span class="badge badge--blue" style="margin-bottom:0.4rem;">Layanan Publik Resmi</span>
                <h2 style="font-size:1.375rem;">${window.escapeHtml(s.title)}</h2>
              </div>
            </div>
            <a class="btn btn--primary btn--sm" href="kontak.html">Ajukan / Konsultasi</a>
          </div>

          <p style="margin-bottom:1.35rem;">${window.escapeHtml(s.description)}</p>

          <div class="service-detail-cols">
            <div class="service-subbox">
              <h4>${window.getBalmonIcon("fileText")} <span>Persyaratan Layanan</span></h4>
              <ul class="numbered-list">
                ${(s.requirements || [])
                  .map(
                    (req, idx) => `
                    <li>
                      <span class="numbered-list__num">${idx + 1}</span>
                      <span>${window.escapeHtml(req)}</span>
                    </li>`
                  )
                  .join("")}
              </ul>
            </div>

            <div class="service-subbox">
              <h4>${window.getBalmonIcon("activity")} <span>Prosedur Pelayanan</span></h4>
              <ol class="numbered-list">
                ${(s.procedures || [])
                  .map(
                    (proc, idx) => `
                    <li>
                      <span class="numbered-list__num">${idx + 1}</span>
                      <span>${formatProcedureText(proc)}</span>
                    </li>`
                  )
                  .join("")}
              </ol>
            </div>
          </div>

          <div style="margin-top:1.25rem;display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;justify-content:space-between;padding-top:1rem;border-top:1px solid var(--border-color);">
            <span style="font-size:0.875rem;color:var(--text-muted);">${window.escapeHtml(s.contactNote)}</span>
            <a class="service-card__link" href="kontak.html">Hubungi Unit Pelayanan ${window.getBalmonIcon("arrowRight")}</a>
          </div>
        </article>`
      )
      .join("");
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
