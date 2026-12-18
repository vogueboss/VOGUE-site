import { useEffect, useRef } from "react";

const OUTLINE = "M26 8h12v49h20v13H38v20H26V70H6V57h20V8Z";

const randomBetween = (min, max) => min + Math.random() * (max - min);

export default function NeonCross() {
  const buttonRef = useRef(null);
  const triggerGlitchRef = useRef(null);

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return undefined;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timers = new Set();
    const glitchTimers = new Set();
    const recentFlashes = [];
    let microTimer = null;
    let running = false;
    let glitchRun = 0;

    const schedule = (collection, callback, delay) => {
      const timer = window.setTimeout(() => {
        collection.delete(timer);
        if (running) callback();
      }, delay);
      collection.add(timer);
      return timer;
    };

    const clearTimers = (collection) => {
      collection.forEach((timer) => window.clearTimeout(timer));
      collection.clear();
    };

    const canFlash = () => {
      const now = performance.now();
      while (recentFlashes.length && now - recentFlashes[0] >= 1000) recentFlashes.shift();
      if (recentFlashes.length >= 3) return false;
      recentFlashes.push(now);
      return true;
    };

    const resetGlow = () => {
      button.style.setProperty("--flicker", "1");
      button.style.setProperty("--micro", "1");
      button.style.setProperty("--arc", "0");
    };

    const pulse = (runId, allowDouble) => {
      if (!running || runId !== glitchRun || !canFlash()) return;

      button.style.setProperty("--flicker", randomBetween(0.45, 0.7).toFixed(2));
      schedule(glitchTimers, () => {
        button.style.setProperty("--flicker", "1");
        if (allowDouble) {
          schedule(glitchTimers, () => pulse(runId, false), randomBetween(55, 105));
        }
      }, randomBetween(40, 100));
    };

    const triggerGlitch = () => {
      if (!running) return;
      glitchRun += 1;
      clearTimers(glitchTimers);
      resetGlow();
      pulse(glitchRun, Math.random() < 0.25);
    };

    const scheduleGlitch = () => {
      const delay = randomBetween(4000, 11000);
      schedule(timers, () => {
        triggerGlitch();
        scheduleGlitch();
      }, delay);
    };

    const scheduleArc = () => {
      schedule(timers, () => {
        button.style.setProperty("--arc", "1");
        schedule(timers, () => button.style.setProperty("--arc", "0"), 120);
        scheduleArc();
      }, randomBetween(25000, 40000));
    };

    const stop = (staticMode) => {
      running = false;
      glitchRun += 1;
      clearTimers(timers);
      clearTimers(glitchTimers);
      if (microTimer !== null) {
        window.clearInterval(microTimer);
        microTimer = null;
      }
      button.classList.toggle("is-static", staticMode);
      button.classList.toggle("is-paused", !staticMode);
      resetGlow();
    };

    const start = () => {
      if (document.hidden) {
        stop(false);
        return;
      }
      if (motionPreference.matches) {
        stop(true);
        return;
      }

      running = true;
      button.classList.remove("is-paused", "is-static");
      resetGlow();
      microTimer = window.setInterval(() => {
        button.style.setProperty("--micro", randomBetween(0.98, 1.02).toFixed(3));
      }, 100);
      scheduleGlitch();
      scheduleArc();
    };

    const handleVisibility = () => {
      if (document.hidden) stop(false);
      else start();
    };

    const handleMotionPreference = () => {
      if (motionPreference.matches) stop(true);
      else start();
    };

    triggerGlitchRef.current = triggerGlitch;

    const handlePathClick = (event) => {
      event.stopPropagation();
      triggerGlitch();
    };
    const paths = button.querySelectorAll(".site-nav-cross-outer, .site-nav-cross-core");
    paths.forEach((path) => path.addEventListener("click", handlePathClick));

    document.addEventListener("visibilitychange", handleVisibility);
    motionPreference.addEventListener("change", handleMotionPreference);
    start();

    return () => {
      stop(false);
      triggerGlitchRef.current = null;
      paths.forEach((path) => path.removeEventListener("click", handlePathClick));
      document.removeEventListener("visibilitychange", handleVisibility);
      motionPreference.removeEventListener("change", handleMotionPreference);
    };
  }, []);

  return (
    <button
      ref={buttonRef}
      type="button"
      className="site-nav-cross"
      aria-label="Неоновый крест — нажмите для мерцания"
      onClick={() => triggerGlitchRef.current?.()}
    >
      <svg className="site-nav-cross-art" viewBox="-60 -60 184 216" fill="none" aria-hidden="true">
        <g className="site-nav-cross-breath">
          <g className="site-nav-cross-neon">
            <path d={OUTLINE} className="site-nav-cross-outer" />
            <path d={OUTLINE} className="site-nav-cross-core" />
          </g>
        </g>
      </svg>
    </button>
  );
}
