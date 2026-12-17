import { useEffect, useRef } from "react";

const OUTLINE = "M26 8h12v49h20v13H38v20H26V70H6V57h20V8Z";

const SEGMENTS = [
  { className: "site-nav-cross-segment--top", d: "M26 45V8H38V45" },
  { className: "site-nav-cross-segment--right", d: "M38 45V57H58V70H38" },
  { className: "site-nav-cross-segment--bottom", d: "M38 70V90H26V70" },
  { className: "site-nav-cross-segment--left", d: "M26 70H6V57H26V45" },
];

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

    const resetGlow = () => {
      button.style.setProperty("--flicker", "1");
      button.style.setProperty("--micro", "1");
      button.style.setProperty("--arc", "0");
      button.querySelectorAll(".site-nav-cross-segment").forEach((segment) => {
        segment.style.removeProperty("--segment-flicker");
      });
    };

    const canFlash = () => {
      const now = performance.now();
      while (recentFlashes.length && now - recentFlashes[0] >= 1000) recentFlashes.shift();
      if (recentFlashes.length >= 3) return false;
      recentFlashes.push(now);
      return true;
    };

    const resetDip = () => {
      button.style.setProperty("--flicker", "1");
      button.querySelectorAll(".site-nav-cross-segment").forEach((segment) => {
        segment.style.removeProperty("--segment-flicker");
      });
    };

    const pulse = (runId, allowDouble) => {
      if (!running || runId !== glitchRun || !canFlash()) return;

      const segments = [...button.querySelectorAll(".site-nav-cross-segment")];
      const affected = segments
        .map((segment) => ({ segment, order: Math.random() }))
        .sort((a, b) => a.order - b.order)
        .slice(0, 1 + Math.floor(Math.random() * 3));

      button.style.setProperty("--flicker", randomBetween(0.3, 0.5).toFixed(2));
      affected.forEach(({ segment }) => {
        segment.style.setProperty("--segment-flicker", randomBetween(0.08, 0.48).toFixed(2));
      });

      schedule(glitchTimers, () => {
        button.style.setProperty("--flicker", randomBetween(0.72, 0.9).toFixed(2));
        affected.forEach(({ segment }) => {
          segment.style.setProperty("--segment-flicker", randomBetween(0.55, 0.88).toFixed(2));
        });

        schedule(glitchTimers, () => {
          resetDip();
          if (allowDouble) {
            schedule(glitchTimers, () => pulse(runId, false), randomBetween(55, 105));
          }
        }, randomBetween(25, 55));
      }, randomBetween(40, 120));
    };

    const triggerGlitch = () => {
      if (!running) return;
      glitchRun += 1;
      clearTimers(glitchTimers);
      resetDip();
      pulse(glitchRun, Math.random() < 0.24);
    };

    const scheduleGlitch = () => {
      const delay = 800 + Math.random() ** 0.35 * 3200;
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
      }, randomBetween(15000, 25000));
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
    document.addEventListener("visibilitychange", handleVisibility);
    motionPreference.addEventListener("change", handleMotionPreference);
    start();

    return () => {
      stop(false);
      triggerGlitchRef.current = null;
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
      title="Нажмите для эффекта электрического сбоя"
      onClick={() => triggerGlitchRef.current?.()}
    >
      <svg className="site-nav-cross-art" viewBox="0 0 64 96" fill="none" aria-hidden="true">
        <defs>
          <filter id="site-nav-cross-grain">
            <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="1" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <path d={OUTLINE} className="site-nav-cross-base-outer" />
        <path d={OUTLINE} className="site-nav-cross-base-core" />
        <g className="site-nav-cross-breath">
          <g className="site-nav-cross-neon">
            {SEGMENTS.map(({ className, d }) => (
              <g key={className} className={`site-nav-cross-segment ${className}`}>
                <path d={d} className="site-nav-cross-outer" />
                <path d={d} className="site-nav-cross-core" />
              </g>
            ))}
          </g>
        </g>
        <g className="site-nav-cross-mounts">
          <circle cx="32" cy="8" r="1.25" />
          <circle cx="58" cy="63.5" r="1.25" />
          <circle cx="32" cy="90" r="1.25" />
        </g>
        <rect className="site-nav-cross-grain" width="64" height="96" filter="url(#site-nav-cross-grain)" />
      </svg>
    </button>
  );
}
