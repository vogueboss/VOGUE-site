import { useLayoutEffect } from "react";

// Gentle inertia for the mouse wheel on the year pages. Trackpad and touch
// scrolling keep their native behaviour: their wheel events carry small or
// horizontal deltas and are not intercepted. The scroll position is still the
// real scrollTop of <main>, so layout, clicks and the player are unaffected.
const TAU_MS = 100; // time constant of the ease-out, about 0.3s to settle
const MOUSE_STEP_MIN = 25; // px per event; trackpads send smaller deltas
const LINE_PX = 16; // one "line" for deltaMode 1 (Firefox)
// If scrollTop is not where this hook last put it, something else is scrolling
// <main> (native middle-click autoscroll, scrollbar drag, keyboard, a route
// reset). The inertia must yield at once instead of writing over it.
const EXTERNAL_EPSILON = 0.5;

// `resetKey` (the current year) restarts the animation state on every route
// change, so inertia from the previous page cannot keep scrolling after the
// page resets its scrollTop to 0.
export function useSmoothWheelScroll(ref, enabled, resetKey) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let target = null;
    let raf = 0;
    let last = 0;
    let lastWritten = el.scrollTop;

    const maxScroll = () => Math.max(0, el.scrollHeight - el.clientHeight);

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      target = null;
    };

    const step = (now) => {
      const dt = Math.min(64, Math.max(1, now - last));
      last = now;
      const pos = el.scrollTop;
      // Another scroll source moved <main>: hand control back to it.
      if (Math.abs(pos - lastWritten) > EXTERNAL_EPSILON) {
        stop();
        return;
      }
      const max = maxScroll();
      if (target > max) target = max;
      const diff = target - pos;
      if (Math.abs(diff) < 0.5) {
        el.scrollTop = target;
        lastWritten = el.scrollTop;
        stop();
        return;
      }
      el.scrollTop = pos + diff * (1 - Math.exp(-dt / TAU_MS));
      lastWritten = el.scrollTop;
      raf = requestAnimationFrame(step);
    };

    const onWheel = (event) => {
      if (event.ctrlKey || event.defaultPrevented) return;
      if (event.deltaMode === 2) return; // page-mode wheel, leave to the browser
      const unit = event.deltaMode === 1 ? LINE_PX : 1;
      const dx = event.deltaX * unit;
      const dy = event.deltaY * unit;
      // Horizontal or fine-grained deltas mean a trackpad: keep it native.
      if (Math.abs(dx) > 0.5 || Math.abs(dy) < MOUSE_STEP_MIN) return;

      event.preventDefault();
      if (target === null) {
        target = el.scrollTop;
        lastWritten = el.scrollTop;
      }
      const max = maxScroll();
      target = Math.min(max, Math.max(0, target + dy));
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };

    // Native middle-click autoscroll starts from the browser's own handling of
    // the middle button; wheel inertia must be gone before it takes over.
    const onMouseDown = (event) => {
      if (event.button === 1) stop();
    };
    const onBlur = () => stop();
    const onVisibility = () => {
      if (document.hidden) stop();
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("mousedown", onMouseDown);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
    };
  }, [ref, enabled, resetKey]);
}
