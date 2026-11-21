/* Shared progressive enhancements. Works on all static HTML pages. */
(() => {
  // One passive, frame-coalesced progress listener; no per-page duplicates.
  const progressBar = document.getElementById("progressBar");
  if (progressBar) {
    let queued = false;
    const paint = () => {
      queued = false;
      const extent = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.transform = `scaleX(${extent > 0 ? Math.min(1, window.scrollY / extent) : 0})`;
    };
    window.addEventListener("scroll", () => {
      if (!queued) { queued = true; requestAnimationFrame(paint); }
    }, { passive: true });
    window.addEventListener("resize", paint);
    paint();
  }

  const homeBanner = document.querySelector(".home-opening-image");
  const header = document.querySelector("body > header");
  if (homeBanner && header) {
    const sizeBanner = () => {
      homeBanner.style.setProperty("--home-header-height", `${header.getBoundingClientRect().height}px`);
    };
    sizeBanner();
    new ResizeObserver(sizeBanner).observe(header);
  }

  // Keyboard users can jump past the repeated navigation on every page.
  const primaryContent = document.querySelector("main, .regelwerk, .rdn-page, .log");
  if (primaryContent) {
    primaryContent.id ||= "main-content";
    primaryContent.setAttribute("tabindex", "-1");
    const skip = document.createElement("a");
    skip.className = "skip-link";
    skip.href = `#${primaryContent.id}`;
    skip.textContent = "Direkt zum Inhalt";
    document.body.prepend(skip);
  }

  const currentPath = new URL(document.querySelector('link[rel="canonical"]')?.href || window.location.href).pathname;
  const path = currentPath.toLowerCase();
  const themes = [
    [/freitag|friday/, "friday"],
    [/sonntag|sunday/, "sunday"],
    [/samstag|saturday/, "saturday"],
    [/\blmu\b/, "lmu"],
    [/wettkampf|\bwdl\b/, "wdl"],
    [/endurance/, "endurance"],
    [/icons/, "icons"],
  ];
  const theme = themes.find(([pattern]) => pattern.test(path));
  if (theme) document.body.dataset.theme = theme[1];

  const nav = document.querySelector(".navbar");
  const toggle = nav?.querySelector(".menu-toggle");
  const links = nav?.querySelector(".nav-links");
  if (nav && toggle && links) {
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Menü öffnen");
    toggle.setAttribute("aria-controls", "main-navigation");
    toggle.setAttribute("aria-expanded", "false");
    links.id = "main-navigation";

    const setMenu = (open) => {
      links.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
      toggle.textContent = open ? "×" : "☰";
    };

    // Capture before the old per-page listeners, so one click toggles once.
    toggle.addEventListener("click", (event) => {
      event.stopImmediatePropagation();
      setMenu(!links.classList.contains("open"));
    }, true);

    document.addEventListener("click", (event) => {
      if (!nav.contains(event.target)) {
        setMenu(false);
        nav.querySelectorAll(".submenu-open").forEach((item) => {
          item.classList.remove("submenu-open");
          item.querySelector("[aria-expanded]")?.setAttribute("aria-expanded", "false");
        });
      }
    }, true);

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      setMenu(false);
      nav.querySelectorAll(".submenu-open").forEach((item) => item.classList.remove("submenu-open"));
      nav.querySelectorAll(".dropdown > button").forEach((button) => button.setAttribute("aria-expanded", "false"));
      if (nav.contains(document.activeElement)) toggle.focus();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1100) setMenu(false);
    });

    nav.querySelectorAll(".dropdown > button").forEach((trigger) => {
      const submenu = trigger.parentElement.querySelector(".dropdown-content");
      submenu.id ||= `nav-submenu-${[...nav.querySelectorAll(".dropdown > button")].indexOf(trigger)}`;
      trigger.setAttribute("aria-controls", submenu.id);
      trigger.setAttribute("aria-expanded", "false");

      const setSubmenu = (open) => {
        trigger.parentElement.classList.toggle("submenu-open", open);
        trigger.setAttribute("aria-expanded", String(open));
      };
      trigger.parentElement.addEventListener("pointerenter", (event) => {
        if (window.innerWidth > 1100 && event.pointerType !== "touch") setSubmenu(true);
      });
      trigger.parentElement.addEventListener("pointerleave", () => {
        if (window.innerWidth > 1100 && !trigger.parentElement.contains(document.activeElement)) setSubmenu(false);
      });
      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        const open = !trigger.parentElement.classList.contains("submenu-open");
        nav.querySelectorAll(".submenu-open").forEach((item) => {
          item.classList.remove("submenu-open");
          item.querySelector("[aria-expanded]")?.setAttribute("aria-expanded", "false");
        });
        setSubmenu(open);
      });
    });

    nav.querySelectorAll("a[href]").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
      try {
        const url = new URL(link.href, window.location.href);
        const clean = (value) => value.replace(/\/$/, "") || "/";
        if (url.origin === window.location.origin &&
            clean(url.pathname) === clean(currentPath)) {
          link.setAttribute("aria-current", "page");
        }
      } catch {
        // External or malformed legacy links remain untouched.
      }
    });
  }

  // Long image-heavy pages load faster without fetching offscreen portraits immediately.
  document.querySelectorAll(".avatar, .team-card img").forEach((img) => {
    if (!img.hasAttribute("loading")) img.loading = "lazy";
    if (!img.hasAttribute("decoding")) img.decoding = "async";
  });

  // Legacy rules pages contain empty chapter anchors; populate them from their targets.
  document.querySelectorAll("#regelListe a[href^='#']").forEach((link) => {
    const id = link.getAttribute("href").slice(1);
    const heading = document.getElementById(id)?.querySelector("h2");
    if (heading) link.textContent = heading.textContent.trim();
    else link.parentElement.hidden = true;
  });

  // One carousel controller for standings and GP graphics. It sizes the viewport
  // from each picture's real ratio and keeps the slide offset in sync on resize.
  document.querySelectorAll(".carousel").forEach((carousel) => {
    const viewport = carousel.querySelector(".carousel-track-container");
    const track = carousel.querySelector(".carousel-track");
    const images = [...(track?.querySelectorAll("img") || [])];
    if (!viewport || !track || !images.length) return;
    const previous = carousel.querySelector(".carousel-btn.prev");
    const next = carousel.querySelector(".carousel-btn.next");
    let index = images.length - 1;

    const sizedByImage = Boolean(carousel.closest(".f1-results"));
    const render = () => {
      if (sizedByImage) {
        images.forEach((image, position) => { image.hidden = position !== index; });
        viewport.setAttribute("role", "group");
        viewport.setAttribute("aria-label", images[index].alt || `Grafik ${index + 1} von ${images.length}`);
        return;
      }
      const width = viewport.clientWidth;
      if (!width) return;
      images.forEach((img) => { img.style.width = `${width}px`; });
      track.style.transform = `translate3d(-${index * width}px, 0, 0)`;
      const current = images[index];
      if (current.naturalWidth && current.naturalHeight) {
        viewport.style.height = `${Math.ceil(width * current.naturalHeight / current.naturalWidth)}px`;
      }
      viewport.setAttribute("role", "group");
      viewport.setAttribute("aria-label", current.alt || `Grafik ${index + 1} von ${images.length}`);
    };

    viewport.tabIndex = 0;
    viewport.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      show(index + (event.key === "ArrowRight" ? 1 : -1));
    });
    const show = (nextIndex) => {
      index = (nextIndex + images.length) % images.length;
      render();
    };
    if (previous) {
      previous.type = "button";
      previous.setAttribute("aria-label", "Vorherige Grafik");
      previous.addEventListener("click", () => show(index - 1));
    }
    if (next) {
      next.type = "button";
      next.setAttribute("aria-label", "Nächste Grafik");
      next.addEventListener("click", () => show(index + 1));
    }
    if (images.length === 1) {
      if (previous) previous.hidden = true;
      if (next) next.hidden = true;
    }
    let startX = null;
    viewport.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse") startX = event.clientX;
    });
    viewport.addEventListener("pointerup", (event) => {
      if (startX === null) return;
      const distance = event.clientX - startX;
      startX = null;
      if (Math.abs(distance) > 45) show(index + (distance < 0 ? 1 : -1));
    });
    viewport.addEventListener("pointercancel", () => { startX = null; });
    images.forEach((image) => image.addEventListener("load", render));
    window.addEventListener("resize", render);
    render();
  });

  // An accessible horizontal timeline with a single detail pane below the rail.
  // All former champions are retained in their original season order.
  const historyRail = document.getElementById("yearMarker");
  const historyDetail = document.getElementById("historyDetail");
  const history = window.krlHistoryData;
  if (historyRail && historyDetail && Array.isArray(history) && history.length) {
    const tabs = history.map((entry, position) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "history-year";
      button.id = `history-year-${position}`;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", "historyDetail");
      button.setAttribute("aria-selected", "false");
      button.tabIndex = -1;
      button.textContent = entry.year;
      historyRail.appendChild(button);
      return button;
    });

    const addChampion = (parent, title, name) => {
      const box = document.createElement("div");
      box.className = "history-champion";
      const label = document.createElement("span");
      label.textContent = title;
      const value = document.createElement("strong");
      value.textContent = name;
      box.append(label, value);
      parent.appendChild(box);
    };
    const select = (position, scroll = true) => {
      const entry = history[position];
      tabs.forEach((tab, i) => {
        const active = i === position;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
      });
      const season = document.createElement("div");
      season.className = "history-season";
      const kicker = document.createElement("span");
      kicker.textContent = "SAISON";
      const year = document.createElement("strong");
      year.textContent = entry.year;
      season.append(kicker, year);
      const winners = document.createElement("div");
      winners.className = "history-winners";
      addChampion(winners, "FAHRER-WELTMEISTER", entry.fahrer);
      addChampion(winners, document.body.dataset.theme === "wdl" ? "SIEGER-LIGA" : "TEAM-WELTMEISTER", entry.team);
      historyDetail.replaceChildren(season, winners);
      historyDetail.setAttribute("aria-labelledby", tabs[position].id);
      historyDetail.classList.remove("history-animate");
      void historyDetail.offsetWidth;
      historyDetail.classList.add("history-animate");
      if (scroll) tabs[position].scrollIntoView({ block: "nearest", inline: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    tabs.forEach((button, position) => {
      button.addEventListener("click", () => select(position));
      button.addEventListener("keydown", (event) => {
        let nextIndex = position;
        if (event.key === "ArrowRight") nextIndex = (position + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (position - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        tabs[nextIndex].focus();
        select(nextIndex);
      });
    });
    select(history.length - 1, false);
  }

  // Seamless logo strips: the F1 strip begins with duplicated items, whereas
  // explicitly marked strips contain only their unique logo sequence.
  document.querySelectorAll(".slider-track").forEach((track) => {
    const original = [...track.children];
    if (original.length < 2) return;
    const count = track.dataset.marqueeUnique === "true"
      ? original.length
      : (original.length % 2 === 0 ? original.length / 2 : original.length);
    const segment = document.createElement("div");
    segment.className = "logo-marquee-segment";
    original.slice(0, count).forEach((item) => segment.appendChild(item));
    let resizeTimer;

    const rebuild = () => {
      track.classList.remove("logo-marquee-ready");
      track.replaceChildren(segment);
      const step = segment.scrollWidth;
      const viewWidth = track.parentElement?.clientWidth || window.innerWidth;
      if (!step) return;
      const copies = Math.max(2, Math.ceil(viewWidth / step) + 2);
      for (let i = 1; i < copies; i++) {
        const clone = segment.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        track.appendChild(clone);
      }
      track.style.setProperty("--logo-shift", `${step}px`);
      track.style.setProperty("--logo-duration", `${step / 32}s`);
      track.classList.add("logo-marquee-ready");
    };

    rebuild();
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(rebuild, 120);
    });
  });
})();
