/* Shared progressive enhancements. Works on all static HTML pages. */
(() => {
  const path = window.location.pathname.toLowerCase();
  const themes = [
    [/freitag|friday/, "friday"],
    [/sonntag|sunday/, "sunday"],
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
      if (nav.contains(document.activeElement)) toggle.focus();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1100) setMenu(false);
    });

    nav.querySelectorAll(".dropdown > a:not([href])").forEach((trigger) => {
      trigger.setAttribute("role", "button");
      trigger.setAttribute("tabindex", "0");
      trigger.setAttribute("aria-haspopup", "true");
      trigger.setAttribute("aria-expanded", "false");

      const setSubmenu = (open) => {
        trigger.parentElement.classList.toggle("submenu-open", open);
        trigger.setAttribute("aria-expanded", String(open));
      };
      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        const open = !trigger.parentElement.classList.contains("submenu-open");
        nav.querySelectorAll(".submenu-open").forEach((item) => {
          item.classList.remove("submenu-open");
          item.querySelector("[aria-expanded]")?.setAttribute("aria-expanded", "false");
        });
        setSubmenu(open);
      });
      trigger.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          trigger.click();
        }
      });
    });

    nav.querySelectorAll("a[href]").forEach((link) => {
      try {
        const url = new URL(link.href, window.location.href);
        const clean = (value) => value.replace(/\/$/, "") || "/";
        if (url.origin === window.location.origin &&
            clean(url.pathname) === clean(window.location.pathname)) {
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

  // GP results use their image's actual aspect ratio, including slide changes.
  document.querySelectorAll(".middle-carousel .carousel").forEach((carousel) => {
    const viewport = carousel.querySelector(".carousel-track-container");
    const track = carousel.querySelector(".carousel-track");
    const images = [...(track?.querySelectorAll("img") || [])];
    if (!viewport || !track || !images.length) return;

    const fitCurrentImage = () => {
      const width = images[0].getBoundingClientRect().width;
      if (!width) return;
      const offset = Math.abs(Number(track.style.transform.match(/-?\d+(?:\.\d+)?/)?.[0] || 0));
      const index = Math.max(0, Math.min(images.length - 1, Math.round(offset / width)));
      const height = images[index].getBoundingClientRect().height;
      if (height) viewport.style.height = `${height}px`;
    };

    images.forEach((image) => image.addEventListener("load", fitCurrentImage));
    new MutationObserver(fitCurrentImage).observe(track, { attributes: true, attributeFilter: ["style"] });
    window.addEventListener("resize", fitCurrentImage);
    fitCurrentImage();
  });
})();
