/* Decorative, optional seasonal layer. All illustrations are local vectors. */
(() => {
  "use strict";
  if (!window.KRL_CONFIG?.christmasEnabled) return;
  const root = document.documentElement;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const small = window.matchMedia("(max-width: 640px)");
  const saveData = navigator.connection?.saveData === true;
  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    el.className = className;
    if (text) el.textContent = text;
    return el;
  };
  const art = (name, className = "") => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", `winter-art ${className}`);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const use = document.createElementNS(svg.namespaceURI, "use");
    use.setAttribute("href", `/resources/illustrations/winter.svg#${name}`);
    svg.append(use);
    return svg;
  };
  const lights = (count, extra = "") => {
    const row = make("div", `christmas-lights ${extra}`);
    row.setAttribute("aria-hidden", "true");
    for (let i = 0; i < count; i++) {
      const bulb = make("span", "christmas-bulb");
      bulb.style.setProperty("--bulb-delay", `${-(i * 1.37) % 9}s`);
      row.append(bulb);
    }
    return row;
  };

  document.querySelectorAll("[data-seasonal]").forEach((el) => { el.hidden = false; });
  document.querySelectorAll("[data-seasonal-src]").forEach((img) => {
    img.src = img.dataset.seasonalSrc;
  });
  document.querySelectorAll("[data-advent-year]").forEach((el) => {
    el.textContent = String(window.KRL_CONFIG.adventYear);
  });
  document.querySelector(".winter-promo-copy")?.append(art("bells", "christmas-bell"));
  document.querySelector(".navbar")?.append(lights(28, "christmas-lights--nav"));
  const ribbon = document.querySelector(".christmas-ribbon");
  ribbon.querySelector(".christmas-ribbon-label").textContent = `WINTER PADDOCK / ${window.KRL_CONFIG.adventYear}`;
  const pause = ribbon.querySelector(".christmas-motion");
  pause.disabled = false;

  // Decorations sit outside each image's bounds, calibrated to its silhouette.
  const profiles = {
    KRL_Community4: "community", KRL_Freitag: "friday", KRL_Sonntag: "sunday",
    KRL_Samstag: "saturday", KRL_LMU: "lmu", KRL_Endurance: "endurance",
    WDL_LOGO_RUND: "wdl", WDL_LOGO: "wordmark", WDL_LOGO_RAHMEN: "wordmark",
  };
  document.querySelectorAll('img[src*="/krllogos/"]').forEach((img) => {
    const file = img.getAttribute("src").split("/").pop().replace(/\.png$/i, "");
    const profile = profiles[file];
    if (!profile || img.closest(".advent-reveal, .advent-dialog-brand")) return;
    const wrap = make("span", "christmas-logo");
    wrap.dataset.logoProfile = profile;
    img.before(wrap);
    wrap.append(img, art(`logo-${profile}`, "christmas-logo-trim"));
  });
  document.querySelectorAll(".hero-intro, .wdl-hero, .lmu-hero, .e-hero, .rdn-hero, .help-hero, .icons-hero").forEach((el) => {
    el.classList.add("christmas-hero");
    el.append(art("garland", "christmas-hero-garland"));
  });
  const footer = document.querySelector(".footer");
  if (footer) {
    const scene = make("div", "christmas-footer-scene");
    scene.setAttribute("aria-hidden", "true");
    scene.append(art("tree"), art("gifts"), art("snowman"), art("reindeer"), art("tree"));
    footer.prepend(scene, lights(24, "christmas-lights--footer"));
  }

  let paused = false;
  let flight;
  let flightTimer;
  try { paused = sessionStorage.getItem("krl:motion-paused") === "true"; } catch { /* Optional. */ }
  function stopFlight() {
    clearTimeout(flightTimer);
    flight?.remove();
    flight = null;
  }
  function fly() {
    let seen = false;
    try { seen = sessionStorage.getItem(`krl:sleigh:${window.KRL_CONFIG.adventYear}`) === "seen"; } catch { /* One flight per page without storage. */ }
    if (seen || flight) return;
    flight = make("div", "christmas-flight");
    flight.setAttribute("aria-hidden", "true");
    const img = make("img", "christmas-sleigh");
    img.src = "/resources/illustrations/sleigh.svg";
    img.alt = "";
    img.width = 1000;
    img.height = 250;
    flight.append(img);
    document.body.append(flight);
    try { sessionStorage.setItem(`krl:sleigh:${window.KRL_CONFIG.adventYear}`, "seen"); } catch { /* Optional. */ }
    flight.addEventListener("animationend", stopFlight, { once: true });
    flightTimer = setTimeout(stopFlight, 15000);
  }
  function setMotion() {
    const still = paused || motion.matches || saveData;
    root.classList.toggle("christmas-still", still);
    pause.setAttribute("aria-pressed", String(paused));
    pause.textContent = paused ? "Bewegung fortsetzen" : "Bewegung pausieren";
    pause.hidden = motion.matches || saveData;
    document.querySelector(".christmas-snow")?.remove();
    if (still) { stopFlight(); return; }
    const snow = make("div", "christmas-snow");
    snow.setAttribute("aria-hidden", "true");
    const count = small.matches ? 12 : 24;
    for (let i = 0; i < count; i++) {
      const flake = make("span", "christmas-flake");
      flake.style.cssText = `--snow-x:${(i * 37.17 + 13) % 100}%;--snow-size:${2 + i % 4}px;--snow-opacity:${.14 + (i % 4) * .08};--snow-drift:${(i % 2 ? 1 : -1) * (18 + i % 40)}px;--snow-speed:${16 + i % 13}s;--snow-delay:${-(i * 7) % 29}s`;
      snow.append(flake);
    }
    document.body.append(snow);
    fly();
  }
  pause.addEventListener("click", () => {
    paused = !paused;
    try { sessionStorage.setItem("krl:motion-paused", String(paused)); } catch { /* Optional. */ }
    setMotion();
  });
  motion.addEventListener("change", setMotion);
  small.addEventListener("change", setMotion);
  document.addEventListener("visibilitychange", () => {
    root.classList.toggle("christmas-tab-hidden", document.hidden);
  });
  setMotion();
})();
