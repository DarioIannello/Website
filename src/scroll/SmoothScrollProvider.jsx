"use client";

import { useEffect, useState } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { createScrollController } from "./controller.js";

const options = Object.freeze({
  autoRaf: true,
  smoothWheel: true,
  syncTouch: false,
  lerp: 0.1,
  wheelMultiplier: 0.95,
  anchors: false,
  virtualScroll: ({ event }) => !event.shiftKey,
  prevent: (node) => Boolean(node.matches?.("dialog,.nav-links.open,.dropdown-content,.vigenere-scroll,textarea,select,[data-lenis-prevent]")),
});

function LenisBridge({ controller }) {
  const lenis = useLenis();
  useEffect(() => {
    controller.attach(lenis || null);
    return () => controller.attach(null);
  }, [controller, lenis]);
  return null;
}

// DOM work is effect-only. Children retain their position and state when motion
// preferences change; the official root provider also exposes its global store.
export function SmoothScrollProvider({ children, onReady }) {
  const [controller, setController] = useState(null);
  const [motionEnabled, setMotionEnabled] = useState(false);
  useEffect(() => {
    const next = createScrollController({ onModeChange: setMotionEnabled });
    setController(next);
    onReady?.(next);
    return () => next.destroy();
  }, [onReady]);
  return <>
    {motionEnabled && controller && <ReactLenis root options={options}>
      <LenisBridge controller={controller} />
    </ReactLenis>}
    {children}
  </>;
}
