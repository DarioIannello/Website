import { createRoot } from "react-dom/client";
import { SmoothScrollProvider } from "./SmoothScrollProvider.jsx";
import "lenis/dist/lenis.css";
import "./scroll.css";

const key = Symbol.for("krl.scroll.provider");
const host = document.getElementById("krl-scroll-root");
if (host && !window[key]) {
  const root = createRoot(host);
  let controller = null;
  let destroyed = false;
  const dispose = () => {
    if (destroyed) return;
    destroyed = true;
    window.removeEventListener("pagehide", onPageHide);
    root.unmount();
    delete window[key];
    delete window.KRLScroll;
  };
  const onPageHide = (event) => { if (!event.persisted) dispose(); };
  const api = Object.freeze({
    get ready() { return Boolean(controller && !destroyed); },
    get lenis() { return controller?.lenis || null; },
    get motionEnabled() { return controller?.motionEnabled || false; },
    refresh: () => controller?.refresh(),
    destroy: dispose,
  });
  window[key] = api;
  window.KRLScroll = api;
  window.addEventListener("pagehide", onPageHide);
  root.render(<SmoothScrollProvider onReady={(next) => { controller = next; }} />);
}
