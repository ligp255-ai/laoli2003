(() => {
  "use strict";

  const PROFILE = Object.assign(
    {
      name: "李贵平",
      intro: "环境设计专业，做空间、品牌与图像。2026 届，可随时到岗。",
      location: "甘肃 · 天水",
      email: "1945343340@qq.com",
      phone: "19393185828",
      availability: "可随时到岗",
      resume: "assets/li-guiping-resume.pdf",
      portrait: "assets/img/portrait.jpg",
      focus: "室内设计 / 景观设计 / 展陈视觉 / AIGC 影像",
      skills: [],
      timeline: []
    },
    window.PROFILE || {}
  );

  const WORKS = Array.isArray(window.WORKS) ? window.WORKS : [];
  const CATEGORIES = Array.isArray(window.CATEGORIES) ? window.CATEGORIES : [];
  const GALLERY_PICKS = Array.isArray(window.GALLERY_PICKS) ? window.GALLERY_PICKS : [];

  const bySlug = new Map(WORKS.map((work) => [work.slug, work]));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });

  const pad2 = (n) => String(n).padStart(2, "0");
  const imageFor = (work, n) => (work && work.images ? work.images.find((item) => item.n === n) : null);
  const videoFor = (work) => (work && work.images ? work.images.find((item) => item.video) : null);

  function cardImage(work) {
    if (!work || !work.images || !work.images.length) return null;
    const pick = Array.isArray(work.preview) && work.preview.length ? imageFor(work, work.preview[0]) : null;
    return pick || work.images[0];
  }

  /* ---------- top-layer dialog exit fallback ---------- */

  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    window.getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = window.getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay());
  }

  async function closeTopLayer(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute("data-closing", "");
      const animations = dialog.getAnimations ? dialog.getAnimations({ subtree: true }) : [];
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((anim) => anim.finished)),
          new Promise((resolve) => window.setTimeout(resolve, 450))
        ]);
      }
      if (!dialog.hasAttribute("data-closing")) return;
      dialog.removeAttribute("data-closing");
    }
    if (dialog.open) dialog.close();
  }

  function initClosedByFallback() {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const isOutside = (event, dialog) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };
    $$('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", (event) => {
        pressedOutside = isOutside(event, dialog);
      });
      dialog.addEventListener("pointerup", (event) => {
        if (pressedOutside && isOutside(event, dialog)) {
          closeTopLayer(dialog);
        }
      });
    });
  }

  /* ---------- profile & metrics ---------- */

  function applyProfile() {
    $$("[data-profile]").forEach((element) => {
      const key = element.dataset.profile;
      if (PROFILE[key]) element.textContent = PROFILE[key];
    });

    $$("[data-profile-href]").forEach((element) => {
      const key = element.dataset.profileHref;
      if (!PROFILE[key]) return;
      if (key === "email") element.href = `mailto:${PROFILE.email}`;
      else if (key === "phone") element.href = `tel:${String(PROFILE.phone).replace(/\s+/g, "")}`;
      else element.href = PROFILE[key];
    });

    $$("[data-profile-text]").forEach((element) => {
      const key = element.dataset.profileText;
      if (PROFILE[key]) element.textContent = PROFILE[key];
    });

    $$("[data-profile-src]").forEach((element) => {
      const key = element.dataset.profileSrc;
      if (PROFILE[key]) element.src = PROFILE[key];
    });

    const skills = $("#skills");
    if (skills && PROFILE.skills.length) {
      skills.innerHTML = PROFILE.skills
        .map((item) => `<div><dt>${esc(item.label)}</dt><dd>${esc(item.value)}</dd></div>`)
        .join("");
    }

    const meta = $("#about-meta");
    if (meta && PROFILE.timeline.length) {
      meta.innerHTML = PROFILE.timeline
        .map((item) => `<div><dt>${esc(item.label)}</dt><dd>${esc(item.value)}</dd></div>`)
        .join("");
    }

    const totalItems = WORKS.reduce((sum, w) => sum + (w.images ? w.images.length : 0), 0);
    const totalVideos = WORKS.reduce(
      (sum, w) => sum + (w.images ? w.images.filter((i) => i.video).length : 0),
      0
    );
    const totalPlates = totalItems - totalVideos;

    const metricWorks = $("#metric-works");
    const metricPlates = $("#metric-plates");
    const metricVideos = $("#metric-videos");
    const metricCats = $("#metric-cats");
    const worksAllLink = $("#works-all-link");

    if (metricWorks) metricWorks.textContent = pad2(WORKS.length);
    if (metricPlates) metricPlates.textContent = `${totalPlates}+`;
    if (metricVideos) metricVideos.textContent = pad2(totalVideos);
    if (metricCats) metricCats.textContent = pad2(CATEGORIES.length);
    if (worksAllLink) worksAllLink.innerHTML = `全部 ${WORKS.length} 个项目 <span aria-hidden="true">→</span>`;

    $$("[data-field-count]").forEach((badge) => {
      const cat = badge.dataset.fieldCount;
      const count = WORKS.filter((work) => work.category === cat).length;
      badge.textContent = pad2(count);
    });

    document.title = `${PROFILE.name} · 设计作品集 2026`;
  }

  /* ---------- selected works (6 curated asymmetric editorial cards) ---------- */

  function renderSelected() {
    const host = $("#selected-grid");
    if (!host) return;

    const flagship = bySlug.get("healing-park");
    const priorityOrder = [
      "dunhuang-promo",
      "campus-corner",
      "interior-home",
      "han-character-sheets",
      "coffee-brand",
      "oriental-beauty"
    ];

    const picks = [];
    priorityOrder.forEach((slug) => {
      const work = bySlug.get(slug);
      if (work && work !== flagship) picks.push(work);
    });

    WORKS.forEach((work) => {
      if (picks.length >= 6) return;
      if (work.featured && work !== flagship && !picks.includes(work)) {
        picks.push(work);
      }
    });

    host.innerHTML = picks
      .slice(0, 6)
      .map((work, index) => {
        const image = cardImage(work);
        if (!image) return "";
        const film = videoFor(work);
        const tagClass = film ? "card-tag is-video" : "card-tag";
        const tagText = film ? `▶ ${film.duration || "影像"}` : work.category;
        return `
          <a class="work-card" href="#/work/${esc(work.slug)}" data-cursor="${film ? "播放" : "查看"}">
            <div class="card-media">
              <div class="card-badges">
                <span class="card-index">${pad2(index + 1)}</span>
                <span class="${tagClass}">${esc(tagText)}</span>
              </div>
              <img src="${esc(image.src)}" alt="${esc(work.title)}" loading="${index < 2 ? "eager" : "lazy"}" decoding="async">
            </div>
            <div class="card-foot">
              <div>
                <h3 class="card-title">${esc(work.title)}</h3>
                <p class="card-summary">${esc(work.summary)}</p>
              </div>
              <p class="card-meta">${esc(work.year)}</p>
            </div>
          </a>`;
      })
      .join("");
  }

  /* ---------- showreel cinema theater ---------- */

  let pauseShowreel = () => {};

  function initShowreel() {
    const stage = $("#reel-stage");
    const videoEl = $("#reel-video");
    const playBtn = $("#reel-play-btn");
    const playlist = $("#reel-playlist");
    const titleEl = $("#reel-stage-title");
    const summaryEl = $("#reel-stage-summary");
    const badgeEl = $("#reel-stage-badge");
    const detailLink = $("#reel-detail-link");
    const countEl = $("#reel-count");

    if (!stage || !videoEl || !playlist) return;

    const preferredSlugs = ["dunhuang-promo", "tibet-promo", "shadow-puppet", "savoye-animation"];
    const filmWorks = [];
    preferredSlugs.forEach((slug) => {
      const work = bySlug.get(slug);
      if (work && videoFor(work)) filmWorks.push(work);
    });
    WORKS.forEach((work) => {
      if (videoFor(work) && !filmWorks.includes(work)) filmWorks.push(work);
    });

    if (!filmWorks.length) return;
    if (countEl) countEl.textContent = `${pad2(filmWorks.length)} 部短片 · 支持页内直接播放`;

    let activeIndex = 0;

    const selectFilm = (index, autoplay = false) => {
      const work = filmWorks[index];
      if (!work) return;
      const item = videoFor(work);
      activeIndex = index;

      videoEl.pause();
      videoEl.controls = false;
      stage.classList.remove("is-playing");
      videoEl.poster = item.src;
      videoEl.src = item.video;
      videoEl.load();

      if (titleEl) titleEl.textContent = work.title;
      if (summaryEl) summaryEl.textContent = work.summary;
      if (badgeEl) badgeEl.textContent = `${item.duration || "HD"} · ${work.year}`;
      if (detailLink) detailLink.href = `#/work/${work.slug}`;

      $$(".reel-item", playlist).forEach((btn, idx) => {
        btn.setAttribute("aria-selected", String(idx === index));
      });

      if (autoplay) {
        videoEl.controls = true;
        videoEl.play().catch(() => {
          videoEl.controls = false;
        });
      }
    };

    playlist.innerHTML = filmWorks
      .map((work, index) => {
        const item = videoFor(work);
        return `
          <button class="reel-item" type="button" role="tab" data-film-index="${index}" aria-selected="${index === 0 ? "true" : "false"}">
            <div class="reel-thumb">
              <img src="${esc(item.thumb)}" alt="" loading="lazy" decoding="async">
            </div>
            <div class="reel-item-meta">
              <div class="reel-item-top">
                <span>${pad2(index + 1)}</span>
                <span>${esc(item.duration || "VIDEO")}</span>
              </div>
              <p class="reel-item-title">${esc(work.title)}</p>
              <p class="reel-item-en">${esc(work.en || work.category)}</p>
            </div>
          </button>`;
      })
      .join("");

    playlist.addEventListener("click", (event) => {
      const btn = event.target.closest(".reel-item");
      if (!btn) return;
      const idx = Number(btn.dataset.filmIndex);
      if (Number.isInteger(idx)) selectFilm(idx, true);
    });

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        videoEl.controls = true;
        videoEl.play().catch(() => {
          videoEl.controls = false;
        });
      });
    }

    videoEl.addEventListener("play", () => {
      videoEl.controls = true;
      stage.classList.add("is-playing");
    });
    videoEl.addEventListener("pause", () => {
      if (videoEl.currentTime === 0 || videoEl.ended) {
        videoEl.controls = false;
        stage.classList.remove("is-playing");
      }
    });
    videoEl.addEventListener("ended", () => {
      videoEl.controls = false;
      stage.classList.remove("is-playing");
    });

    pauseShowreel = () => {
      if (!videoEl.paused) videoEl.pause();
    };

    selectFilm(0, false);
  }

  /* ---------- flagship project with interactive plate switcher ---------- */

  function renderFlagship() {
    const host = $("#feature-layout");
    if (!host) return;

    const work = bySlug.get("healing-park") || WORKS.find((item) => item.featured) || WORKS[0];
    if (!work || !work.images.length) return;

    const picks = [
      cardImage(work) || work.images[0],
      ...work.images.filter((image) => image !== (cardImage(work) || work.images[0])).slice(0, 4)
    ];

    host.innerHTML = `
      <div class="feature-media-col">
        <figure class="feature-media">
          <img id="feature-main-img" src="${esc(picks[0].src)}" alt="${esc(work.title)}：${esc(picks[0].caption)}" loading="lazy" decoding="async">
          <figcaption class="feature-media-caption">
            <span id="feature-main-caption">${esc(picks[0].caption)}</span>
            <span id="feature-main-idx">01 / ${pad2(picks.length)}</span>
          </figcaption>
        </figure>
        <div class="feature-thumbs" id="feature-thumbs" role="group" aria-label="切换代表项目预览图">
          ${picks
            .map(
              (image, idx) => `
            <button class="feature-thumb" type="button" data-idx="${idx}" aria-pressed="${idx === 0 ? "true" : "false"}" aria-label="预览：${esc(image.caption)}">
              <img src="${esc(image.thumb)}" alt="" loading="lazy" decoding="async">
            </button>`
            )
            .join("")}
        </div>
      </div>
      <div class="feature-body">
        <h3 class="feature-title">${esc(work.title)}</h3>
        <p class="feature-desc">${esc(work.summary)}</p>
        <p class="feature-note">${esc(work.description)}</p>
        <dl class="feature-facts">
          <div><dt>年份</dt><dd>${esc(work.year)}</dd></div>
          <div><dt>角色</dt><dd>${esc(work.role)}</dd></div>
          <div><dt>工具</dt><dd>${esc(work.tools)}</dd></div>
          <div><dt>图版</dt><dd>${work.images.length} 张完整分析与效果表达</dd></div>
        </dl>
        <a class="feature-link magnetic" href="#/work/${esc(work.slug)}" data-cursor="查看">进入完整案例 <span aria-hidden="true">→</span></a>
      </div>`;

    const mainImg = $("#feature-main-img", host);
    const mainCap = $("#feature-main-caption", host);
    const mainIdx = $("#feature-main-idx", host);
    const thumbsHost = $("#feature-thumbs", host);

    if (thumbsHost && mainImg) {
      thumbsHost.addEventListener("click", (event) => {
        const btn = event.target.closest(".feature-thumb");
        if (!btn) return;
        const idx = Number(btn.dataset.idx);
        const target = picks[idx];
        if (!target) return;
        mainImg.src = target.src;
        mainImg.alt = `${work.title}：${target.caption}`;
        if (mainCap) mainCap.textContent = target.caption;
        if (mainIdx) mainIdx.textContent = `${pad2(idx + 1)} / ${pad2(picks.length)}`;
        $$(".feature-thumb", thumbsHost).forEach((el, i) => {
          el.setAttribute("aria-pressed", String(i === idx));
        });
      });
    }
  }

  /* ---------- all works index: category + film filter + search + dual view ---------- */

  let activeCategory = "全部";
  let searchQuery = "";
  let activeView = "grid";

  function renderFilters() {
    const host = $("#filters");
    if (!host) return;

    const filmCount = WORKS.filter((work) => Boolean(videoFor(work))).length;
    const options = ["全部", ...CATEGORIES];

    host.innerHTML =
      options
        .map((category) => {
          const count =
            category === "全部"
              ? WORKS.length
              : WORKS.filter((work) => work.category === category).length;
          const pressed = category === activeCategory ? "true" : "false";
          return `<button class="filter" type="button" data-cat="${esc(category)}" aria-pressed="${pressed}">${esc(
            category
          )}<span class="count">${count}</span></button>`;
        })
        .join("") +
      (filmCount
        ? `<button class="filter is-film-filter" type="button" data-cat="__VIDEO__" aria-pressed="false">▶ 影像<span class="count">${filmCount}</span></button>`
        : "");

    host.addEventListener("click", (event) => {
      const button = event.target.closest(".filter");
      if (!button) return;
      setFilter(button.dataset.cat || "全部", { animate: true });
    });
  }

  function renderWorks() {
    const host = $("#works-grid");
    if (!host) return;

    host.innerHTML = WORKS.map((work, idx) => {
      const image = cardImage(work);
      if (!image) return "";
      const film = videoFor(work);
      const searchBlob = `${work.title} ${work.en || ""} ${work.category} ${work.tools || ""} ${work.summary || ""} ${work.year || ""}`.toLowerCase();
      const badge = film
        ? `<span class="tile-badge is-video">▶ ${esc(film.duration || "影像")}</span>`
        : work.images.length > 1
        ? `<span class="tile-badge">${work.images.length}P</span>`
        : "";

      return `
        <a class="work-tile" href="#/work/${esc(work.slug)}"
           data-category="${esc(work.category)}"
           data-has-video="${film ? "1" : "0"}"
           data-search="${esc(searchBlob)}"
           data-preview="${esc(image.thumb)}"
           data-cursor="${film ? "播放" : "查看"}">
          <div class="tile-media">
            ${badge}
            <img src="${esc(image.thumb)}" alt="${esc(work.title)}" loading="lazy" decoding="async">
          </div>
          <span class="tile-num tile-list-extra">${pad2(idx + 1)}</span>
          <div class="tile-cap">
            <h3 class="tile-title">${esc(work.title)}</h3>
            <span class="tile-tools tile-list-extra">${esc(work.tools || work.en || "")}</span>
            <span class="tile-meta">${esc(work.category)}</span>
            <span class="tile-year tile-list-extra">${esc(work.year)}</span>
          </div>
        </a>`;
    }).join("");

    const count = $("#index-count");
    if (count) count.textContent = `${WORKS.length} 个项目`;
  }

  function initIndexControls() {
    const searchInput = $("#work-search");
    const resetBtn = $("#works-reset");
    const grid = $("#works-grid");
    const viewBtns = $$(".view-btn");

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        setFilter(activeCategory, { animate: false });
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        searchQuery = "";
        if (searchInput) searchInput.value = "";
        setFilter("全部", { animate: true });
      });
    }

    viewBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextView = btn.dataset.view || "grid";
        if (nextView === activeView) return;
        activeView = nextView;
        if (grid) grid.dataset.view = activeView;
        viewBtns.forEach((el) => el.setAttribute("aria-pressed", String(el.dataset.view === activeView)));
        const preview = $("#list-preview");
        if (preview) preview.classList.remove("is-visible");
      });
    });

    // Floating cursor preview card for editorial list view
    if (finePointer && grid) {
      const preview = $("#list-preview");
      const previewImg = $("#list-preview-img");
      if (preview && previewImg) {
        let activeTile = null;
        grid.addEventListener("pointermove", (event) => {
          if (activeView !== "list") {
            preview.classList.remove("is-visible");
            return;
          }
          const tile = event.target.closest(".work-tile");
          if (!tile) {
            preview.classList.remove("is-visible");
            activeTile = null;
            return;
          }
          if (tile !== activeTile) {
            activeTile = tile;
            const src = tile.dataset.preview;
            if (src) previewImg.src = src;
          }
          const x = Math.min(window.innerWidth - 300, event.clientX + 26);
          const y = Math.min(window.innerHeight - 230, Math.max(80, event.clientY - 105));
          preview.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1)`;
          preview.classList.add("is-visible");
        }, { passive: true });

        grid.addEventListener("pointerleave", () => {
          preview.classList.remove("is-visible");
          activeTile = null;
        }, { passive: true });
      }
    }
  }

  function initFields() {
    const host = $("#fields-grid");
    if (!host) return;

    host.addEventListener("click", (event) => {
      const field = event.target.closest(".field");
      if (!field) return;
      const category = field.dataset.cat || "全部";
      setFilter(activeCategory === category ? "全部" : category, { scroll: true, animate: true });
    });
  }

  function setFilter(category, { scroll = false, animate = false } = {}) {
    activeCategory = category;

    $$(".filter").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.cat === category));
    });

    $$(".field").forEach((field) => {
      field.setAttribute("aria-pressed", String(field.dataset.cat === category));
    });

    const tiles = $$(".work-tile");
    const firstRects = new Map();
    const canFlip = animate && activeView === "grid" && window.gsap && !reduceMotion;

    if (canFlip) {
      tiles.forEach((tile) => {
        if (tile.hidden) return;
        firstRects.set(tile, tile.getBoundingClientRect());
        window.gsap.killTweensOf(tile);
      });
    }

    let matchCount = 0;
    tiles.forEach((tile) => {
      const matchCat =
        category === "全部"
          ? true
          : category === "__VIDEO__"
          ? tile.dataset.hasVideo === "1"
          : tile.dataset.category === category;
      const matchSearch = !searchQuery || (tile.dataset.search || "").includes(searchQuery);
      const match = matchCat && matchSearch;
      tile.hidden = !match;
      if (match) matchCount += 1;
    });

    const empty = $("#works-empty");
    if (empty) empty.hidden = matchCount > 0;

    const label = category === "__VIDEO__" ? "影像短片" : category;
    const count = $("#index-count");
    if (count) {
      count.textContent =
        category === "全部" && !searchQuery
          ? `${WORKS.length} 个项目`
          : `${label}${searchQuery ? ` · “${searchQuery}”` : ""} · ${matchCount} 个项目`;
    }

    const status = $("#filter-status");
    if (status) {
      status.textContent = `当前共显示 ${matchCount} 个项目。`;
    }

    if (canFlip) animateWorksFilter(firstRects);

    if (scroll) {
      const target = $("#index");
      if (target) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  }

  function animateWorksFilter(firstRects = new Map()) {
    if (!window.gsap || reduceMotion) return;

    const entering = [];
    $$(".work-tile").forEach((tile) => {
      if (tile.hidden) return;
      const first = firstRects.get(tile);
      if (!first) {
        entering.push(tile);
        return;
      }
      const last = tile.getBoundingClientRect();
      const x = first.left - last.left;
      const y = first.top - last.top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) {
        window.gsap.set(tile, { clearProps: "transform" });
        return;
      }
      window.gsap.fromTo(
        tile,
        { x, y },
        { x: 0, y: 0, duration: 0.52, ease: "power3.out", clearProps: "transform" }
      );
    });

    if (entering.length) {
      window.gsap.fromTo(
        entering,
        { y: 18, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.45,
          stagger: 0.025,
          ease: "power3.out",
          clearProps: "transform,opacity"
        }
      );
    }
  }

  /* ---------- process & craft horizontal gallery ---------- */

  function renderCraft() {
    const strip = $("#craft-strip");
    if (!strip || !GALLERY_PICKS.length) return;

    strip.innerHTML = GALLERY_PICKS.map((pick) => {
      const work = bySlug.get(pick.slug);
      const image = imageFor(work, pick.n);
      if (!work || !image) return "";
      return `
        <a class="craft-item" href="#/work/${esc(work.slug)}" data-cursor="查看">
          <div class="craft-frame">
            <img src="${esc(image.thumb)}" alt="${esc(image.alt || work.title)}" loading="lazy" decoding="async">
          </div>
          <div class="craft-cap">
            <strong>${esc(work.title)}</strong>
            <span>${esc(work.category)}</span>
          </div>
        </a>`;
    }).join("");

    const prevBtn = $("#craft-prev");
    const nextBtn = $("#craft-next");
    const step = () => Math.max(300, strip.clientWidth * 0.65);

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        strip.scrollBy({ left: -step(), behavior: reduceMotion ? "auto" : "smooth" });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        strip.scrollBy({ left: step(), behavior: reduceMotion ? "auto" : "smooth" });
      });
    }

    // Mouse drag scrolling on desktop
    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let dragged = false;

    strip.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse") return;
      isDown = true;
      dragged = false;
      startX = event.clientX;
      startScroll = strip.scrollLeft;
    });

    window.addEventListener("pointermove", (event) => {
      if (!isDown) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 6) dragged = true;
      strip.scrollLeft = startScroll - dx;
    }, { passive: true });

    window.addEventListener("pointerup", () => {
      isDown = false;
    });

    strip.addEventListener("click", (event) => {
      if (dragged) {
        event.preventDefault();
        dragged = false;
      }
    });
  }

  /* ---------- accessible marquee toggle ---------- */

  function initMarquee() {
    const band = $(".marquee-band");
    const toggle = $("#marquee-toggle");
    if (!band || !toggle) return;

    if (reduceMotion) {
      band.classList.add("is-paused");
      toggle.textContent = "已暂停";
      toggle.disabled = true;
      return;
    }

    toggle.addEventListener("click", () => {
      const paused = band.classList.toggle("is-paused");
      toggle.textContent = paused ? "继续滚动" : "暂停滚动";
    });
  }

  /* ---------- copy email helper ---------- */

  function initCopyEmail() {
    const btn = $("#copy-email");
    if (!btn) return;
    let timer = 0;

    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(PROFILE.email);
        btn.textContent = "已复制邮箱 ✓";
        btn.classList.add("is-copied");
      } catch (error) {
        btn.textContent = PROFILE.email;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        btn.textContent = "复制邮箱";
        btn.classList.remove("is-copied");
      }, 2200);
    });
  }

  /* ---------- native <dialog> project view & lightbox ---------- */

  let currentWork = null;
  let lightboxIndex = 0;

  function renderProject(work) {
    const article = $("#pv-article");
    const label = $("#pv-label");
    if (!article || !work) return;

    const index = WORKS.indexOf(work);
    const nextWork = WORKS[(index + 1) % WORKS.length];
    const nextImg = cardImage(nextWork);

    if (label) {
      label.textContent = `${work.category} · ${pad2(index + 1)} / ${pad2(WORKS.length)}`;
    }

    const mediaMarkup = work.images
      .map((item, idx) => {
        if (item.video) {
          return `
            <figure class="pv-figure pv-video">
              <video controls playsinline preload="metadata" poster="${esc(item.src)}" src="${esc(item.video)}"></video>
              <figcaption>${esc(item.caption || item.alt)}</figcaption>
            </figure>`;
        }
        return `
          <figure class="pv-figure" data-kind="${esc(item.kind || "render")}">
            <button class="pv-zoom" type="button" data-index="${idx}" aria-label="放大查看：${esc(item.alt || work.title)}">
              <img src="${esc(item.src)}" alt="${esc(item.alt || work.title)}" loading="${idx === 0 ? "eager" : "lazy"}" decoding="async">
            </button>
            <figcaption>${esc(item.caption || "")}</figcaption>
          </figure>`;
      })
      .join("");

    article.innerHTML = `
      <header class="pv-head">
        <h1 class="pv-title" id="pv-title">${esc(work.title)}</h1>
        <p class="pv-meta">${esc(work.category)} · ${esc(work.en || "")} · ${esc(work.year)}</p>
        <p class="pv-summary">${esc(work.summary)}</p>
        <p class="pv-desc">${esc(work.description)}</p>
        <dl class="pv-facts">
          <div><dt>年份</dt><dd>${esc(work.year)}</dd></div>
          <div><dt>参与角色</dt><dd>${esc(work.role)}</dd></div>
          <div><dt>使用工具</dt><dd>${esc(work.tools)}</dd></div>
        </dl>
      </header>
      <div class="pv-gallery">${mediaMarkup}</div>
      ${
        nextWork
          ? `<a class="pv-next" href="#/work/${esc(nextWork.slug)}">
              <div>
                <small>下一个项目 · ${esc(nextWork.category)}</small>
                <strong>${esc(nextWork.title)} →</strong>
              </div>
              ${
                nextImg
                  ? `<div class="pv-next-thumb"><img src="${esc(nextImg.thumb)}" alt="" loading="lazy" decoding="async"></div>`
                  : ""
              }
            </a>`
          : ""
      }`;

    const prevBtn = $("#pv-prev");
    const nextBtn = $("#pv-next");
    if (prevBtn) prevBtn.disabled = WORKS.length < 2;
    if (nextBtn) nextBtn.disabled = WORKS.length < 2;
  }

  function openProject(work) {
    const dialog = $("#project-view");
    if (!dialog || !work) return;

    pauseShowreel();
    currentWork = work;
    renderProject(work);

    if (!dialog.open) {
      dialog.removeAttribute("data-closing");
      dialog.showModal();
    }
    dialog.scrollTop = 0;
    const progress = $("#pv-progress");
    if (progress) progress.style.transform = "scaleX(0)";

    const article = $("#pv-article");
    if (article) article.focus({ preventScroll: true });
    document.title = `${work.title} · ${PROFILE.name}`;
  }

  async function closeProject({ clearHash = true } = {}) {
    const dialog = $("#project-view");
    const lightbox = $("#lightbox");
    if (lightbox && lightbox.open) await closeTopLayer(lightbox);

    if (dialog) {
      $$("video", dialog).forEach((v) => v.pause());
      if (dialog.open) await closeTopLayer(dialog);
    }

    currentWork = null;
    document.title = `${PROFILE.name} · 设计作品集 2026`;

    if (clearHash && location.hash.startsWith("#/work/")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  function stepProject(delta) {
    if (!currentWork || WORKS.length < 2) return;
    const index = WORKS.indexOf(currentWork);
    const next = WORKS[(index + delta + WORKS.length) % WORKS.length];
    if (next) location.hash = `#/work/${next.slug}`;
  }

  function openLightbox(index) {
    const lightbox = $("#lightbox");
    if (!lightbox || !currentWork) return;
    const images = currentWork.images.filter((item) => !item.video);
    if (!images.length) return;

    const clickedItem = currentWork.images[index];
    const filteredIdx = images.indexOf(clickedItem);
    lightboxIndex = filteredIdx >= 0 ? filteredIdx : 0;

    renderLightbox(images);
    if (!lightbox.open) {
      lightbox.removeAttribute("data-closing");
      lightbox.showModal();
    }
  }

  function renderLightbox(images) {
    const img = $("#lb-img");
    const caption = $("#lb-caption");
    const count = $("#lb-count");
    const prev = $("#lb-prev");
    const next = $("#lb-next");
    const item = images[lightboxIndex];
    if (!item || !img) return;

    img.src = item.src;
    img.alt = item.alt || "";
    if (caption) caption.textContent = item.caption || item.alt || "";
    if (count) count.textContent = `${pad2(lightboxIndex + 1)} / ${pad2(images.length)}`;
    if (prev) prev.disabled = images.length < 2;
    if (next) next.disabled = images.length < 2;
  }

  function stepLightbox(delta) {
    if (!currentWork) return;
    const images = currentWork.images.filter((item) => !item.video);
    if (images.length < 2) return;
    lightboxIndex = (lightboxIndex + delta + images.length) % images.length;
    renderLightbox(images);
  }

  function route() {
    const match = location.hash.match(/^#\/work\/([a-z0-9-]+)$/i);
    if (match) {
      const work = bySlug.get(match[1]);
      if (work) {
        openProject(work);
        return;
      }
    }
    const dialog = $("#project-view");
    if (dialog && dialog.open) {
      closeProject({ clearHash: false });
    }
  }

  function initProjectView() {
    const dialog = $("#project-view");
    const lightbox = $("#lightbox");
    const article = $("#pv-article");
    const progress = $("#pv-progress");
    if (!dialog) return;

    $("#pv-close")?.addEventListener("click", () => closeProject());
    $("#pv-prev")?.addEventListener("click", () => stepProject(-1));
    $("#pv-next")?.addEventListener("click", () => stepProject(1));

    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeProject();
    });

    dialog.addEventListener("scroll", () => {
      if (!progress) return;
      const max = dialog.scrollHeight - dialog.clientHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, dialog.scrollTop / max)) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    }, { passive: true });

    article?.addEventListener("click", (event) => {
      const trigger = event.target.closest(".pv-zoom");
      if (!trigger || !currentWork) return;
      const idx = Number(trigger.dataset.index);
      if (Number.isInteger(idx)) openLightbox(idx);
    });

    dialog.addEventListener("keydown", (event) => {
      if (lightbox && lightbox.open) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        stepProject(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepProject(-1);
      }
    });

    if (lightbox) {
      $("#lb-close")?.addEventListener("click", () => closeTopLayer(lightbox));
      $("#lb-prev")?.addEventListener("click", () => stepLightbox(-1));
      $("#lb-next")?.addEventListener("click", () => stepLightbox(1));
      $("#lb-img")?.addEventListener("click", () => closeTopLayer(lightbox));

      lightbox.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeTopLayer(lightbox);
      });

      lightbox.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          stepLightbox(1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          stepLightbox(-1);
        }
      });
    }

    window.addEventListener("hashchange", route);
  }

  /* ---------- navigation chrome & scroll progress fallback ---------- */

  function initChrome() {
    const bar = $("#scroll-progress");
    const header = $("#topbar");
    const nativeScrollTimeline =
      !reduceMotion && Boolean(window.CSS?.supports?.("animation-timeline", "scroll()"));

    const links = new Map(
      $$(".topbar-nav a")
        .filter((link) => link.hash)
        .map((link) => [link.hash.slice(1), link])
    );
    const sections = ["works", "reel", "fields", "feature", "index", "craft", "about", "contact"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const activeFor = {
      works: "works",
      reel: "reel",
      fields: "fields",
      feature: "works",
      index: "index",
      craft: "index",
      about: "about",
      contact: "contact"
    };
    let active = "";
    let queued = false;

    const update = () => {
      queued = false;
      const scrollY = window.scrollY;

      if (bar && !nativeScrollTimeline) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
        bar.style.transform = `scaleX(${progress})`;
      }

      if (header) header.classList.toggle("is-scrolled", scrollY > 12);

      const line = scrollY + Math.min(window.innerHeight * 0.32, 300);
      let current = "";
      sections.forEach((section) => {
        if (section.offsetTop <= line) current = section.id;
      });
      if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
        current = "contact";
      }

      const next = activeFor[current] || "";
      if (next === active) return;
      active = next;
      links.forEach((link, id) => {
        if (id === active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    };

    const request = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request, { passive: true });
  }

  /* ---------- custom editorial cursor & magnetic controls ---------- */

  function initCursorAndMagnetics() {
    if (reduceMotion || !finePointer) return;

    const ring = $("#cursor-ring");
    const dot = $("#cursor-dot");
    const label = $("#cursor-label");
    if (!ring || !dot) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let raf = 0;

    const tick = () => {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      if (Math.hypot(mouseX - ringX, mouseY - ringY) > 0.25) {
        raf = window.requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    document.addEventListener("pointermove", (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      document.body.classList.add("has-cursor");
      if (!raf) raf = window.requestAnimationFrame(tick);

      const target = event.target.closest("[data-cursor]");
      if (target && label) {
        label.textContent = target.dataset.cursor || "";
        ring.classList.add("is-labeled");
      } else {
        ring.classList.remove("is-labeled");
      }
    }, { passive: true });

    document.addEventListener("pointerleave", () => {
      document.body.classList.remove("has-cursor");
    });

    // Subtle magnetic attraction on primary CTA pills
    $$(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (event) => {
        const rect = el.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.16;
        const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.2;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }, { passive: true });

      el.addEventListener("pointerleave", () => {
        el.style.transform = "";
      }, { passive: true });
    });
  }

  /* ---------- hero parallax & David statue Voronoi shatter ---------- */

  function initHeroMotion() {
    if (!window.gsap || reduceMotion || !finePointer) return;
    const opening = $(".opening");
    if (!opening) return;

    const art = $(".opening-art", opening);
    const orbit = $(".opening-orbit", opening);
    const stars = $$(".opening-star", opening);
    if (!art) return;

    const artX = window.gsap.quickTo(art, "x", { duration: 0.9, ease: "power3" });
    const artY = window.gsap.quickTo(art, "y", { duration: 0.9, ease: "power3" });
    const orbitX = orbit ? window.gsap.quickTo(orbit, "x", { duration: 1.1, ease: "power3" }) : null;
    const orbitY = orbit ? window.gsap.quickTo(orbit, "y", { duration: 1.1, ease: "power3" }) : null;
    const starTos = stars.map((star) => ({
      x: window.gsap.quickTo(star, "x", { duration: 1.2, ease: "power3" }),
      y: window.gsap.quickTo(star, "y", { duration: 1.2, ease: "power3" })
    }));

    opening.addEventListener("pointermove", (event) => {
      const rect = opening.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      artX(x * 18);
      artY(y * 14);
      if (orbitX) orbitX(x * -10);
      if (orbitY) orbitY(y * -8);
      starTos.forEach((star, index) => {
        const factor = 8 + index * 3;
        star.x(x * factor);
        star.y(y * factor);
      });
    }, { passive: true });

    opening.addEventListener("pointerleave", () => {
      artX(0);
      artY(0);
      if (orbitX) orbitX(0);
      if (orbitY) orbitY(0);
      starTos.forEach((star) => {
        star.x(0);
        star.y(0);
      });
    }, { passive: true });
  }

  function initDavidShatter() {
    const opening = $(".opening");
    const statue = $(".opening-statue", opening || document);
    const image = statue ? $("img", statue) : null;
    const canvas = statue ? $(".opening-shards", statue) : null;
    const hint = $("#statue-hint");
    if (!opening || !statue || !image || !canvas || reduceMotion) return;

    const context = canvas.getContext("2d");
    const source = document.createElement("canvas");
    const sourceContext = source.getContext("2d");
    if (!context || !sourceContext) return;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    sourceContext.imageSmoothingEnabled = true;
    sourceContext.imageSmoothingQuality = "high";

    const TWO_PI = Math.PI * 2;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const pointer = { inside: false, nudge: 0 };
    let width = 0;
    let height = 0;
    let ratio = 1;
    let pieces = [];
    let cracks = [];
    let chips = [];
    let dust = [];
    let impact = { x: 0, y: 0 };
    let impactRatio = { x: 0.63, y: 0.34 };
    let crackAlpha = 0;
    let crackTarget = 0;
    let travelLimit = 9;
    let rotationLimit = 0.022;
    let frame = 0;
    let lastTime = 0;
    let holdUntil = 0;
    let resizeTimer = 0;
    let started = false;

    const localPoint = (event) => {
      const rect = statue.getBoundingClientRect();
      return {
        inside:
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom,
        x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * width,
        y: ((event.clientY - rect.top) / Math.max(1, rect.height)) * height
      };
    };

    const safeImpact = (point) => ({
      x: clamp(point.x, width * 0.26, width * 0.86),
      y: clamp(point.y, height * 0.12, height * 0.72)
    });

    const polygonArea = (points) => {
      let area = 0;
      for (let i = 0; i < points.length; i += 1) {
        const cur = points[i];
        const next = points[(i + 1) % points.length];
        area += cur[0] * next[1] - next[0] * cur[1];
      }
      return area * 0.5;
    };

    const polygonCentroid = (points) => {
      let area = 0;
      let x = 0;
      let y = 0;
      for (let i = 0; i < points.length; i += 1) {
        const cur = points[i];
        const next = points[(i + 1) % points.length];
        const cross = cur[0] * next[1] - next[0] * cur[1];
        area += cross;
        x += (cur[0] + next[0]) * cross;
        y += (cur[1] + next[1]) * cross;
      }
      if (Math.abs(area) < 0.0001) {
        return [
          points.reduce((s, p) => s + p[0], 0) / points.length,
          points.reduce((s, p) => s + p[1], 0) / points.length
        ];
      }
      return [x / (3 * area), y / (3 * area)];
    };

    const clipCell = (points, normalX, normalY, limit) => {
      if (!points.length) return points;
      const clipped = [];
      for (let i = 0; i < points.length; i += 1) {
        const cur = points[i];
        const prev = points[(i + points.length - 1) % points.length];
        const curD = normalX * cur[0] + normalY * cur[1] - limit;
        const prevD = normalX * prev[0] + normalY * prev[1] - limit;
        if ((curD <= 0) !== (prevD <= 0)) {
          const t = prevD / (prevD - curD);
          clipped.push([prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t]);
        }
        if (curD <= 0) clipped.push(cur);
      }
      return clipped;
    };

    const addSeed = (seeds, x, y, spacing) => {
      if (x < -48 || x > width + 48 || y < -48 || y > height + 48) return;
      const minSq = spacing * spacing;
      if (seeds.some((s) => (s.x - x) ** 2 + (s.y - y) ** 2 < minSq)) return;
      seeds.push({ x, y });
    };

    const hashText = (value) => {
      let hash = 2166136261;
      for (let i = 0; i < value.length; i += 1) {
        hash ^= value.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      return (hash >>> 0) / 4294967295;
    };

    const makeSeeds = (center) => {
      const seeds = [];
      const density = clamp(Math.sqrt((width * height) / 300000), 0.62, 1.08);
      const rings = [
        [10, 40, 6],
        [34, 78, 7],
        [70, 135, 8],
        [120, 220, 9],
        [200, 340, 8]
      ];
      addSeed(seeds, center.x + (Math.random() - 0.5) * 8, center.y + (Math.random() - 0.5) * 8, 9);
      rings.forEach(([inner, outer, baseCount], ringIndex) => {
        const count = Math.round(baseCount * density);
        for (let i = 0; i < count; i += 1) {
          const angle = Math.random() * TWO_PI + ringIndex * 0.37;
          const radius = inner + Math.random() * (outer - inner);
          addSeed(seeds, center.x + Math.cos(angle) * radius, center.y + Math.sin(angle) * radius, 9);
        }
      });
      for (let i = 0; i < Math.round(22 * density); i += 1) {
        addSeed(seeds, Math.random() * width, Math.random() * height, 14);
      }
      const borderStep = Math.max(100, Math.min(width, height) * 0.2);
      for (let x = borderStep * 0.5; x < width; x += borderStep) {
        addSeed(seeds, x, -2, 13);
        addSeed(seeds, x, height + 2, 13);
      }
      for (let y = borderStep * 0.5; y < height; y += borderStep) {
        addSeed(seeds, -2, y, 13);
        addSeed(seeds, width + 2, y, 13);
      }
      return seeds;
    };

    const buildFracture = (center) => {
      if (width < 20 || height < 20) return;
      const point = safeImpact(center);
      const seeds = makeSeeds(point);
      const bounds = [[-4, -4], [width + 4, -4], [width + 4, height + 4], [-4, height + 4]];
      const next = [];

      seeds.forEach((seed, seedIndex) => {
        let polygon = bounds;
        for (let otherIndex = 0; otherIndex < seeds.length; otherIndex += 1) {
          if (otherIndex === seedIndex) continue;
          const other = seeds[otherIndex];
          const nx = other.x - seed.x;
          const ny = other.y - seed.y;
          const limit = (other.x * other.x + other.y * other.y - seed.x * seed.x - seed.y * seed.y) * 0.5;
          polygon = clipCell(polygon, nx, ny, limit);
          if (polygon.length < 3) break;
        }
        if (polygon.length < 3) return;
        const area = Math.abs(polygonArea(polygon));
        if (area < 20) return;

        const [cx, cy] = polygonCentroid(polygon);
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        polygon.forEach(([x, y]) => {
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        });
        const sx = Math.max(0, Math.floor(minX - 6));
        const sy = Math.max(0, Math.floor(minY - 6));
        const ex = Math.min(width, Math.ceil(maxX + 6));
        const ey = Math.min(height, Math.ceil(maxY + 6));
        if (ex - sx < 2 || ey - sy < 2) return;

        next.push({
          cx, cy, polygon, sx, sy, sw: ex - sx, sh: ey - sy, area,
          mass: clamp(area / 3900, 0.38, 2.7),
          x: 0, y: 0, rotation: 0, vx: 0, vy: 0, vr: 0
        });
      });

      pieces = next.sort((a, b) => b.area - a.area);
      const edgeMap = new Map();
      pieces.forEach((piece) => {
        piece.polygon.forEach((start, i) => {
          const end = piece.polygon[(i + 1) % piece.polygon.length];
          const [first, second] = [start, end].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
          const key = `${first[0].toFixed(1)},${first[1].toFixed(1)}|${second[0].toFixed(1)},${second[1].toFixed(1)}`;
          if (edgeMap.has(key)) return;
          const midX = (first[0] + second[0]) * 0.5;
          const midY = (first[1] + second[1]) * 0.5;
          const dist = Math.hypot(midX - point.x, midY - point.y);
          const maxD = Math.max(120, Math.min(width, height) * 0.44);
          if (dist > maxD) return;
          const weight = clamp(1 - dist / maxD, 0, 1);
          const jitter = (hashText(key) - 0.5) * 6;
          const dx = second[0] - first[0];
          const dy = second[1] - first[1];
          const len = Math.max(1, Math.hypot(dx, dy));
          edgeMap.set(key, {
            ax: first[0], ay: first[1],
            mx: midX - (dy / len) * jitter, my: midY + (dx / len) * jitter,
            bx: second[0], by: second[1],
            weight
          });
        });
      });
      cracks = Array.from(edgeMap.values());
      impact = point;
    };

    const spawnDust = (origin, count, strength) => {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * TWO_PI;
        const speed = (0.4 + Math.random() * 2.2) * strength;
        dust.push({
          x: origin.x + (Math.random() - 0.5) * 18,
          y: origin.y + (Math.random() - 0.5) * 18,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          size: 0.9 + Math.random() * 1.9,
          life: 0.7 + Math.random() * 0.4,
          decay: 0.015 + Math.random() * 0.016,
          light: Math.random() > 0.38
        });
      }
    };

    const spawnChips = (origin, count, strength) => {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * TWO_PI;
        const speed = (1.1 + Math.random() * 3.4) * strength;
        chips.push({
          x: origin.x + (Math.random() - 0.5) * 24,
          y: origin.y + (Math.random() - 0.5) * 24,
          sx: clamp(origin.x + (Math.random() - 0.5) * 60, 8, Math.max(12, width - 16)),
          sy: clamp(origin.y + (Math.random() - 0.5) * 60, 8, Math.max(12, height - 16)),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.7,
          size: 4 + Math.random() * 7,
          rotation: Math.random() * TWO_PI,
          spin: (Math.random() - 0.5) * 0.2,
          life: 0.8 + Math.random() * 0.35,
          decay: 0.016 + Math.random() * 0.014
        });
      }
    };

    const paintStill = () => {
      context.save();
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.drawImage(source, 0, 0, source.width, source.height, 0, 0, width, height);
      context.restore();
    };

    const paintBacking = () => {
      context.save();
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.globalAlpha = 0.24;
      context.drawImage(source, 0, 0, source.width, source.height, 0, 0, width, height);
      context.restore();
    };

    const paintPiece = (piece) => {
      context.save();
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.translate(piece.cx + piece.x, piece.cy + piece.y);
      context.rotate(piece.rotation);
      context.beginPath();
      piece.polygon.forEach(([x, y], i) => {
        if (i === 0) context.moveTo(x - piece.cx, y - piece.cy);
        else context.lineTo(x - piece.cx, y - piece.cy);
      });
      context.closePath();
      context.clip();
      context.drawImage(
        source,
        piece.sx * ratio, piece.sy * ratio, piece.sw * ratio, piece.sh * ratio,
        piece.sx - piece.cx, piece.sy - piece.cy, piece.sw, piece.sh
      );
      context.restore();
    };

    const paintCracks = (alpha) => {
      if (alpha <= 0.01 || !cracks.length) return;
      context.save();
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.lineCap = "round";
      cracks.forEach((edge) => {
        context.strokeStyle = `rgba(22, 18, 15, ${(0.55 * edge.weight * alpha).toFixed(3)})`;
        context.lineWidth = 0.6 + edge.weight * 1.1;
        context.beginPath();
        context.moveTo(edge.ax, edge.ay);
        context.lineTo(edge.mx, edge.my);
        context.lineTo(edge.bx, edge.by);
        context.stroke();
      });
      context.restore();
    };

    const paintChips = () => {
      if (!chips.length) return;
      context.save();
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      chips.forEach((chip) => {
        context.save();
        context.globalAlpha = clamp(chip.life, 0, 1);
        context.translate(chip.x, chip.y);
        context.rotate(chip.rotation);
        context.drawImage(
          source,
          chip.sx * ratio, chip.sy * ratio, chip.size * ratio, chip.size * ratio,
          -chip.size * 0.5, -chip.size * 0.5, chip.size, chip.size
        );
        context.restore();
      });
      context.restore();
    };

    const paintDust = () => {
      if (!dust.length) return;
      context.save();
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      dust.forEach((p) => {
        context.globalAlpha = clamp(p.life, 0, 1) * (p.light ? 0.62 : 0.34);
        context.fillStyle = p.light ? "#e7e3da" : "#3a332d";
        context.beginPath();
        context.arc(p.x, p.y, p.size, 0, TWO_PI);
        context.fill();
      });
      context.restore();
    };

    const render = (time) => {
      frame = 0;
      const delta = lastTime ? Math.min(2, Math.max(0.5, (time - lastTime) / 16.667)) : 1;
      lastTime = time;
      const holding = time < holdUntil;
      let energy = 0;

      pieces.forEach((piece) => {
        const spring = holding ? 0.005 : pointer.inside ? 0.021 : 0.06;
        const rotSpring = holding ? 0.007 : pointer.inside ? 0.036 : 0.055;
        piece.vx += -piece.x * spring * delta;
        piece.vy += -piece.y * spring * delta;
        piece.vr += -piece.rotation * rotSpring * delta;
        const damping = Math.pow(holding ? 0.985 : pointer.inside ? 0.93 : 0.9, delta);
        piece.vx *= damping;
        piece.vy *= damping;
        piece.vr *= Math.pow(holding ? 0.985 : 0.905, delta);
        piece.x = clamp(piece.x + piece.vx * delta, -travelLimit, travelLimit);
        piece.y = clamp(piece.y + piece.vy * delta, -travelLimit, travelLimit);
        piece.rotation = clamp(piece.rotation + piece.vr * delta, -rotationLimit, rotationLimit);
        if (!holding && Math.abs(piece.x) < 0.025 && Math.abs(piece.vx) < 0.025) piece.x = 0;
        if (!holding && Math.abs(piece.y) < 0.025 && Math.abs(piece.vy) < 0.025) piece.y = 0;
        if (!holding && Math.abs(piece.rotation) < 0.0004 && Math.abs(piece.vr) < 0.0004) piece.rotation = 0;
        energy = Math.max(energy, Math.abs(piece.x), Math.abs(piece.y), Math.abs(piece.vx), Math.abs(piece.vy));
      });

      const crackStep = 0.12 * delta;
      if (crackAlpha < crackTarget) crackAlpha = Math.min(crackTarget, crackAlpha + crackStep);
      else if (crackAlpha > crackTarget) crackAlpha = Math.max(crackTarget, crackAlpha - crackStep);

      dust = dust.filter((p) => p.life > 0);
      dust.forEach((p) => {
        p.x += p.vx * delta;
        p.y += p.vy * delta;
        p.vx *= Math.pow(0.94, delta);
        p.vy = p.vy * Math.pow(0.94, delta) + 0.025 * delta;
        p.life -= p.decay * delta;
      });
      chips = chips.filter((c) => c.life > 0);
      chips.forEach((c) => {
        c.x += c.vx * delta;
        c.y += c.vy * delta;
        c.vx *= Math.pow(0.985, delta);
        c.vy = c.vy * Math.pow(0.985, delta) + 0.09 * delta;
        c.rotation += c.spin * delta;
        c.life -= c.decay * delta;
      });

      const broken = pieces.some((p) => Math.abs(p.x) > 0.08 || Math.abs(p.y) > 0.08 || Math.abs(p.rotation) > 0.0007);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      if (broken || energy > 0.08) {
        paintBacking();
        pieces.forEach(paintPiece);
      } else {
        paintStill();
        paintCracks(crackAlpha);
      }
      paintChips();
      paintDust();

      if (energy < 0.03 && Math.abs(crackTarget - crackAlpha) < 0.002 && !chips.length && !dust.length) {
        pieces.forEach((p) => { p.x = p.y = p.rotation = p.vx = p.vy = p.vr = 0; });
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);
        paintStill();
        paintCracks(crackAlpha);
        return;
      }
      frame = window.requestAnimationFrame(render);
    };

    const kick = () => {
      lastTime = 0;
      if (!frame) frame = window.requestAnimationFrame(render);
    };

    const burst = (event, strong) => {
      const point = localPoint(event);
      if (!point.inside || !pieces.length) return;
      if (hint) hint.classList.add("is-faded");

      const target = safeImpact(point);
      if (Math.hypot(target.x - impact.x, target.y - impact.y) > Math.min(width, height) * 0.15) {
        buildFracture(target);
      }
      const size = Math.min(width, height);
      const strength = clamp(size / 900, 0.38, 1);
      const reach = Math.max(96, size * (strong ? 0.52 : 0.38));
      travelLimit = strong ? 7.5 : 2.8;
      rotationLimit = strong ? 0.048 : 0.016;
      pieces.forEach((piece) => {
        const dx = piece.cx - impact.x;
        const dy = piece.cy - impact.y;
        const distance = Math.max(1, Math.hypot(dx, dy));
        const near = Math.pow(clamp(1 - distance / reach, 0, 1), 1.8);
        const massFactor = clamp(1.7 / piece.mass, 0.26, 1.45);
        const force = near * (strong ? 5.8 : 2.3) * massFactor * strength;
        piece.vx += (dx / distance) * force + (Math.random() - 0.5) * near * 0.8 * strength;
        piece.vy += (dy / distance) * force * 0.88 + (Math.random() - 0.5) * near * 0.8 * strength;
        piece.vr += (Math.random() - 0.5) * near * 0.08 * massFactor;
      });
      crackTarget = 1;
      holdUntil = performance.now() + (strong ? 360 : 200);
      spawnDust(impact, strong ? 24 : 12, strength);
      spawnChips(impact, strong ? 18 : 9, strength);
      kick();
    };

    const nudge = (event) => {
      const now = performance.now();
      if (now - pointer.nudge < 55) return;
      pointer.nudge = now;
      const point = localPoint(event);
      if (!point.inside) return;
      const size = Math.min(width, height);
      const strength = clamp(size / 900, 0.38, 1);
      const reach = size * 0.12;
      pieces.forEach((piece) => {
        const dx = piece.cx + piece.x - point.x;
        const dy = piece.cy + piece.y - point.y;
        const distance = Math.hypot(dx, dy);
        if (distance > reach) return;
        const massFactor = clamp(1.4 / piece.mass, 0.3, 1.2);
        const force = (1 - distance / reach) * 0.8 * strength * massFactor;
        piece.vx += (dx / (distance || 1)) * force;
        piece.vy += (dy / (distance || 1)) * force;
        piece.vr += (Math.random() - 0.5) * 0.01 * massFactor;
      });
      crackTarget = 1;
      kick();
    };

    const build = () => {
      if (width) impactRatio = { x: impact.x / Math.max(1, width), y: impact.y / Math.max(1, height) };
      width = statue.clientWidth;
      height = statue.clientHeight;
      if (width < 20 || height < 20 || !image.naturalWidth) return;

      ratio = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      source.width = canvas.width;
      source.height = canvas.height;

      const position = (window.getComputedStyle(image).objectPosition || "50% 50%").split(" ");
      const fraction = (v, fb) => (v?.endsWith("%") ? parseFloat(v) / 100 : fb);
      const fx = fraction(position[0], 0.5);
      const fy = fraction(position[1], 0.5);
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const dw = image.naturalWidth * scale;
      const dh = image.naturalHeight * scale;

      sourceContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      sourceContext.clearRect(0, 0, width, height);
      sourceContext.drawImage(image, (width - dw) * fx, (height - dh) * fy, dw, dh);

      buildFracture({ x: clamp(impactRatio.x, 0, 1) * width, y: clamp(impactRatio.y, 0, 1) * height });
      crackAlpha = crackTarget = 0;
      chips = [];
      dust = [];
      holdUntil = 0;
      statue.classList.add("is-live");
      paintStill();
    };

    opening.addEventListener("pointermove", (event) => {
      const point = localPoint(event);
      if (!point.inside) {
        pointer.inside = false;
        if (crackTarget) { crackTarget = 0; kick(); }
        return;
      }
      if (!pointer.inside) {
        pointer.inside = true;
        burst(event, false);
        return;
      }
      nudge(event);
    }, { passive: true });

    opening.addEventListener("pointerdown", (event) => {
      if (!localPoint(event).inside) return;
      pointer.inside = true;
      burst(event, true);
    }, { passive: true });

    opening.addEventListener("pointerleave", () => {
      pointer.inside = false;
      crackTarget = 0;
      kick();
    }, { passive: true });

    const start = () => {
      if (started || !image.naturalWidth) return;
      started = true;
      build();
    };

    if ("ResizeObserver" in window) {
      new ResizeObserver(() => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(build, 120);
      }).observe(statue);
    } else {
      window.addEventListener("resize", build, { passive: true });
    }

    if (image.complete && image.naturalWidth) start();
    else image.addEventListener("load", start, { once: true });
  }

  /* ---------- 3D tilt & Paper Shaders ---------- */

  function initCardTilt() {
    if (reduceMotion || !finePointer) return;
    const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

    $$(".card-media, .tile-media").forEach((media) => {
      let rect = null;
      const reset = () => {
        rect = null;
        media.classList.remove("is-tilting");
        ["--rx", "--ry", "--mx", "--my"].forEach((prop) => media.style.removeProperty(prop));
      };
      media.addEventListener("pointerenter", () => {
        rect = media.getBoundingClientRect();
        media.classList.add("is-tilting");
      });
      media.addEventListener("pointermove", (event) => {
        if (!rect) rect = media.getBoundingClientRect();
        const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
        const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
        media.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        media.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        media.style.setProperty("--ry", `${((x - 0.5) * 6.5).toFixed(2)}deg`);
        media.style.setProperty("--rx", `${((0.5 - y) * 6.5).toFixed(2)}deg`);
      }, { passive: true });
      media.addEventListener("pointerleave", reset, { passive: true });
      media.addEventListener("pointercancel", reset, { passive: true });
    });
  }

  function initHeroShader() {
    const host = $(".opening-shader");
    if (!host || !window.PaperShaders) return;

    const palette = () =>
      document.documentElement.dataset.theme === "dark"
        ? ["#0b0908", "#17120e", "#4e2a17", "#ef4e1f", "#2d2a23", "#1b1611"]
        : ["#f5f3ee", "#ece0d1", "#dbd0c3", "#ef4e1f", "#babbb3", "#f1ece4"];

    try {
      const shader = window.PaperShaders.createMeshGradient(host, {
        colors: palette(),
        speed: 0.16,
        frame: 9200,
        distortion: 0.42,
        swirl: 0.34,
        grainMixer: 0.18,
        grainOverlay: 0.05,
        scale: 1.12,
        reducedMotion: reduceMotion
      });
      window.addEventListener("lgp:theme", () => shader.setColors(palette()));
    } catch (error) {
      host.remove();
    }
  }

  function initMediaDither() {
    if (reduceMotion || location.protocol === "file:" || !window.PaperShaders || !finePointer) return;

    let overlay = null;
    let active = null;
    let disabled = false;
    let clearTimer = 0;

    const deactivate = (media) => {
      media.classList.remove("is-dithering");
      if (active !== media) return;
      window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => {
        if (active === media) active = null;
      }, 380);
    };

    $$(".card-media, .tile-media").forEach((media) => {
      const image = $("img", media);
      if (!image) return;
      media.addEventListener("pointerenter", () => {
        if (disabled) return;
        try {
          if (!overlay) {
            overlay = window.PaperShaders.createImageDither({
              pxSize: 3.2,
              colorSteps: 4,
              type: 3,
              colorFront: "#14120f",
              colorBack: "#f5f3ee",
              colorHighlight: "#ef4e1f"
            });
          }
          window.clearTimeout(clearTimer);
          if (active && active !== media) active.classList.remove("is-dithering");
          overlay.attach(media);
          if (!overlay.setImage(image)) return;
          active = media;
          media.classList.add("is-dithering");
        } catch (error) {
          disabled = true;
          if (overlay) overlay.dispose();
          overlay = null;
        }
      });
      media.addEventListener("pointerleave", () => deactivate(media), { passive: true });
      media.addEventListener("pointercancel", () => deactivate(media), { passive: true });
    });
  }

  /* ---------- GSAP scroll & entrance choreography ---------- */

  function initMotion() {
    if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;
    window.gsap.registerPlugin(window.ScrollTrigger);

    const tl = window.gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(".opening-statue", { scale: 1.06, duration: 1.6, ease: "power2.out", clearProps: "transform" }, 0)
      .from(".opening-eyebrow", { y: 14, autoAlpha: 0, duration: 0.7, clearProps: "transform" }, 0.06)
      .from(".display-line > span", { yPercent: 105, duration: 0.95, stagger: 0.1, clearProps: "transform" }, 0.12)
      .from(".opening-orbit", { autoAlpha: 0, scale: 0.94, duration: 1.1 }, 0.2)
      .from(".opening-sub, .opening-rule, .opening-statement, .opening-intro", { y: 16, autoAlpha: 0, duration: 0.75, stagger: 0.06, clearProps: "transform" }, 0.34)
      .from(".opening-metrics > div", { y: 14, autoAlpha: 0, duration: 0.6, stagger: 0.05, clearProps: "transform" }, 0.56)
      .from(".opening-actions > *", { y: 12, autoAlpha: 0, duration: 0.6, stagger: 0.06, clearProps: "transform" }, 0.68)
      .from(".opening-star", { autoAlpha: 0, scale: 0.4, duration: 0.6, stagger: 0.1, transformOrigin: "50% 50%" }, 0.7)
      .from(".opening-scroll, .opening-meta, .statue-hint", { autoAlpha: 0, duration: 0.6 }, 0.9);

    window.gsap.to(".opening-statue", {
      yPercent: -3.5,
      ease: "none",
      scrollTrigger: { trigger: ".opening", start: "top top", end: "bottom top", scrub: true }
    });

    $$(".section, .reel, .fields").forEach((section) => {
      const head = $(".section-head", section) || $(".fields-intro", section);
      if (!head) return;
      const targets = $$(".section-kicker, .display, .fields-title, .head-en, .head-link, .section-note", head);
      if (!targets.length) return;
      window.gsap.from(targets, {
        y: 18,
        autoAlpha: 0,
        duration: 0.7,
        stagger: 0.06,
        ease: "power3.out",
        scrollTrigger: { trigger: section, start: "top 84%", once: true }
      });
    });

    ["#selected-grid .work-card", "#works-grid .work-tile", "#fields-grid .field"].forEach((selector) => {
      window.ScrollTrigger.batch(selector, {
        start: "top 92%",
        once: true,
        onEnter: (batch) =>
          window.gsap.fromTo(
            batch,
            { y: 24, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.68, stagger: 0.05, ease: "power3.out", overwrite: true, clearProps: "transform" }
          )
      });
    });

    window.gsap.to(".opening-star", {
      autoAlpha: 0.35,
      scale: 0.82,
      duration: 1.8,
      delay: 1.8,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      stagger: { each: 0.55, from: "random" },
      transformOrigin: "50% 50%"
    });

    window.gsap.to(".opening-orbit", {
      rotate: -10,
      duration: 16,
      delay: 1.6,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

    window.gsap.fromTo(
      ".opening-scroll-line",
      { scaleY: 0.35, transformOrigin: "50% 0%" },
      { scaleY: 1, duration: 1.4, repeat: -1, yoyo: true, ease: "sine.inOut" }
    );
  }

  /* ---------- modern color-scheme toggle (two-state with system revert) ---------- */

  const SCHEME_KEY = "lgp-color-scheme";
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function getSystemScheme() {
    return darkQuery.matches ? "dark" : "light";
  }

  function getStoredScheme() {
    try {
      const value = localStorage.getItem(SCHEME_KEY);
      return value === "dark" || value === "light" ? value : null;
    } catch (error) {
      return null;
    }
  }

  function applyColorScheme(stored) {
    const resolved = stored || getSystemScheme();
    const metaScheme = $('meta[name="color-scheme"]');
    if (metaScheme) metaScheme.content = stored || "light dark";

    document.documentElement.dataset.theme = resolved;
    const toggle = $("#theme-toggle");
    if (toggle) {
      const label = resolved === "dark" ? "切换到浅色模式" : "切换到深色模式";
      toggle.setAttribute("aria-label", label);
      toggle.title = label;
    }
    const metaTheme = $('meta[name="theme-color"]');
    if (metaTheme) metaTheme.content = resolved === "dark" ? "#0b0908" : "#f5f3ee";
    window.dispatchEvent(new CustomEvent("lgp:theme", { detail: resolved }));
  }

  function initTheme() {
    applyColorScheme(getStoredScheme());

    darkQuery.addEventListener("change", () => {
      if (!getStoredScheme()) applyColorScheme(null);
    });

    window.addEventListener("storage", (event) => {
      if (event.key === SCHEME_KEY) applyColorScheme(getStoredScheme());
    });

    const toggle = $("#theme-toggle");
    if (!toggle) return;

    toggle.addEventListener("click", () => {
      const rendered = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
      const target = rendered === "dark" ? "light" : "dark";
      const nextStored = target === getSystemScheme() ? null : target;

      try {
        if (nextStored) localStorage.setItem(SCHEME_KEY, nextStored);
        else localStorage.removeItem(SCHEME_KEY);
      } catch (error) {}

      if (document.startViewTransition && !reduceMotion) {
        const rect = toggle.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        const transition = document.startViewTransition(() => applyColorScheme(nextStored));

        transition.ready
          .then(() => {
            document.documentElement.animate(
              { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
              {
                duration: 620,
                easing: "cubic-bezier(0.65, 0, 0.35, 1)",
                pseudoElement: "::view-transition-new(root)"
              }
            );
          })
          .catch(() => {});
      } else {
        document.documentElement.classList.add("theme-anim");
        applyColorScheme(nextStored);
        window.setTimeout(() => document.documentElement.classList.remove("theme-anim"), 500);
      }
    });
  }

  /* ---------- boot ---------- */

  function boot() {
    initClosedByFallback();
    applyProfile();
    renderSelected();
    initShowreel();
    renderFlagship();
    renderFilters();
    renderWorks();
    initIndexControls();
    initFields();
    renderCraft();
    initMarquee();
    initCopyEmail();
    initChrome();
    initTheme();
    initProjectView();
    initCursorAndMagnetics();
    initHeroMotion();
    initMotion();
    initDavidShatter();
    initCardTilt();
    initHeroShader();
    initMediaDither();
    route();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
