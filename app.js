/**
 * Ahnaf Shahriar — Video Editor Portfolio App
 * Plain vanilla JS, zero frameworks.
 * Reads all text, media paths, and project entries from window.PORTFOLIO_CONTENT (content.js).
 */

(function () {
  "use strict";

  const CONTENT = window.PORTFOLIO_CONTENT;
  if (!CONTENT) {
    console.error("PORTFOLIO_CONTENT not found. Make sure content.js loads before app.js.");
    return;
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouchDevice = window.matchMedia("(hover: none), (pointer: coarse)").matches;

  const state = {
    activeCategory: "All",
    filteredProjects: [...CONTENT.projects],
    modalQueue: [],
    modalIndex: 0,
    lastFocus: null,
    mobilePreviewObserver: null,
  };

  /* --------------------------------------------------------------------------
     Helpers
  -------------------------------------------------------------------------- */
  function getByPath(obj, pathStr) {
    return pathStr.split(".").reduce((acc, part) => (acc ? acc[part] : undefined), obj);
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function formatTimecode(progress, fps = 30) {
    const totalSeconds = 120;
    const currentSec = Math.max(0, Math.min(totalSeconds, progress * totalSeconds));
    const hrs = Math.floor(currentSec / 3600);
    const mins = Math.floor((currentSec % 3600) / 60);
    const secs = Math.floor(currentSec % 60);
    const frames = Math.floor((currentSec - Math.floor(currentSec)) * fps);
    return [hrs, mins, secs, frames].map((n) => String(n).padStart(2, "0")).join(":");
  }

  /* --------------------------------------------------------------------------
     0. System-Aware & Manual Light / Dark / System Theme Controller
        - Automatically detects prefers-color-scheme on first visit
        - Live-updates when OS appearance changes while in System mode
        - Lets users switch manually between Light, Dark, and System (auto)
        - Persists choice in localStorage with zero-flash <head> boot sync
  -------------------------------------------------------------------------- */
  let onThemeChangeRedraw = null;
  const themeMediaQuery = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

  function isDarkTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function getStoredThemePref() {
    try {
      const val = localStorage.getItem("portfolio-theme");
      if (val === "light" || val === "dark" || val === "system") return val;
    } catch {
      // Ignore storage errors in private browsing
    }
    return "system";
  }

  function resolveTheme(pref) {
    if (pref === "dark") return "dark";
    if (pref === "light") return "light";
    return themeMediaQuery && themeMediaQuery.matches ? "dark" : "light";
  }

  function setupThemeToggle() {
    const switcher = document.getElementById("theme-switcher");
    const toggleBtn = document.getElementById("theme-toggle");
    const menuEl = document.getElementById("theme-menu");
    const systemHintEl = document.getElementById("theme-system-hint");
    const metaTheme = document.getElementById("meta-theme-color");
    if (!switcher || !toggleBtn || !menuEl) return;

    const optionBtns = Array.from(menuEl.querySelectorAll("[data-theme-choice]"));
    let currentPref = getStoredThemePref();

    function applyThemePreference(pref, animate = false) {
      currentPref = pref;
      const sysDark = Boolean(themeMediaQuery && themeMediaQuery.matches);
      const resolved = resolveTheme(pref);
      const dark = resolved === "dark";

      if (animate) {
        document.documentElement.classList.add("theme-transitioning");
      }

      document.documentElement.setAttribute("data-theme-pref", pref);
      if (dark) {
        document.documentElement.setAttribute("data-theme", "dark");
      } else {
        document.documentElement.removeAttribute("data-theme");
      }

      if (metaTheme) {
        metaTheme.setAttribute("content", dark ? "#060D0A" : "#FFFFFF");
      }

      if (systemHintEl) {
        systemHintEl.textContent = sysDark ? "Auto · Dark" : "Auto · Light";
      }

      const modeLabel =
        pref === "system"
          ? `Appearance: System (${sysDark ? "Dark" : "Light"})`
          : `Appearance: ${pref === "dark" ? "Dark" : "Light"}`;
      toggleBtn.setAttribute("aria-label", modeLabel);
      toggleBtn.setAttribute("title", `${modeLabel} — click to switch`);

      optionBtns.forEach((btn) => {
        const isMatch = btn.dataset.themeChoice === pref;
        btn.setAttribute("aria-checked", isMatch ? "true" : "false");
      });

      if (typeof onThemeChangeRedraw === "function") {
        onThemeChangeRedraw();
      }

      if (animate) {
        setTimeout(() => {
          document.documentElement.classList.remove("theme-transitioning");
        }, 380);
      }
    }

    function openMenu() {
      menuEl.hidden = false;
      toggleBtn.setAttribute("aria-expanded", "true");
    }

    function closeMenu(returnFocus = false) {
      if (menuEl.hidden) return;
      menuEl.hidden = true;
      toggleBtn.setAttribute("aria-expanded", "false");
      if (returnFocus) toggleBtn.focus();
    }

    // Apply initial resolved state cleanly (matches <head> boot script with zero flash)
    applyThemePreference(currentPref, false);

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (menuEl.hidden) {
        openMenu();
      } else {
        closeMenu(false);
      }
    });

    optionBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const choice = btn.dataset.themeChoice || "system";
        try {
          if (choice === "system") {
            localStorage.setItem("portfolio-theme", "system");
          } else {
            localStorage.setItem("portfolio-theme", choice);
          }
        } catch {
          // Ignore storage errors
        }
        applyThemePreference(choice, true);
        closeMenu(false);
      });
    });

    // Automatically follow OS appearance changes whenever user is in System mode
    if (themeMediaQuery) {
      const handleSystemThemeChange = () => {
        if (currentPref === "system") {
          applyThemePreference("system", true);
        } else if (systemHintEl) {
          systemHintEl.textContent = themeMediaQuery.matches ? "Auto · Dark" : "Auto · Light";
        }
      };
      if (typeof themeMediaQuery.addEventListener === "function") {
        themeMediaQuery.addEventListener("change", handleSystemThemeChange);
      } else if (typeof themeMediaQuery.addListener === "function") {
        themeMediaQuery.addListener(handleSystemThemeChange);
      }
    }

    document.addEventListener("click", (e) => {
      if (!menuEl.hidden && !switcher.contains(e.target)) {
        closeMenu(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !menuEl.hidden) {
        e.preventDefault();
        closeMenu(true);
      }
    });
  }

  /* --------------------------------------------------------------------------
     1. Hydrate Static Content from content.js
  -------------------------------------------------------------------------- */
  function hydrateContent() {
    if (CONTENT.meta?.siteTitle) {
      document.title = CONTENT.meta.siteTitle;
    }

    document.querySelectorAll("[data-bind]").forEach((el) => {
      const val = getByPath(CONTENT, el.dataset.bind);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    // Portrait photo
    const photoEl = document.getElementById("hero-photo");
    if (photoEl && CONTENT.profile?.photo) {
      photoEl.src = CONTENT.profile.photo.path;
      photoEl.alt = CONTENT.profile.photo.alt || CONTENT.profile.name;
    }

    // LuMexa Studio branding in About & Contact
    const studio = CONTENT.profile?.studio;
    const aboutStudioBanner = document.getElementById("about-studio-banner");
    if (studio && aboutStudioBanner) {
      const aboutLogo = document.getElementById("about-studio-logo");
      const aboutLink = document.getElementById("about-studio-link");
      if (aboutLogo && studio.logo) aboutLogo.src = studio.logo;
      if (aboutLink && studio.url) aboutLink.href = studio.url;
    } else if (aboutStudioBanner) {
      aboutStudioBanner.hidden = true;
    }

    const studioPage = CONTENT.contact?.studioPage;
    const contactStudioCard = document.getElementById("contact-studio-card");
    if (studioPage && contactStudioCard) {
      const cLogo = document.getElementById("contact-studio-logo");
      const cTag = document.getElementById("contact-studio-tagline");
      const cDesc = document.getElementById("contact-studio-desc");
      const cLink = document.getElementById("contact-studio-link");
      if (cLogo && studioPage.logo) cLogo.src = studioPage.logo;
      if (cTag && studioPage.tagline) cTag.textContent = studioPage.tagline;
      if (cDesc && studioPage.description) cDesc.textContent = studioPage.description;
      if (cLink) {
        if (studioPage.url) cLink.href = studioPage.url;
        if (studioPage.buttonLabel) cLink.textContent = studioPage.buttonLabel;
      }
    } else if (contactStudioCard) {
      contactStudioCard.hidden = true;
    }

    // Sequence clip count
    const countEl = document.getElementById("spec-project-count");
    if (countEl) {
      const n = CONTENT.projects.length;
      countEl.textContent = `${String(n).padStart(2, "0")} ${n === 1 ? "Clip" : "Clips"}`;
    }

    // Skills
    const skillsList = document.getElementById("skills-list");
    if (skillsList && Array.isArray(CONTENT.skills)) {
      skillsList.innerHTML = CONTENT.skills
        .map(
          (s, idx) => `
          <li class="skill-pill reveal reveal--subtle" style="--reveal-delay: ${Math.min(idx * 45, 270)}ms;" data-skill-name="${escapeHtml(s.name)}">
            <span>${escapeHtml(s.name)}</span>
            <span class="skill-group">${escapeHtml(s.group)}</span>
          </li>`
        )
        .join("");
    }

    // Services
    const servicesList = document.getElementById("services-list");
    if (servicesList && Array.isArray(CONTENT.services)) {
      servicesList.innerHTML = CONTENT.services
        .map(
          (svc, idx) => `
          <li class="service-row reveal reveal--subtle" style="--reveal-delay: ${Math.min(idx * 55, 330)}ms;">
            <span class="service-num">${String(idx + 1).padStart(2, "0")}</span>
            <div>
              <h3 class="service-name">${escapeHtml(svc.name)}</h3>
              <p class="service-detail">${escapeHtml(svc.detail)}</p>
            </div>
          </li>`
        )
        .join("");
    }

    // Contact links & form config
    const contact = CONTENT.contact;
    if (contact) {
      const waText = document.getElementById("contact-whatsapp-text");
      const waLink = document.getElementById("contact-whatsapp-link");
      const socialsRow = document.getElementById("socials-row");

      if (waText) waText.textContent = contact.whatsappDisplay;
      if (waLink) {
        const msg = encodeURIComponent(contact.whatsappPrefill || "");
        waLink.href = `https://wa.me/${contact.whatsappNumber}${msg ? `?text=${msg}` : ""}`;
      }

      if (contact.form) {
        const nameInput = document.getElementById("contact-name");
        const emailInput = document.getElementById("contact-email");
        const msgInput = document.getElementById("contact-message");
        const submitLabel = document.getElementById("contact-submit-label");
        if (nameInput && contact.form.namePlaceholder) nameInput.placeholder = contact.form.namePlaceholder;
        if (emailInput && contact.form.emailPlaceholder) emailInput.placeholder = contact.form.emailPlaceholder;
        if (msgInput && contact.form.messagePlaceholder) msgInput.placeholder = contact.form.messagePlaceholder;
        if (submitLabel && contact.form.submitLabel) submitLabel.textContent = contact.form.submitLabel;
      }

      if (socialsRow && Array.isArray(contact.socials) && contact.socials.length > 0) {
        socialsRow.hidden = false;
        socialsRow.innerHTML = contact.socials
          .map(
            (s) => `
              <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="btn btn--outline btn--sm">
                ${escapeHtml(s.label)} ↗
              </a>`
          )
          .join("");
      }
    }

    // Footer year
    const yearEl = document.getElementById("footer-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* --------------------------------------------------------------------------
     2. Preview Video Controller (Hover on Desktop, Viewport on Mobile)
  -------------------------------------------------------------------------- */
  function startPreview(cardEl) {
    if (prefersReducedMotion) return;
    const video = cardEl.querySelector("video.preview-video");
    if (!video) return;

    if (!video.src && video.dataset.src) {
      video.src = video.dataset.src;
    }

    cardEl.classList.add("is-previewing");
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Ignore autoplay interruption
      });
    }
  }

  function stopPreview(cardEl) {
    const video = cardEl.querySelector("video.preview-video");
    cardEl.classList.remove("is-previewing");
    if (video && !video.paused) {
      video.pause();
    }
  }

  /* --------------------------------------------------------------------------
     3. Category Filters & Project Gallery
  -------------------------------------------------------------------------- */
  function renderFilters() {
    const container = document.getElementById("category-filters");
    if (!container) return;

    const categories = CONTENT.categories || ["All"];
    container.innerHTML = categories
      .map((cat) => {
        const count =
          cat === "All"
            ? CONTENT.projects.length
            : CONTENT.projects.filter((p) => p.category === cat).length;
        const active = cat === state.activeCategory;
        return `
          <button
            type="button"
            class="filter-pill"
            data-category="${escapeHtml(cat)}"
            aria-pressed="${active ? "true" : "false"}"
          >
            <span>${escapeHtml(cat)}</span>
            <span class="filter-count">${String(count).padStart(2, "0")}</span>
          </button>
        `;
      })
      .join("");

    container.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.dataset.category;
        if (cat === state.activeCategory) return;
        state.activeCategory = cat;
        renderFilters();
        renderProjects();
        requestAnimationFrame(updateTimelineMetrics);
      });
    });
  }

  function getMediaAspectClass(project) {
    if (project.aspect === "widescreen") return "project-media--widescreen";
    if (project.aspect === "16:9") return "project-media--16x9";
    return "project-media--vertical";
  }

  function getAspectBadgeLabel(project) {
    if (project.aspect === "widescreen") return "2.36:1";
    return project.aspect || "9:16";
  }

  function renderProjects() {
    const grid = document.getElementById("project-grid");
    if (!grid) return;

    if (state.mobilePreviewObserver) {
      state.mobilePreviewObserver.disconnect();
      state.mobilePreviewObserver = null;
    }

    const list =
      state.activeCategory === "All"
        ? CONTENT.projects
        : CONTENT.projects.filter((p) => p.category === state.activeCategory);

    state.filteredProjects = list;
    grid.classList.toggle("project-grid--single", list.length === 1);

    if (list.length === 0) {
      grid.innerHTML = `<p class="section-hint">No projects in this category yet.</p>`;
      return;
    }

    grid.innerHTML = list
      .map((project, idx) => {
        const isWide =
          project.aspect === "widescreen" || project.aspect === "16:9" || project.featured || project.fullSpan;
        const isFull = Boolean(project.fullSpan);
        const aspectClass = getMediaAspectClass(project);
        const toolsHtml = (project.tools || [])
          .slice(0, isWide ? 4 : 3)
          .map((t) => `<span class="tool-chip">${escapeHtml(t)}</span>`)
          .join("");
        const labelNumber =
          typeof project.portfolioNumber === "number"
            ? `PORTFOLIO ${String(project.portfolioNumber).padStart(2, "0")}`
            : `CUT ${String(idx + 1).padStart(2, "0")}`;

        const staggerCol = window.innerWidth >= 1024 ? idx % 3 : idx % 2;
        const revealDelay = isFull ? 0 : staggerCol * 85;

        return `
          <article
            class="project-card reveal ${isWide ? "project-card--wide" : ""} ${isFull ? "project-card--full" : ""}"
            style="--reveal-delay: ${revealDelay}ms;"
            data-project-index="${idx}"
          >
            <button
              type="button"
              class="project-trigger"
              aria-label="Watch ${escapeHtml(project.title)} (${escapeHtml(project.durationLabel)})"
            >
              <div class="project-media ${aspectClass}">
                <img
                  src="${escapeHtml(project.thumb)}"
                  alt="${escapeHtml(project.title)} video thumbnail"
                  loading="lazy"
                />
                <video
                  class="preview-video"
                  data-src="${escapeHtml(project.preview)}"
                  muted
                  loop
                  playsinline
                  preload="none"
                  aria-hidden="true"
                ></video>
                <div class="project-scrim" aria-hidden="true"></div>
                <div class="project-top-badges">
                  <span class="badge badge--accent">${escapeHtml(project.category)}</span>
                  <span class="badge">${escapeHtml(getAspectBadgeLabel(project))} · ${escapeHtml(project.durationLabel)}</span>
                </div>
                <div class="project-play-center" aria-hidden="true">
                  <span class="play-ring">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5.14v13.72a1 1 0 0 0 1.53.85l10.6-6.86a1 1 0 0 0 0-1.7L9.53 4.29A1 1 0 0 0 8 5.14Z" />
                    </svg>
                  </span>
                </div>
                <span class="project-live-tag" aria-hidden="true">● PREVIEW</span>
              </div>

              <div class="project-info">
                <div class="project-info-top">
                  <span class="mono-label">${escapeHtml(labelNumber)}</span>
                  <span class="mono-label">${escapeHtml(project.resolutionLabel || "1080p")}<span class="project-sound-hint"> · SOUND ON CLICK</span></span>
                </div>
                <h3 class="project-title">${escapeHtml(project.title)}</h3>
                <p class="project-summary">${escapeHtml(project.summary)}</p>
                <div class="project-tools">${toolsHtml}</div>
              </div>
            </button>
          </article>
        `;
      })
      .join("");

    const cards = Array.from(grid.querySelectorAll(".project-card"));

    cards.forEach((card, idx) => {
      const trigger = card.querySelector(".project-trigger");
      trigger.addEventListener("click", () => {
        openPlayerModal(state.filteredProjects, idx);
      });

      if (!prefersReducedMotion && !isTouchDevice) {
        card.addEventListener("mouseenter", () => startPreview(card));
        card.addEventListener("mouseleave", () => stopPreview(card));
        card.addEventListener("focusin", () => startPreview(card));
        card.addEventListener("focusout", () => stopPreview(card));
      }
    });

    // On mobile / touch devices, keep scrolling 100% silk-smooth:
    // pause any preview immediately on touchstart, and only preview 1 centered card after 700ms of stillness
    if (!prefersReducedMotion && isTouchDevice && "IntersectionObserver" in window) {
      let activeCard = null;
      const visibleCards = new Set();
      let previewTimer = null;

      const clearActivePreview = () => {
        if (previewTimer) {
          clearTimeout(previewTimer);
          previewTimer = null;
        }
        if (activeCard) {
          stopPreview(activeCard);
          activeCard = null;
        }
      };

      const pickCenteredCard = () => {
        previewTimer = null;
        if (document.body.classList.contains("modal-open")) return;
        const centerY = window.innerHeight * 0.5;
        let best = null;
        let bestDist = Infinity;
        visibleCards.forEach((card) => {
          const r = card.getBoundingClientRect();
          const dist = Math.abs(r.top + r.height * 0.5 - centerY);
          if (dist < bestDist) {
            bestDist = dist;
            best = card;
          }
        });
        if (activeCard && activeCard !== best) {
          stopPreview(activeCard);
          activeCard = null;
        }
        if (best && best !== activeCard) {
          activeCard = best;
          startPreview(best);
        }
      };

      const schedulePick = () => {
        if (previewTimer) clearTimeout(previewTimer);
        previewTimer = setTimeout(pickCenteredCard, 700);
      };

      window.addEventListener("touchstart", clearActivePreview, { passive: true });
      window.addEventListener("scroll", schedulePick, { passive: true });

      state.mobilePreviewObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              visibleCards.add(entry.target);
            } else {
              visibleCards.delete(entry.target);
              if (entry.target === activeCard) {
                stopPreview(activeCard);
                activeCard = null;
              }
            }
          });
          schedulePick();
        },
        {
          rootMargin: "-18% 0px -18% 0px",
          threshold: 0.45,
        }
      );
      cards.forEach((c) => state.mobilePreviewObserver.observe(c));
    }

    observeReveals(grid);
  }

  /* --------------------------------------------------------------------------
     4. Cinema HTML5 Video Player Modal (Full Video Loads Only On Click)
  -------------------------------------------------------------------------- */
  const modalEl = document.getElementById("player-modal");
  const modalVideo = document.getElementById("modal-video");
  const modalStage = document.getElementById("player-stage");
  const modalCategory = document.getElementById("modal-category");
  const modalSpecs = document.getElementById("modal-specs");
  const modalTitle = document.getElementById("modal-title");
  const modalSummary = document.getElementById("modal-summary");
  const modalTools = document.getElementById("modal-tools");
  const modalToolsWrap = document.getElementById("modal-tools-wrap");
  const modalPrev = document.getElementById("modal-prev");
  const modalNext = document.getElementById("modal-next");
  const modalClose = document.getElementById("modal-close");
  const modalInquire = document.getElementById("modal-inquire-btn");

  function loadModalProject(index) {
    const queue = state.modalQueue;
    if (!queue.length) return;
    state.modalIndex = ((index % queue.length) + queue.length) % queue.length;
    const item = queue[state.modalIndex];

    const isVertical = item.aspect === "9:16";
    modalStage.classList.toggle("player-stage--vertical", isVertical);

    modalCategory.textContent = item.category || "Video";
    modalSpecs.textContent = `${item.resolutionLabel || "1080p"} · ${getAspectBadgeLabel(item)} · ${item.durationLabel || ""}`;
    modalTitle.textContent = item.title;
    modalSummary.textContent = item.summary || "";

    if (Array.isArray(item.tools) && item.tools.length > 0) {
      modalToolsWrap.hidden = false;
      modalTools.innerHTML = item.tools
        .map((t) => `<li class="tool-chip">${escapeHtml(t)}</li>`)
        .join("");
    } else {
      modalToolsWrap.hidden = true;
      modalTools.innerHTML = "";
    }

    modalVideo.pause();
    modalVideo.poster = item.thumb || "";
    modalVideo.src = item.video;
    modalVideo.load();
    const playPromise = modalVideo.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // User can press play directly if browser blocks autoplay with audio
      });
    }

    const multi = queue.length > 1;
    modalPrev.disabled = !multi;
    modalNext.disabled = !multi;
  }

  function openPlayerModal(queue, startIndex) {
    state.lastFocus = document.activeElement;
    state.modalQueue = queue;

    document.querySelectorAll(".is-previewing").forEach(stopPreview);

    modalEl.hidden = false;
    document.body.classList.add("modal-open");
    loadModalProject(startIndex);
    modalClose.focus();
  }

  function closePlayerModal() {
    if (modalEl.hidden) return;
    modalVideo.pause();
    modalVideo.removeAttribute("src");
    modalVideo.load();
    modalEl.hidden = true;
    document.body.classList.remove("modal-open");
    if (state.lastFocus && typeof state.lastFocus.focus === "function") {
      state.lastFocus.focus();
    }
  }

  function setupModalEvents() {
    modalClose.addEventListener("click", closePlayerModal);
    modalPrev.addEventListener("click", () => loadModalProject(state.modalIndex - 1));
    modalNext.addEventListener("click", () => loadModalProject(state.modalIndex + 1));

    modalEl.addEventListener("click", (e) => {
      if (e.target.dataset.closeModal === "true") {
        closePlayerModal();
      }
    });

    if (modalInquire) {
      modalInquire.addEventListener("click", () => {
        closePlayerModal();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (modalEl.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closePlayerModal();
      } else if (e.key === "ArrowLeft" && document.activeElement !== modalVideo) {
        loadModalProject(state.modalIndex - 1);
      } else if (e.key === "ArrowRight" && document.activeElement !== modalVideo) {
        loadModalProject(state.modalIndex + 1);
      } else if (e.key === "Tab") {
        const focusables = modalEl.querySelectorAll(
          'button:not([disabled]), a[href], video[controls], [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* --------------------------------------------------------------------------
     5. Editing-Timeline Navigation & Scrubbable Playhead
  -------------------------------------------------------------------------- */
  const timelineEl = document.getElementById("nle-timeline");
  const tracksEl = document.getElementById("nle-tracks");
  const playheadEl = document.getElementById("nle-playhead");
  const timecodeEl = document.getElementById("nle-timecode");
  const navLinks = Array.from(document.querySelectorAll(".nle-nav-link"));
  const clipButtons = Array.from(document.querySelectorAll(".nle-clip"));
  const sectionIds = ["intro", "work", "about", "contact"];
  let sectionOffsets = [];
  let cachedMaxScroll = 1;
  let cachedTrackWidth = 300;
  let cachedViewportH = window.innerHeight;
  let cachedScrollHeight = document.documentElement.scrollHeight;
  let currentActiveId = sectionIds[0];
  let ticking = false;

  function updateTimelineMetrics() {
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
    cachedViewportH = window.innerHeight;
    cachedScrollHeight = document.documentElement.scrollHeight;
    cachedMaxScroll = Math.max(1, cachedScrollHeight - cachedViewportH);
    cachedTrackWidth = timelineEl ? Math.max(1, timelineEl.clientWidth - 2) : 300;

    sectionOffsets = sections.map((sec) => ({
      id: sec.id,
      top: sec.offsetTop,
      height: sec.offsetHeight,
    }));

    if (tracksEl && sections.length === 4) {
      const totalH = sections.reduce((sum, s) => sum + s.offsetHeight, 0) || 1;
      const frs = sections.map((s) => `${Math.max(18, Math.round((s.offsetHeight / totalH) * 100))}fr`);
      tracksEl.style.gridTemplateColumns = frs.join(" ");
    }

    syncPlayhead();
  }

  function syncPlayhead() {
    // Zero layout reads inside scroll frame — pure GPU transform using cached metrics
    const y = window.scrollY;
    const progress = Math.max(0, Math.min(1, y / cachedMaxScroll));

    if (timelineEl && playheadEl) {
      const x = progress * cachedTrackWidth;
      playheadEl.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    }

    if (timecodeEl) {
      timecodeEl.textContent = formatTimecode(progress, CONTENT.meta?.fps || 30);
    }

    const probeY = y + cachedViewportH * 0.3;
    let activeId = sectionIds[0];
    for (const s of sectionOffsets) {
      if (probeY >= s.top - 40) {
        activeId = s.id;
      }
    }
    if (y + cachedViewportH >= cachedScrollHeight - 24) {
      activeId = sectionIds[sectionIds.length - 1];
    }

    if (activeId !== currentActiveId) {
      currentActiveId = activeId;
      navLinks.forEach((link) => {
        link.classList.toggle("is-active", link.dataset.section === activeId);
      });
      clipButtons.forEach((clip) => {
        clip.classList.toggle("is-active", clip.dataset.target === activeId);
      });
    }
  }

  function setupTimelineScrubber() {
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(() => {
            syncPlayhead();
            ticking = false;
          });
        }
      },
      { passive: true }
    );

    window.addEventListener("resize", updateTimelineMetrics);
    window.addEventListener("load", updateTimelineMetrics);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateTimelineMetrics);
    }
    if ("ResizeObserver" in window && document.body) {
      let roTimer = null;
      const ro = new ResizeObserver(() => {
        if (roTimer) clearTimeout(roTimer);
        roTimer = setTimeout(updateTimelineMetrics, 120);
      });
      ro.observe(document.body);
    }

    clipButtons.forEach((clip) => {
      clip.addEventListener("click", (e) => {
        e.stopPropagation();
        const target = document.getElementById(clip.dataset.target);
        if (target) {
          target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
        }
      });
    });

    let dragging = false;
    function scrubToClientX(clientX) {
      const rect = timelineEl.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: ratio * maxScroll, behavior: "auto" });
    }

    timelineEl.addEventListener("pointerdown", (e) => {
      dragging = true;
      timelineEl.setPointerCapture(e.pointerId);
    });

    timelineEl.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      scrubToClientX(e.clientX);
    });

    timelineEl.addEventListener("pointerup", () => {
      dragging = false;
    });

    timelineEl.addEventListener("keydown", (e) => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const step = maxScroll * 0.08;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        window.scrollBy({ top: step, behavior: "smooth" });
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        window.scrollBy({ top: -step, behavior: "smooth" });
      }
    });
  }

  /* --------------------------------------------------------------------------
     6. Interactive Contact Form (Validation, Smooth Feedback & Delivery)
  -------------------------------------------------------------------------- */
  function setupContactForm() {
    const form = document.getElementById("contact-form");
    if (!form) return;

    const nameInput = document.getElementById("contact-name");
    const emailInput = document.getElementById("contact-email");
    const messageInput = document.getElementById("contact-message");
    const honeyInput = form.querySelector('input[name="_honey"]');
    const submitBtn = document.getElementById("contact-submit-btn");
    const submitLabel = document.getElementById("contact-submit-label");
    const statusEl = document.getElementById("contact-form-status");

    const formCfg = CONTENT.contact?.form || {};
    const defaultSubmitText = formCfg.submitLabel || "Send Message";
    const sendingText = formCfg.sendingLabel || "Sending...";
    const targetEmail = CONTENT.contact?.email || "ahnafshahriar2001@gmail.com";
    const endpoint = formCfg.endpoint || `https://formsubmit.co/ajax/${targetEmail}`;

    const fields = {
      name: {
        input: nameInput,
        wrap: form.querySelector('[data-field="name"]'),
        errorEl: document.getElementById("contact-name-error"),
        touched: false,
        validate(val) {
          const v = val.trim();
          if (!v) return "Please enter your name.";
          if (v.length < 2) return "Name should be at least 2 characters.";
          return "";
        },
      },
      email: {
        input: emailInput,
        wrap: form.querySelector('[data-field="email"]'),
        errorEl: document.getElementById("contact-email-error"),
        touched: false,
        validate(val) {
          const v = val.trim();
          if (!v) return "Please enter your email address.";
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
            return "Please enter a valid email address (e.g. you@example.com).";
          }
          return "";
        },
      },
      message: {
        input: messageInput,
        wrap: form.querySelector('[data-field="message"]'),
        errorEl: document.getElementById("contact-message-error"),
        touched: false,
        validate(val) {
          const v = val.trim();
          if (!v) return "Please tell me a bit about your project.";
          if (v.length < 10) return "Message should be at least 10 characters.";
          return "";
        },
      },
    };

    function setFieldState(key, errorMsg, showValid = true) {
      const f = fields[key];
      if (!f || !f.input || !f.wrap || !f.errorEl) return true;
      const isInvalid = Boolean(errorMsg);
      f.wrap.classList.toggle("is-invalid", isInvalid);
      f.wrap.classList.toggle("is-valid", !isInvalid && showValid && f.input.value.trim().length > 0);
      f.input.setAttribute("aria-invalid", isInvalid ? "true" : "false");
      f.errorEl.textContent = errorMsg;
      return !isInvalid;
    }

    function validateField(key) {
      const f = fields[key];
      if (!f || !f.input) return true;
      return setFieldState(key, f.validate(f.input.value));
    }

    function clearStatus() {
      if (!statusEl) return;
      statusEl.hidden = true;
      statusEl.className = "form-status";
      statusEl.innerHTML = "";
    }

    function buildMailtoHref(nameVal, emailVal, msgVal) {
      const subject = encodeURIComponent(
        formCfg.subject ? `${formCfg.subject} (${nameVal})` : `Portfolio Inquiry from ${nameVal}`
      );
      const body = encodeURIComponent(`Name: ${nameVal}\nEmail: ${emailVal}\n\nMessage:\n${msgVal}`);
      return `mailto:${targetEmail}?subject=${subject}&body=${body}`;
    }

    function showStatus(type, message, fallbackHref = "") {
      if (!statusEl) return;
      const iconSvg =
        type === "success"
          ? `<svg class="form-status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="m8.2 12.2 2.5 2.6 5.1-5.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
          : `<svg class="form-status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 8v5M12 16.5h.01" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

      const fallbackHtml = fallbackHref
        ? `<div class="form-status-actions">
             <a href="${escapeHtml(fallbackHref)}" class="btn btn--outline btn--sm">Open in Email App ↗</a>
           </div>`
        : "";

      statusEl.className = `form-status form-status--${type}`;
      statusEl.innerHTML = `
        <div class="form-status-row">
          ${iconSvg}
          <span>${escapeHtml(message)}</span>
        </div>
        ${fallbackHtml}
      `;
      statusEl.hidden = false;
      requestAnimationFrame(updateTimelineMetrics);
    }

    Object.keys(fields).forEach((key) => {
      const f = fields[key];
      if (!f.input) return;

      f.input.addEventListener("blur", () => {
        if (f.input.value.trim().length > 0 || f.touched) {
          f.touched = true;
          validateField(key);
        }
      });

      f.input.addEventListener("input", () => {
        if (f.touched || f.wrap.classList.contains("is-invalid")) {
          validateField(key);
        } else if (f.validate(f.input.value) === "") {
          setFieldState(key, "", true);
        }
        if (statusEl && !statusEl.hidden && statusEl.classList.contains("form-status--error")) {
          clearStatus();
        }
      });
    });

    let isSubmitting = false;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      clearStatus();

      // Silently ignore spam bots filling the hidden honeypot
      if (honeyInput && honeyInput.value.trim() !== "") {
        showStatus("success", formCfg.successMessage || "Thank you! Your message has been sent.");
        form.reset();
        return;
      }

      let firstInvalid = null;
      ["name", "email", "message"].forEach((key) => {
        fields[key].touched = true;
        const ok = validateField(key);
        if (!ok && !firstInvalid) firstInvalid = fields[key].input;
      });

      if (firstInvalid) {
        showStatus("error", "Please check the highlighted fields before sending your message.");
        firstInvalid.focus();
        return;
      }

      const nameVal = nameInput.value.trim();
      const emailVal = emailInput.value.trim();
      const messageVal = messageInput.value.trim();

      isSubmitting = true;
      submitBtn.disabled = true;
      submitBtn.classList.add("is-loading");
      if (submitLabel) submitLabel.textContent = sendingText;

      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 12000) : null;

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            name: nameVal,
            email: emailVal,
            message: messageVal,
            _subject: formCfg.subject ? `${formCfg.subject} — ${nameVal}` : `New message from ${nameVal}`,
            _replyto: emailVal,
            _template: "table",
            _honey: "",
          }),
          signal: controller ? controller.signal : undefined,
        });

        let payload = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }

        const delivered =
          response.ok &&
          (!payload || payload.success === true || payload.success === "true");

        if (!delivered) {
          throw new Error((payload && payload.message) || "Submission failed");
        }

        showStatus(
          "success",
          formCfg.successMessage ||
            "Thank you! Your message has been sent to Ahnaf. I'll reply soon."
        );
        form.reset();
        Object.keys(fields).forEach((key) => {
          fields[key].touched = false;
          setFieldState(key, "", false);
        });
      } catch {
        const fallbackHref = buildMailtoHref(nameVal, emailVal, messageVal);
        showStatus(
          "error",
          formCfg.errorMessage ||
            "Unable to send right now. Please try again, or open your message directly in your email app below.",
          fallbackHref
        );
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
        isSubmitting = false;
        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading");
        if (submitLabel) submitLabel.textContent = defaultSubmitText;
      }
    });
  }

  /* --------------------------------------------------------------------------
     6b. Subtle, Smooth Scroll-Based Reveal Animations (Desktop & Mobile)
  -------------------------------------------------------------------------- */
  let revealObserver = null;
  const pendingReveals = new Set();

  function markRevealed(el, immediate = false) {
    if (!el || el.classList.contains("is-visible")) return;
    pendingReveals.delete(el);
    if (revealObserver) revealObserver.unobserve(el);

    if (immediate || prefersReducedMotion) {
      el.classList.add("is-visible", "is-settled");
      return;
    }

    el.classList.add("is-visible");
    const delayStr = el.style.getPropertyValue("--reveal-delay") || "0ms";
    const delayMs = parseFloat(delayStr) || 0;
    setTimeout(() => {
      el.classList.add("is-settled");
    }, 860 + delayMs);
  }

  function sweepVisibleReveals() {
    if (!pendingReveals.size) return;
    const vh = window.innerHeight || 800;
    pendingReveals.forEach((el) => {
      if (!el.isConnected) {
        pendingReveals.delete(el);
        if (revealObserver) revealObserver.unobserve(el);
        return;
      }
      const rect = el.getBoundingClientRect();
      // Reveal anything already inside or scrolled above the viewport so nothing stays invisible
      if (rect.top <= vh * 0.96) {
        markRevealed(el, rect.bottom < 0);
      }
    });
  }

  function observeReveals(root = document) {
    const els = Array.from(root.querySelectorAll(".reveal:not(.is-visible)"));
    if (!els.length) return;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      els.forEach((el) => markRevealed(el, true));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
              markRevealed(entry.target, false);
            }
          });
        },
        {
          rootMargin: "0px 0px -4% 0px",
          threshold: 0.05,
        }
      );

      let sweepTicking = false;
      window.addEventListener(
        "scroll",
        () => {
          if (!pendingReveals.size || sweepTicking) return;
          sweepTicking = true;
          requestAnimationFrame(() => {
            sweepVisibleReveals();
            sweepTicking = false;
          });
        },
        { passive: true }
      );
    }

    const vh = window.innerHeight || 800;
    els.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= vh * 0.94) {
        markRevealed(el, rect.bottom < 0);
      } else {
        pendingReveals.add(el);
        revealObserver.observe(el);
      }
    });
  }

  function setupScrollReveal() {
    observeReveals(document);
  }

  /* --------------------------------------------------------------------------
     6c. Frosted Glass Section Header Sweep (Scroll Arrival + Direct Nav)
  -------------------------------------------------------------------------- */
  function setupSectionGlassHeaders() {
    const headers = Array.from(document.querySelectorAll(".section-glass-header"));
    if (!headers.length) return;

    const sweepTimers = new WeakMap();

    function triggerGlassSweep(headerEl) {
      if (!headerEl || prefersReducedMotion) {
        if (headerEl) headerEl.classList.add("is-glass-active");
        return;
      }

      const prevTimer = sweepTimers.get(headerEl);
      if (prevTimer) clearTimeout(prevTimer);

      headerEl.classList.add("is-glass-active");
      headerEl.classList.remove("is-glass-sweeping");

      // Restart arrival light sweep on the next frame (zero forced layout read)
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          headerEl.classList.add("is-glass-sweeping");
          const endTimer = setTimeout(() => {
            headerEl.classList.remove("is-glass-sweeping");
            sweepTimers.delete(headerEl);
          }, 2550);
          sweepTimers.set(headerEl, endTimer);
        });
      });
    }

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      headers.forEach((h) => h.classList.add("is-glass-active"));
      return;
    }

    // Trigger gentle glass glow + light sweep whenever a section heading scrolls into view
    const glassObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            el.classList.add("is-glass-inview");
            triggerGlassSweep(el);
          } else {
            el.classList.remove("is-glass-inview");
          }
        });
      },
      {
        rootMargin: "-6% 0px -10% 0px",
        threshold: 0.18,
      }
    );

    headers.forEach((h) => glassObserver.observe(h));

    // Also trigger the glass light sweep when visitors navigate directly to Work, About, or Contact
    function triggerForSectionId(sectionId, delayMs = 360) {
      if (!sectionId) return;
      const targetHeader = document.querySelector(
        `.section-glass-header[data-glass-section="${CSS.escape(sectionId)}"]`
      );
      if (!targetHeader) return;
      setTimeout(() => {
        targetHeader.classList.add("is-glass-inview");
        triggerGlassSweep(targetHeader);
      }, delayMs);
    }

    document.addEventListener(
      "click",
      (e) => {
        const link = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
        if (link) {
          const id = (link.getAttribute("href") || "").slice(1);
          if (id === "work" || id === "about" || id === "contact") {
            triggerForSectionId(id, 380);
          }
          return;
        }
        const clip = e.target && e.target.closest ? e.target.closest(".nle-clip[data-target]") : null;
        if (clip) {
          const id = clip.dataset.target;
          if (id === "work" || id === "about" || id === "contact") {
            triggerForSectionId(id, 380);
          }
        }
      },
      { passive: true }
    );

    window.addEventListener("hashchange", () => {
      const id = window.location.hash.replace(/^#/, "");
      if (id === "work" || id === "about" || id === "contact") {
        triggerForSectionId(id, 220);
      }
    });
  }

  /* --------------------------------------------------------------------------
     6d. Interactive Liquid Glass Specular Glint Tracking (Desktop & Mobile)
  -------------------------------------------------------------------------- */
  function setupLiquidGlassLight() {
    if (prefersReducedMotion) return;

    const GLASS_SELECTOR =
      ".section-glass-header, .surface-card, .project-card, .contact-form-card";
    let activeTarget = null;
    let rafId = null;
    let pendingX = 0;
    let pendingY = 0;

    function applyGlint() {
      rafId = null;
      if (!activeTarget) return;
      const rect = activeTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const xPct = Math.max(0, Math.min(100, ((pendingX - rect.left) / rect.width) * 100));
      const yPct = Math.max(0, Math.min(100, ((pendingY - rect.top) / rect.height) * 100));
      activeTarget.style.setProperty("--gx", `${xPct.toFixed(1)}%`);
      activeTarget.style.setProperty("--gy", `${yPct.toFixed(1)}%`);
    }

    function updateGlint(target, x, y) {
      if (!target) {
        activeTarget = null;
        return;
      }
      activeTarget = target;
      pendingX = x;
      pendingY = y;
      if (!rafId) rafId = requestAnimationFrame(applyGlint);
    }

    document.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        const target = e.target && e.target.closest ? e.target.closest(GLASS_SELECTOR) : null;
        updateGlint(target, e.clientX, e.clientY);
      },
      { passive: true }
    );

    document.addEventListener(
      "touchstart",
      (e) => {
        const touch = e.touches && e.touches[0];
        if (!touch) return;
        const target = e.target && e.target.closest ? e.target.closest(GLASS_SELECTOR) : null;
        updateGlint(target, touch.clientX, touch.clientY);
      },
      { passive: true }
    );

    document.addEventListener(
      "touchmove",
      (e) => {
        const touch = e.touches && e.touches[0];
        if (!touch) return;
        const target = e.target && e.target.closest ? e.target.closest(GLASS_SELECTOR) : null;
        updateGlint(target, touch.clientX, touch.clientY);
      },
      { passive: true }
    );
  }

  function setupFloatingTools() {
    const heroSection = document.getElementById("intro");
    const blastZone = document.getElementById("tool-blast-zone");
    const vaultBtn = document.getElementById("tool-vault-trigger");
    const tools = Array.from(document.querySelectorAll(".tool-float"));
    if (!heroSection || !tools.length) return;

    // Choreographed Blast-Out-Of-Box -> Scattered Float -> Soft Disperse -> Re-Blast Cycle
    if (blastZone) {
      if (prefersReducedMotion) {
        blastZone.classList.add("is-settled-static");
      } else {
        let cycleTimer = null;
        let disperseTimer = null;
        let isHoveredOrFocused = false;
        let isInViewport = true;

        const clearTimers = () => {
          if (cycleTimer) {
            clearTimeout(cycleTimer);
            cycleTimer = null;
          }
          if (disperseTimer) {
            clearTimeout(disperseTimer);
            disperseTimer = null;
          }
        };

        const fireBlast = () => {
          clearTimers();
          blastZone.classList.remove("is-dispersing", "is-blasting");
          // Force clean animation restart on next paint frame
          void blastZone.offsetWidth;
          blastZone.classList.add("is-blasting");

          // Let all 9 logos float peacefully scattered outside the box, then gently disperse & re-blast
          cycleTimer = setTimeout(() => {
            if (isHoveredOrFocused || !isInViewport) {
              // Wait politely if visitor is hovering an icon or scrolled away
              scheduleRetryCheck();
              return;
            }
            blastZone.classList.remove("is-blasting");
            blastZone.classList.add("is-dispersing");
            disperseTimer = setTimeout(() => {
              fireBlast();
            }, 760);
          }, 6800);
        };

        const scheduleRetryCheck = () => {
          clearTimers();
          cycleTimer = setTimeout(() => {
            if (!isHoveredOrFocused && isInViewport) {
              blastZone.classList.remove("is-blasting");
              blastZone.classList.add("is-dispersing");
              disperseTimer = setTimeout(fireBlast, 780);
            } else {
              scheduleRetryCheck();
            }
          }, 1600);
        };

        // Pause auto-disperse while user inspects or focuses any floating logo or box
        blastZone.addEventListener("pointerenter", () => {
          isHoveredOrFocused = true;
        });
        blastZone.addEventListener("pointerleave", () => {
          isHoveredOrFocused = false;
        });
        blastZone.addEventListener("focusin", () => {
          isHoveredOrFocused = true;
        });
        blastZone.addEventListener("focusout", () => {
          isHoveredOrFocused = false;
        });

        // Clicking the Liquid Glass Box triggers an immediate explosive re-blast
        if (vaultBtn) {
          vaultBtn.addEventListener("click", () => {
            fireBlast();
          });
        }

        // Only auto-loop while hero blast zone is actually visible in viewport
        if ("IntersectionObserver" in window) {
          const blastObs = new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                isInViewport = entry.isIntersecting;
              });
            },
            { threshold: 0.1 }
          );
          blastObs.observe(blastZone);
        }

        // Launch the initial explosive blast cleanly right after initial paint
        requestAnimationFrame(() => {
          setTimeout(fireBlast, 140);
        });
      }
    }

    // Responsive, smooth parallax for BOTH desktop mouse pointers and mobile touch/finger drag
    if (!prefersReducedMotion) {
      let rafId = null;
      let resetTimer = null;
      let curX = 0;
      let curY = 0;
      let targetX = 0;
      let targetY = 0;
      let lerpSpeed = 0.14;

      const stepParallax = () => {
        curX += (targetX - curX) * lerpSpeed;
        curY += (targetY - curY) * lerpSpeed;

        tools.forEach((el) => {
          const depth = Number(el.dataset.depth || 14);
          // Expressive floating parallax without pushing neighbor logos into collision
          el.style.setProperty("--px", `${(curX * depth * 0.35).toFixed(2)}px`);
          el.style.setProperty("--py", `${(curY * depth * 0.78).toFixed(2)}px`);
        });

        const remaining = Math.abs(targetX - curX) + Math.abs(targetY - curY);
        if (remaining > 0.004) {
          rafId = requestAnimationFrame(stepParallax);
        } else {
          curX = targetX;
          curY = targetY;
          rafId = null;
        }
      };

      const ensureLoop = () => {
        if (!rafId) rafId = requestAnimationFrame(stepParallax);
      };

      const updateFromClientCoords = (clientX, clientY, scale = 1, speed = 0.14) => {
        const rect = heroSection.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
        targetX = Math.max(-1, Math.min(1, nx)) * scale;
        targetY = Math.max(-1, Math.min(1, ny)) * scale;
        lerpSpeed = speed;
        ensureLoop();
      };

      const resetParallax = (speed = 0.08) => {
        targetX = 0;
        targetY = 0;
        lerpSpeed = speed;
        ensureLoop();
      };

      // Responsive desktop mouse parallax
      heroSection.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        updateFromClientCoords(e.clientX, e.clientY, 1, 0.14);
      });

      heroSection.addEventListener("pointerleave", (e) => {
        if (e.pointerType === "touch") return;
        resetParallax(0.08);
      });

      // Responsive, smooth mobile touch & finger-drag parallax (passive, zero scroll block)
      const handleTouch = (e) => {
        const touch = e.touches && e.touches[0];
        if (!touch) return;
        if (resetTimer) {
          clearTimeout(resetTimer);
          resetTimer = null;
        }
        updateFromClientCoords(touch.clientX, touch.clientY, 0.75, 0.11);
      };

      const handleTouchEnd = () => {
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => resetParallax(0.065), 420);
      };

      heroSection.addEventListener("touchstart", handleTouch, { passive: true });
      heroSection.addEventListener("touchmove", handleTouch, { passive: true });
      heroSection.addEventListener("touchend", handleTouchEnd, { passive: true });
      heroSection.addEventListener("touchcancel", handleTouchEnd, { passive: true });
    }

    // Clicking a floating logo jumps smoothly to the Software & AI Stack and highlights that tool
    tools.forEach((btn) => {
      btn.addEventListener("click", () => {
        const toolName = btn.dataset.tool;
        const aboutSec = document.getElementById("about");
        if (aboutSec) {
          aboutSec.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
        }
        if (toolName) {
          document.querySelectorAll(".skill-pill.is-highlighted").forEach((el) => {
            el.classList.remove("is-highlighted");
          });
          const match = document.querySelector(`.skill-pill[data-skill-name="${CSS.escape(toolName)}"]`);
          if (match) {
            match.classList.add("is-highlighted");
            setTimeout(() => match.classList.remove("is-highlighted"), 2200);
          }
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     7. Interactive Greenish Flame Waves on Clean White Canvas (Desktop & Mobile)
        Runs at lightweight 1x DPR and pauses briefly during scroll bursts for locked 60fps
  -------------------------------------------------------------------------- */
  function setupFlameWaves() {
    const canvas = document.getElementById("flame-waves-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let time = 0;
    let lastTs = 0;
    let lastScrollY = window.scrollY;
    let scrollDraft = 0;

    // Interactive pointer state (smoothly damped; touch runs at 50% speed & energy)
    const pointer = {
      x: 0.5,
      y: 0.5,
      tx: 0.5,
      ty: 0.5,
      vx: 0,
      vy: 0,
      energy: 0,
      targetEnergy: 0,
      px: 0,
      py: 0,
      isTouch: false,
    };

    // Click / tap flame ripples
    const ripples = [];

    // Delicate rising emerald flame sparks (lightweight for 60fps smooth scroll)
    const sparks = [];
    const SPARK_COUNT = 16;

    function createSpark(randomY = false) {
      return {
        x: Math.random() * (width || window.innerWidth),
        y: randomY ? Math.random() * (height || window.innerHeight) : (height || window.innerHeight) + 20 + Math.random() * 80,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -(0.35 + Math.random() * 0.75),
        size: 1.5 + Math.random() * 2.6,
        alpha: 0.14 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
        wobble: 0.4 + Math.random() * 0.9,
        hue: Math.random() > 0.4 ? "emerald" : "pine",
      };
    }

    // Layered vivid organic emerald-jade liquid ribbons spanning FULL viewport height
    // so every transparent Liquid Glass panel across ALL sections has unmistakable refractive depth
    const layers = [
      {
        // High upper-viewport luminous emerald liquid ribbon (visible right behind navbar & section headers)
        baseY: 0.14,
        amp: 36,
        flameHeight: 74,
        thickness: 170,
        freq1: 0.0024,
        freq2: 0.0056,
        freq3: 0.0102,
        speed1: -0.48,
        speed2: 0.84,
        speed3: -1.18,
        phase: 1.2,
        tilt: 0.06,
        pointerPull: 44,
        colors: ["rgba(255, 255, 255, 0)", "rgba(32, 174, 118, 0.28)", "rgba(104, 214, 164, 0.22)", "rgba(255, 255, 255, 0)"],
        darkColors: ["rgba(6, 13, 10, 0)", "rgba(32, 198, 132, 0.26)", "rgba(18, 128, 86, 0.22)", "rgba(6, 13, 10, 0)"],
        crestColor: "rgba(24, 158, 106, 0.34)",
        darkCrestColor: "rgba(74, 240, 174, 0.38)",
        fillDown: false,
      },
      {
        // Upper-mid emerald aurora silk (flows behind hero portrait, top project cards & about bio)
        baseY: 0.36,
        amp: 48,
        flameHeight: 102,
        thickness: 215,
        freq1: 0.0022,
        freq2: 0.0052,
        freq3: 0.0096,
        speed1: 0.5,
        speed2: -0.88,
        speed3: 1.28,
        phase: 0.4,
        tilt: -0.07,
        pointerPull: 56,
        colors: ["rgba(41, 82, 74, 0)", "rgba(24, 168, 112, 0.3)", "rgba(96, 206, 156, 0.24)", "rgba(255, 255, 255, 0)"],
        darkColors: ["rgba(6, 13, 10, 0)", "rgba(26, 186, 122, 0.28)", "rgba(16, 116, 78, 0.24)", "rgba(6, 13, 10, 0)"],
        crestColor: "rgba(22, 156, 104, 0.36)",
        darkCrestColor: "rgba(68, 234, 168, 0.42)",
        fillDown: false,
      },
      {
        // Center-canvas lush emerald-pine liquid wave (flows right behind middle cards, services & contact form)
        baseY: 0.58,
        amp: 54,
        flameHeight: 124,
        thickness: 240,
        freq1: 0.0026,
        freq2: 0.0058,
        freq3: 0.0112,
        speed1: -0.58,
        speed2: 0.98,
        speed3: -1.42,
        phase: 2.1,
        tilt: 0.06,
        pointerPull: 68,
        colors: ["rgba(255, 255, 255, 0)", "rgba(20, 156, 104, 0.32)", "rgba(92, 198, 148, 0.25)", "rgba(255, 255, 255, 0)"],
        darkColors: ["rgba(6, 13, 10, 0)", "rgba(24, 178, 118, 0.3)", "rgba(14, 106, 72, 0.24)", "rgba(6, 13, 10, 0)"],
        crestColor: "rgba(20, 148, 98, 0.38)",
        darkCrestColor: "rgba(62, 228, 162, 0.44)",
        fillDown: false,
      },
      {
        // Lush lower-mid rising LuMexa emerald flame tongues
        baseY: 0.78,
        amp: 48,
        flameHeight: 145,
        thickness: 270,
        freq1: 0.003,
        freq2: 0.0068,
        freq3: 0.0128,
        speed1: 0.72,
        speed2: -1.18,
        speed3: 1.7,
        phase: 3.7,
        tilt: -0.03,
        pointerPull: 84,
        colors: ["rgba(18, 154, 102, 0.36)", "rgba(44, 196, 132, 0.28)", "rgba(124, 174, 146, 0.14)", "rgba(255, 255, 255, 0)"],
        darkColors: ["rgba(16, 126, 84, 0.36)", "rgba(38, 206, 138, 0.28)", "rgba(12, 62, 44, 0.26)", "rgba(6, 13, 10, 0)"],
        crestColor: "rgba(18, 166, 110, 0.42)",
        darkCrestColor: "rgba(74, 240, 172, 0.48)",
        fillDown: true,
      },
      {
        // Deep pine-emerald foreground rising liquid wave along bottom edge
        baseY: 0.91,
        amp: 38,
        flameHeight: 128,
        thickness: 230,
        freq1: 0.0036,
        freq2: 0.0082,
        freq3: 0.0145,
        speed1: -0.84,
        speed2: 1.4,
        speed3: -1.94,
        phase: 5.2,
        tilt: 0.02,
        pointerPull: 96,
        colors: ["rgba(31, 82, 70, 0.38)", "rgba(24, 138, 94, 0.28)", "rgba(104, 202, 156, 0.14)", "rgba(255, 255, 255, 0)"],
        darkColors: ["rgba(14, 96, 66, 0.42)", "rgba(28, 168, 114, 0.3)", "rgba(8, 42, 30, 0.32)", "rgba(6, 13, 10, 0)"],
        crestColor: "rgba(31, 82, 70, 0.38)",
        darkCrestColor: "rgba(66, 224, 160, 0.42)",
        fillDown: true,
      },
    ];

    function resize(force = false) {
      // Soft gradient waves look identical at 1x DPR and use up to 4x fewer pixels on mobile GPUs
      dpr = 1;
      const newWidth = document.documentElement.clientWidth || window.innerWidth;
      const bgHeight = canvas.parentElement ? canvas.parentElement.clientHeight : 0;
      const newHeight = Math.max(window.innerHeight, bgHeight);

      // On mobile browsers (especially iOS Safari), scrolling hides/shows the URL bar and fires resize.
      // Never wipe the canvas buffer when only toolbar height fluctuates!
      if (!force && width > 0 && newWidth === width && newHeight <= height) {
        return;
      }

      width = newWidth;
      height = newHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (sparks.length === 0) {
        for (let i = 0; i < SPARK_COUNT; i++) {
          sparks.push(createSpark(true));
        }
      }

      // Immediately redraw synchronously so canvas is NEVER blank for even a single frame after resize
      drawFrame(prefersReducedMotion ? 2.4 : time, 0.016);
    }

    function computeWaveY(layer, x, t) {
      const isNarrow = width < 640;
      const freqScale = isNarrow ? 1.35 : 1;
      const ampScale = isNarrow ? 0.65 : 1;
      const nx = x / Math.max(1, width);
      const base = height * layer.baseY + (nx - 0.5) * height * layer.tilt;
      const w1 = Math.sin(x * layer.freq1 * freqScale + t * layer.speed1 + layer.phase);
      const w2 = Math.cos(x * layer.freq2 * freqScale + t * layer.speed2 + layer.phase * 1.4);
      const w3 = Math.sin(x * layer.freq3 * freqScale + t * layer.speed3 + layer.phase * 0.7);

      // Flame-tongue shaping: sharper organic rising crests, gentler troughs
      const rawWave = w1 * 0.52 + w2 * 0.31 + w3 * 0.17;
      const tongue = Math.pow(Math.max(0, 0.5 + 0.5 * (w1 * 0.6 + w3 * 0.4)), 2.15);
      let y =
        base +
        rawWave * layer.amp * ampScale -
        tongue * layer.flameHeight * ampScale * (0.55 + Math.min(0.45, Math.abs(scrollDraft) * 0.12));

      // Interactive cursor lift & fluid curl wake
      if (pointer.energy > 0.01) {
        const dx = x - pointer.px;
        const dy = y - pointer.py;
        const distSq = dx * dx + dy * dy * 0.45;
        const radius = Math.max(160, width * 0.19);
        const influence = Math.exp(-distSq / (2 * radius * radius)) * pointer.energy;
        const curl = Math.sin(dx * 0.016 - t * 2.8) * 11 * influence;
        y -= influence * (layer.pointerPull * 0.8) + curl + pointer.vy * 0.14 * influence;
      }

      // Click / tap expanding wave ripples
      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i];
        const dist = Math.abs(x - r.x);
        const ringDelta = Math.abs(dist - r.radius);
        if (ringDelta < 115) {
          const ringStrength = Math.cos((ringDelta / 115) * Math.PI * 0.5) * r.alpha;
          const yProx = Math.exp(-Math.pow((y - r.y) / 250, 2));
          y -= ringStrength * yProx * 34;
        }
      }

      return y;
    }

    function drawFlameLayer(layer, t) {
      const step = width < 600 ? 18 : 22;
      const cols = Math.ceil(width / step) + 1;
      const pts = new Array(cols);

      let minY = height;
      for (let i = 0; i < cols; i++) {
        const x = Math.min(width, i * step);
        const y = computeWaveY(layer, x, t);
        pts[i] = { x, y };
        if (y < minY) minY = y;
      }

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);

      const dark = isDarkTheme();
      const palette = dark && layer.darkColors ? layer.darkColors : layer.colors;
      const crest = dark && layer.darkCrestColor ? layer.darkCrestColor : layer.crestColor;

      if (layer.fillDown) {
        ctx.lineTo(width, height + 20);
        ctx.lineTo(0, height + 20);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, Math.max(0, minY - 20), 0, height);
        grad.addColorStop(0, palette[3]);
        grad.addColorStop(0.28, palette[1]);
        grad.addColorStop(0.68, palette[0]);
        grad.addColorStop(1, palette[2]);
        ctx.fillStyle = grad;
        ctx.fill();
      } else {
        // Flowing double-edged flame silk ribbon
        for (let i = pts.length - 1; i >= 0; i--) {
          const p = pts[i];
          const ribbonDepth = layer.thickness * (0.72 + 0.28 * Math.sin(p.x * 0.004 - t * 0.8 + layer.phase));
          ctx.lineTo(p.x, p.y + ribbonDepth);
        }
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, Math.max(0, minY), 0, Math.min(height, minY + layer.thickness + 120));
        grad.addColorStop(0, palette[0]);
        grad.addColorStop(0.32, palette[1]);
        grad.addColorStop(0.68, palette[2]);
        grad.addColorStop(1, palette[3]);
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // Luminous emerald crest edge stroke
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      ctx.lineTo(last.x, last.y);
      ctx.strokeStyle = crest;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    function updateAndDrawRipples(dt) {
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += dt * 290;
        r.alpha *= Math.pow(0.28, dt);
        if (r.alpha < 0.015) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(34, 174, 118, ${(r.alpha * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }

    function updateAndDrawSparks(dt, t) {
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        if (!prefersReducedMotion) {
          s.y += (s.vy * 0.8 - Math.min(1.5, Math.abs(scrollDraft) * 0.12)) * (dt * 60);
          s.x += (s.vx * 0.8 + Math.sin(t * s.wobble * 0.85 + s.phase) * 0.36) * (dt * 60);

          if (pointer.energy > 0.05) {
            const dx = s.x - pointer.px;
            const dy = s.y - pointer.py;
            const d2 = dx * dx + dy * dy;
            if (d2 < 14000 && d2 > 4) {
              const d = Math.sqrt(d2);
              const push = (1 - d / 118) * 0.48 * pointer.energy;
              s.x += (dx / d) * push;
              s.y -= push * 0.55;
            }
          }

          if (s.y < -30 || s.x < -40 || s.x > width + 40) {
            sparks[i] = createSpark(false);
            continue;
          }
        }

        const fadeY = Math.min(1, s.y / Math.max(1, height * 0.25)) * Math.min(1, (height - s.y + 40) / 100);
        const a = Math.max(0, s.alpha * fadeY);
        if (a <= 0.005) continue;

        // Lightweight two-circle soft glow (zero per-frame CanvasGradient heap allocations)
        const dark = isDarkTheme();
        const baseColor = dark
          ? s.hue === "emerald"
            ? "74, 240, 174"
            : "44, 198, 136"
          : s.hue === "emerald"
            ? "28, 178, 118"
            : "41, 82, 74";
        ctx.fillStyle = `rgba(${baseColor}, ${(a * (dark ? 0.36 : 0.28)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${baseColor}, ${(a * (dark ? 1.2 : 1)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawFrame(t, dt = 0.03) {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < layers.length; i++) {
        drawFlameLayer(layers[i], t);
      }
      updateAndDrawRipples(dt);
      updateAndDrawSparks(dt, t);
    }

    onThemeChangeRedraw = () => {
      if (width > 0 && height > 0) {
        drawFrame(prefersReducedMotion ? 2.4 : time, 0.016);
      }
    };

    let lastDrawTs = 0;
    function tick(ts) {
      if (document.hidden) {
        rafId = null;
        return;
      }

      // Smooth ~45-50fps desktop / ~38fps mobile keeps waves silky while staying cool
      const minFrameMs = width < 640 ? 25 : 20;
      if (lastDrawTs && ts - lastDrawTs < minFrameMs) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = lastTs ? Math.min(0.06, (ts - lastTs) / 1000) : 0.03;
      lastTs = ts;
      lastDrawTs = ts;

      // Keep waves continuously visible & smoothly alive during scroll (only pause when modal is open)
      if (!document.body.classList.contains("modal-open")) {
        // Responsive smooth pointer interpolation
        const prevPx = pointer.px;
        const prevPy = pointer.py;
        const followRate = pointer.isTouch ? 3.5 : 5.5;
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * followRate);
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * followRate);
        pointer.px = pointer.x * width;
        pointer.py = pointer.y * height;
        pointer.vx = pointer.px - prevPx;
        pointer.vy = pointer.py - prevPy;
        pointer.energy += (pointer.targetEnergy - pointer.energy) * Math.min(1, dt * 4.2);
        pointer.targetEnergy *= Math.pow(0.72, dt);

        // Smooth scroll velocity draft
        scrollDraft *= Math.pow(0.12, dt);

        // Lively, fluid flame wave motion
        time += dt * 1.45 * (1 + Math.min(1.2, Math.abs(scrollDraft) * 0.06));
        drawFrame(time, dt);
      }

      rafId = requestAnimationFrame(tick);
    }

    function spawnBurst(clientX, clientY, isTouchBurst = false) {
      if (prefersReducedMotion) return;
      ripples.push({ x: clientX, y: clientY, radius: 10, alpha: isTouchBurst ? 0.45 : 0.7 });
      const count = isTouchBurst ? 2 : 4;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7);
        const speed = (0.35 + Math.random() * 0.65) * (isTouchBurst ? 0.65 : 1);
        sparks.push({
          x: clientX + (Math.random() - 0.5) * 12,
          y: clientY + (Math.random() - 0.5) * 12,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.28,
          size: 1.8 + Math.random() * 1.8,
          alpha: isTouchBurst ? 0.2 : 0.26,
          phase: Math.random() * Math.PI * 2,
          wobble: 0.65,
          hue: "emerald",
        });
      }
      if (sparks.length > SPARK_COUNT + 14) {
        sparks.splice(0, sparks.length - (SPARK_COUNT + 14));
      }
    }

    // Events
    window.addEventListener("resize", () => resize(false), { passive: true });
    window.addEventListener("orientationchange", () => setTimeout(() => resize(true), 120), { passive: true });

    window.addEventListener(
      "pointermove",
      (e) => {
        if (prefersReducedMotion || e.pointerType === "touch") return;
        pointer.isTouch = false;
        pointer.tx = e.clientX / Math.max(1, width);
        pointer.ty = e.clientY / Math.max(1, height);
        pointer.targetEnergy = 0.85;
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerdown",
      (e) => {
        if (prefersReducedMotion || document.body.classList.contains("modal-open")) return;
        const touchEvent = e.pointerType === "touch";
        pointer.isTouch = touchEvent;
        pointer.tx = e.clientX / Math.max(1, width);
        pointer.ty = e.clientY / Math.max(1, height);
        pointer.targetEnergy = touchEvent ? 0.45 : 0.85;
        spawnBurst(e.clientX, e.clientY, touchEvent);
      },
      { passive: true }
    );

    // Passive mobile touch tracking (50% calmer responsiveness & energy)
    const onTouchFlame = (e) => {
      if (prefersReducedMotion || document.body.classList.contains("modal-open")) return;
      const touch = e.touches && e.touches[0];
      if (!touch) return;
      pointer.isTouch = true;
      pointer.tx = touch.clientX / Math.max(1, width);
      pointer.ty = touch.clientY / Math.max(1, height);
      pointer.targetEnergy = 0.45;
    };

    window.addEventListener("touchstart", onTouchFlame, { passive: true });
    window.addEventListener("touchmove", onTouchFlame, { passive: true });

    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY;
        const delta = y - lastScrollY;
        lastScrollY = y;
        scrollDraft = Math.max(-18, Math.min(18, scrollDraft + delta * 0.08));
      },
      { passive: true }
    );

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !prefersReducedMotion && !rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    });

    resize(true);
    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(tick);
    }
  }

  /* --------------------------------------------------------------------------
     8. Smooth, Localized Luminous Deep-Green Cursor & Touch Feedback Glow
  -------------------------------------------------------------------------- */
  function setupCursorGlow() {
    const glowEl = document.getElementById("cursor-glow");
    if (!glowEl || prefersReducedMotion) return;

    let x = -200;
    let y = -200;
    let tx = x;
    let ty = y;
    let active = false;
    let lerpRate = 0.18;
    let rafId = null;
    let fadeTimer = null;

    function applyPos(px, py) {
      glowEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
    }

    function animate() {
      x += (tx - x) * lerpRate;
      y += (ty - y) * lerpRate;
      applyPos(x, y);

      const dist = Math.abs(tx - x) + Math.abs(ty - y);
      if (active || dist > 0.5) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    }

    function activateAt(clientX, clientY, snap = false, rate = 0.18) {
      if (document.body.classList.contains("modal-open")) return;
      tx = clientX;
      ty = clientY;
      lerpRate = rate;
      if (snap || !active) {
        x = clientX;
        y = clientY;
        // Write exact position synchronously BEFORE fading in so glow never teleports from old spot
        applyPos(x, y);
      }
      if (!active) {
        active = true;
        glowEl.classList.add("is-active");
      }
      if (fadeTimer) {
        clearTimeout(fadeTimer);
        fadeTimer = null;
      }
      if (!rafId) rafId = requestAnimationFrame(animate);
    }

    function fadeOut(delayMs = 0) {
      if (fadeTimer) clearTimeout(fadeTimer);
      const hide = () => {
        active = false;
        glowEl.classList.remove("is-active");
        fadeTimer = null;
      };
      if (delayMs > 0) {
        fadeTimer = setTimeout(hide, delayMs);
      } else {
        hide();
      }
    }

    function spawnTouchPulse(clientX, clientY) {
      if (document.body.classList.contains("modal-open")) return;
      const pulse = document.createElement("span");
      pulse.className = "touch-pulse";
      pulse.setAttribute("aria-hidden", "true");
      pulse.style.setProperty("--tx", `${clientX.toFixed(1)}px`);
      pulse.style.setProperty("--ty", `${clientY.toFixed(1)}px`);
      document.body.appendChild(pulse);
      const remove = () => {
        if (pulse.parentNode) pulse.parentNode.removeChild(pulse);
      };
      pulse.addEventListener("animationend", remove, { once: true });
      setTimeout(remove, 600);
    }

    // Desktop cursor tracking (smooth localized deep-green light)
    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        activateAt(e.clientX, e.clientY, !active, 0.18);
      },
      { passive: true }
    );

    document.addEventListener("pointerleave", () => fadeOut(0));
    window.addEventListener("blur", () => fadeOut(0));

    // Mobile touch feedback: instant bloom pulse on tap + tight responsive drag glow + clean lift fade
    window.addEventListener(
      "touchstart",
      (e) => {
        const touch = e.touches && e.touches[0];
        if (!touch) return;
        spawnTouchPulse(touch.clientX, touch.clientY);
        activateAt(touch.clientX, touch.clientY, true, 0.32);
      },
      { passive: true }
    );

    window.addEventListener(
      "touchmove",
      (e) => {
        const touch = e.touches && e.touches[0];
        if (!touch) return;
        activateAt(touch.clientX, touch.clientY, false, 0.32);
      },
      { passive: true }
    );

    window.addEventListener("touchend", () => fadeOut(80), { passive: true });
    window.addEventListener("touchcancel", () => fadeOut(40), { passive: true });
  }

  /* --------------------------------------------------------------------------
     9. Subtle Tap Bounce for Mobile Buttons (Zero Synchronous Reflow on touchstart)
  -------------------------------------------------------------------------- */
  function setupButtonBounce() {
    if (prefersReducedMotion || !isTouchDevice) return;
    const BUTTON_SELECTOR =
      ".btn:not(:disabled), .filter-pill:not(:disabled), .hero-studio-chip, .icon-btn:not(:disabled), .theme-toggle, .nle-nav-link";

    document.addEventListener(
      "click",
      (e) => {
        const target = e.target && e.target.closest ? e.target.closest(BUTTON_SELECTOR) : null;
        if (!target) return;

        target.classList.remove("is-tap-bouncing");
        requestAnimationFrame(() => {
          target.classList.add("is-tap-bouncing");
          const cleanup = () => {
            target.classList.remove("is-tap-bouncing");
            target.removeEventListener("animationend", cleanup);
          };
          target.addEventListener("animationend", cleanup);
          setTimeout(cleanup, 580);
        });
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------------------------
     Initialize
  -------------------------------------------------------------------------- */
  setupThemeToggle();
  hydrateContent();
  renderFilters();
  renderProjects();
  setupFloatingTools();
  setupFlameWaves();
  setupCursorGlow();
  setupButtonBounce();
  setupModalEvents();
  setupTimelineScrubber();
  setupContactForm();
  setupScrollReveal();
  setupSectionGlassHeaders();
  setupLiquidGlassLight();
  updateTimelineMetrics();
})();
