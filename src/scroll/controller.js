const excluded = "dialog,.hunt-inventory,.hunt-slot,.advent-grid,.pdf-wrapper,.rdn-document,.carousel-track,.slider-track";
const revealGroups = [
  ["heading", "main h1,main h2"],
  ["card", "main .feature-item,main .team-card,main .help-card,main .icon-profile,main .e-contact,main .manager-race-card,main .counter-box,main .LigenContainer > .fly-in"],
  ["media", "main .winter-promo-art,main .icons-hero-badge img,main .header > img,main .advent-landscape"],
  ["copy", "main > section > p,.winter-promo-copy > p,.e-hero-copy > p"],
];
const revealSelector = revealGroups.map(([, selector]) => selector).join(",");

export function createScrollController({ onModeChange }) {
  const html = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(pointer: fine) and (min-width: 1024px)");
  const progress = document.getElementById("progressBar");
  const navLinks = document.querySelector(".nav-links");
  const seen = new Set();
  const parallax = new Map();
  const listeners = [];
  let lenis = null, enabled = false, disposed = false, frame = 0, needsRefresh = true;
  let extent = 1, viewport = innerHeight, observer;

  const listen = (target, name, callback, options) => {
    target?.addEventListener(name, callback, options);
    listeners.push(() => target?.removeEventListener(name, callback, options));
  };
  const reveal = (element) => {
    element.classList.remove("scroll-pending");
    observer?.unobserve(element);
  };
  const revealAncestors = (element) => {
    for (let node = element; node && node !== document.body; node = node.parentElement)
      if (node.hasAttribute?.("data-scroll-reveal")) reveal(node);
  };
  function schedule(refresh = false) {
    if (disposed) return;
    if (refresh === true) needsRefresh = true;
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function discover() {
    if (!enabled) return;
    observer ||= new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) reveal(entry.target); });
    }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    const pending = [];
    for (const [kind, selector] of revealGroups) {
      document.querySelectorAll(selector).forEach((element) => {
        if (seen.has(element) || element.closest(excluded) || element.parentElement?.closest(revealSelector)) return;
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const transition = getComputedStyle(element).transition;
        pending.push({ element, kind, hidden: rect.top > viewport * 0.96, transition });
        seen.add(element);
      });
    }
    pending.forEach(({ element, kind, hidden, transition }) => {
      element.dataset.scrollReveal = kind;
      element.style.setProperty("--scroll-base-transition", transition.startsWith("none") ? "color 0s" : transition);
      const siblings = [...element.parentElement.children];
      const delay = kind === "card" ? Math.min(siblings.indexOf(element) % 5, 4) * 35 : 0;
      element.style.setProperty("--scroll-delay", `${delay}ms`);
      if (hidden) { element.classList.add("scroll-pending"); observer.observe(element); }
    });
    document.querySelectorAll(".winter-promo-art,.icons-hero-badge img,main .header > img").forEach((element) => {
      if (!parallax.has(element)) {
        element.dataset.scrollParallax = "";
        parallax.set(element, { top: 0, height: 0, offset: 0, speed: element.matches(".winter-promo-art") ? 0.035 : -0.02 });
      }
    });
  }
  function measure() {
    viewport = innerHeight;
    extent = Math.max(1, document.documentElement.scrollHeight - viewport);
    discover();
    for (const [element, item] of parallax) {
      const rect = element.getBoundingClientRect();
      item.top = rect.top + scrollY - item.offset;
      item.height = rect.height;
    }
  }
  function paint() {
    frame = 0;
    if (disposed) return;
    if (needsRefresh) { needsRefresh = false; measure(); }
    const y = scrollY;
    if (progress) progress.style.transform = `scaleX(${Math.max(0, Math.min(1, y / extent))})`;
    for (const [element, item] of parallax) {
      const visible = item.top + item.height >= y - 80 && item.top <= y + viewport + 80;
      const next = enabled && fine.matches && visible ? Math.max(-10, Math.min(10, (y + viewport / 2 - item.top - item.height / 2) * item.speed)) : 0;
      if (Math.abs(next - item.offset) > 0.05) {
        item.offset = next;
        element.style.setProperty("--parallax-y", `${next.toFixed(2)}px`);
      }
    }
  }
  function syncLocks() {
    const locked = document.hidden || Boolean(document.querySelector("dialog[open]")) || Boolean(navLinks?.classList.contains("open") && innerWidth <= 1100);
    html.classList.toggle("krl-scroll-locked", locked);
    if (!lenis) return;
    if (locked) lenis.stop(); else lenis.start();
  }
  function mode() {
    if (disposed) return;
    const next = !reduced.matches && navigator.connection?.saveData !== true && !html.classList.contains("christmas-still");
    if (next !== enabled) {
      enabled = next;
      html.classList.toggle("krl-motion-on", enabled);
      if (!enabled) { observer?.disconnect(); observer = null; seen.forEach(reveal); }
      onModeChange(enabled);
      schedule(true);
    }
    syncLocks();
  }
  function focusTarget(target) {
    if (!(target instanceof HTMLElement)) return;
    const temporary = !target.matches("a,button,input,select,textarea,[tabindex]");
    if (temporary) {
      target.tabIndex = -1;
      target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
    }
    target.focus({ preventScroll: true });
  }
  function anchor(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest?.("a[href]");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    let url;
    try { url = new URL(link.href, location.href); } catch { return; }
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) return;
    let id;
    try { id = decodeURIComponent(url.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id) || document.getElementsByName(id)[0];
    if (!target) return;
    event.preventDefault();
    document.querySelectorAll("dialog[open]").forEach((dialog) => { if (!dialog.contains(target)) dialog.close(); });
    revealAncestors(target);
    if (url.hash !== location.hash) history.pushState(history.state, "", url.hash);
    requestAnimationFrame(() => {
      if (disposed) return;
      syncLocks();
      const offset = -((document.querySelector("body > header")?.getBoundingClientRect().height || 0) + 20);
      // Numeric destinations avoid applying the site's existing CSS
      // scroll-padding a second time inside Lenis's element resolver.
      const y = Math.max(0, target.getBoundingClientRect().top + scrollY + offset);
      if (lenis && !lenis.isStopped) {
        lenis.scrollTo(y, { duration: 0.85, onComplete: () => focusTarget(target) });
      } else {
        window.scrollTo({ top: y, behavior: "instant" });
        focusTarget(target);
      }
    });
  }

  const dialogObserver = new MutationObserver(syncLocks);
  dialogObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
  const menuObserver = new MutationObserver(syncLocks);
  if (navLinks) menuObserver.observe(navLinks, { attributes: true, attributeFilter: ["class"] });
  const rootObserver = new MutationObserver(mode);
  rootObserver.observe(html, { attributes: true, attributeFilter: ["class"] });
  const contentObserver = new MutationObserver((records) => {
    if (records.some((record) => !record.target.closest?.(excluded) && [...record.addedNodes].some((node) => node.nodeType === 1 && !node.matches?.("dialog")))) schedule(true);
  });
  const main = document.querySelector("main");
  if (main) contentObserver.observe(main, { childList: true, subtree: true });
  const resizeObserver = new ResizeObserver(() => schedule(true));
  resizeObserver.observe(document.body);
  listen(window, "scroll", () => schedule(), { passive: true });
  listen(window, "resize", () => { syncLocks(); schedule(true); }, { passive: true });
  listen(window, "pageshow", () => { lenis?.resize(); lenis?.reset(); syncLocks(); schedule(true); });
  listen(window, "popstate", () => { lenis?.reset(); schedule(true); });
  listen(window, "blur", () => lenis?.reset());
  listen(document, "visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
    syncLocks(); schedule(true);
  });
  listen(document, "focusin", (event) => revealAncestors(event.target));
  listen(document, "keydown", (event) => {
    if (["Tab", "PageDown", "PageUp", "Home", "End", "ArrowUp", "ArrowDown", " "].includes(event.key) && !event.target.closest?.("input,textarea,select,[contenteditable]")) lenis?.reset();
  }, true);
  listen(document, "click", anchor);
  listen(reduced, "change", mode);
  listen(fine, "change", () => schedule(true));
  html.classList.add("krl-scroll-managed");
  mode(); schedule(true);

  return {
    get lenis() { return lenis; },
    get motionEnabled() { return enabled; },
    attach(next) {
      if (disposed || next === lenis) return;
      lenis?.off("scroll", schedule);
      lenis = next;
      lenis?.on("scroll", schedule);
      syncLocks(); schedule(true);
    },
    refresh: () => schedule(true),
    destroy() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      lenis?.off("scroll", schedule); lenis = null;
      listeners.forEach((remove) => remove());
      [dialogObserver, menuObserver, rootObserver, contentObserver, resizeObserver, observer].forEach((item) => item?.disconnect());
      seen.forEach((element) => {
        element.classList.remove("scroll-pending");
        element.removeAttribute("data-scroll-reveal");
        element.style.removeProperty("--scroll-delay");
        element.style.removeProperty("--scroll-base-transition");
      });
      parallax.forEach((_, element) => { element.removeAttribute("data-scroll-parallax"); element.style.removeProperty("--parallax-y"); });
      html.classList.remove("krl-scroll-managed", "krl-motion-on", "krl-scroll-locked");
    },
  };
}
