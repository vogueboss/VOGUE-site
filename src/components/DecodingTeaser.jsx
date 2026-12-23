import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { scrambleString } from "../utils/scramble.js";
import "./decoding.css";

const CROSS_IMAGE = "/decorative/cross.png";
const TITLE = "GET A FUCK OUT";
const META = "ALBUM · 2027 · ?? TRACKS";
const ROW_COUNT = 10;
const PLATE_WIDTHS = [58, 42, 76, 50, 68, 36, 82, 55, 46, 72];
const PHRASES = [
  "YOU AIN'T READY.",
  "TOO EARLY, MOTHERFUCKER.",
  "YOU WEREN'T INVITED.",
  "FUCK OFF. NOT YET.",
  "NOT YOUR FUCKING TIME.",
  "KEEP DREAMING, BITCH.",
  "EARN YOUR FUCKING ACCESS.",
  "STAY THE FUCK OUT.",
  "KNOW YOUR FUCKING PLACE.",
  "ACCESS DENIED, LOSER.",
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(query.matches);
    query.addEventListener?.("change", onChange);
    return () => query.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

function makeRowState(index) {
  return {
    p: Math.random() * 22,
    target: 60 + Math.random() * 37,
    speed: 0.35 + Math.random() * 0.85,
    denied: false,
    flash: false,
    flashUntil: 0,
    holdUntil: 0,
  };
}

export default function DecodingTeaser() {
  const reduced = useReducedMotion();
  const cascadeRef = useRef(null);
  const [revealed, setRevealed] = useState(false);
  const [title, setTitle] = useState(TITLE);
  const [dots, setDots] = useState(1);
  const [plates, setPlates] = useState(() => Array(ROW_COUNT).fill(null));
  const [hits, setHits] = useState(() => Array(ROW_COUNT).fill(false));
  const [toast, setToast] = useState(null);

  const rowsRef = useRef(null);
  if (!rowsRef.current) {
    rowsRef.current = Array.from({ length: ROW_COUNT }, (_, i) => makeRowState(i));
  }
  const [rows, setRows] = useState(() =>
    rowsRef.current.map((r) => ({ p: reduced ? 0 : r.p, denied: false, flash: false }))
  );

  // Stack the covers on the middle one before the reveal, like the album pages.
  useLayoutEffect(() => {
    const cascade = cascadeRef.current;
    if (!cascade) return;
    const items = Array.from(cascade.querySelectorAll(".vc-cascade-item"));
    if (items.length === 0) return;
    cascade.classList.add("vc-measuring");
    const middle = items[1] ?? items[0];
    const mr = middle.getBoundingClientRect();
    const valid = mr.width > 0 && mr.height > 0;
    items.forEach((item) => {
      const r = item.getBoundingClientRect();
      item.style.setProperty("--vc-sx", `${valid ? mr.left - r.left : 0}px`);
      item.style.setProperty("--vc-sy", `${valid ? mr.top - r.top : 0}px`);
    });
    cascade.classList.remove("vc-measuring");
    cascade.classList.add("vc-cascade--measured");

    let second = 0;
    let fallback = 0;
    const reveal = () => {
      if (second === -1) return;
      second = -1;
      window.clearTimeout(fallback);
      setRevealed(true);
    };
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(reveal);
    });
    // Safety net for hidden tabs where animation frames are paused.
    fallback = window.setTimeout(reveal, 180);
    return () => {
      cancelAnimationFrame(first);
      if (second > 0) cancelAnimationFrame(second);
      window.clearTimeout(fallback);
    };
  }, []);

  // Endless title scramble with short, almost readable bursts.
  useEffect(() => {
    if (reduced) {
      setTitle(TITLE);
      return;
    }
    let burstStart = 0;
    let nextBurst = performance.now() + 1600 + Math.random() * 1200;
    const id = window.setInterval(() => {
      const now = performance.now();
      if (!burstStart && now >= nextBurst) burstStart = now;
      if (burstStart) {
        const t = now - burstStart;
        if (t < 360) {
          const lock = Math.min(
            TITLE.length - 1,
            Math.floor(TITLE.length * (0.25 + 0.75 * (t / 360)))
          );
          setTitle(scrambleString(TITLE, { lock }));
        } else if (t < 560) {
          setTitle(scrambleString(TITLE, { lock: TITLE.length - 1 }));
        } else {
          burstStart = 0;
          nextBurst = now + 2200 + Math.random() * 1600;
          setTitle(scrambleString(TITLE));
        }
      } else {
        setTitle(scrambleString(TITLE));
      }
    }, 70);
    return () => window.clearInterval(id);
  }, [reduced]);

  // ERROR. -> ERROR.. -> ERROR... -> ERROR.. -> ERROR.
  useEffect(() => {
    if (reduced) {
      setDots(1);
      return;
    }
    const cycle = [1, 2, 3, 2];
    let i = 0;
    const id = window.setInterval(() => {
      i = (i + 1) % cycle.length;
      setDots(cycle[i]);
    }, 420);
    return () => window.clearInterval(id);
  }, [reduced]);

  // Per-row progress cycles. Each row grows to its own random mark, flashes
  // ACCESS DENIED, holds for a second, then resets.
  useEffect(() => {
    if (reduced) {
      rowsRef.current.forEach((r) => {
        r.p = 0;
        r.denied = false;
        r.flash = false;
        r.holdUntil = 0;
      });
      setRows(rowsRef.current.map(() => ({ p: 0, denied: false, flash: false })));
      return;
    }
    const id = window.setInterval(() => {
      const now = performance.now();
      let changed = false;
      rowsRef.current.forEach((r) => {
        if (r.holdUntil) {
          if (now >= r.holdUntil) {
            r.holdUntil = 0;
            r.p = 0;
            r.denied = false;
            r.flash = false;
            r.target = 60 + Math.random() * 37;
            r.speed = 0.35 + Math.random() * 0.85;
            changed = true;
          } else if (r.flash && now >= r.flashUntil) {
            r.flash = false;
            changed = true;
          }
          return;
        }
        r.p = Math.min(r.target, r.p + r.speed);
        changed = true;
        if (r.p >= r.target) {
          r.denied = true;
          r.flash = true;
          r.flashUntil = now + 380;
          r.holdUntil = now + 1000;
        }
      });
      if (changed) {
        setRows(rowsRef.current.map((r) => ({ p: r.p, denied: r.denied, flash: r.flash })));
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [reduced]);

  const glitchTimers = useRef(new Map());
  const hitTimers = useRef(new Map());
  const toastTimer = useRef(0);
  const lastPhrase = useRef(-1);

  useEffect(
    () => () => {
      glitchTimers.current.forEach((stop) => stop());
      glitchTimers.current.clear();
      hitTimers.current.forEach((id) => window.clearTimeout(id));
      hitTimers.current.clear();
      window.clearTimeout(toastTimer.current);
    },
    []
  );

  const startGlitch = (index) => {
    if (reduced || glitchTimers.current.has(index)) return;
    const tick = () =>
      setPlates((prev) => {
        const next = [...prev];
        next[index] = scrambleString("VOGUE", { lock: 0 });
        return next;
      });
    tick();
    const interval = window.setInterval(tick, 50);
    const timeout = window.setTimeout(() => {
      window.clearInterval(interval);
      setPlates((prev) => {
        const next = [...prev];
        next[index] = null;
        return next;
      });
      glitchTimers.current.delete(index);
    }, 300);
    glitchTimers.current.set(index, () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    });
  };

  const handleRowClick = (index) => {
    setHits((prev) => {
      const next = [...prev];
      next[index] = true;
      return next;
    });
    const prevTimeout = hitTimers.current.get(index);
    if (prevTimeout) window.clearTimeout(prevTimeout);
    hitTimers.current.set(
      index,
      window.setTimeout(() => {
        setHits((prev) => {
          const next = [...prev];
          next[index] = false;
          return next;
        });
        hitTimers.current.delete(index);
      }, 340)
    );

    const candidates = PHRASES.map((_, i) => i).filter((i) => i !== lastPhrase.current);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    lastPhrase.current = pick;
    setToast({ text: PHRASES[pick], id: Date.now() });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2000);
  };

  const cascadeItems = [2, 1, 0].map((i) => (
    <div
      key={i}
      className={`vc-cascade-item vc-cascade-item--${i === 0 ? "front" : i === 1 ? "mid" : "back"}${i === 0 ? " vc-cascade-item--main" : ""}`}
      style={{
        left: `${i * 23}%`,
        top: `${i * 14}%`,
        zIndex: 3 - i,
        "--vc-d": `${i * 14}px`,
        "--vc-ci": i === 2 ? 0 : i,
        "--vc-lift": i === 0 ? "0px" : i === 1 ? "-25px" : "-52px",
      }}
    >
      <div className="vc-cascade-media dcd-cover-media">
        <div className="dcd-cover" aria-hidden="true">
          <span className="dcd-cross">
            <img src={CROSS_IMAGE} alt="" draggable="false" />
          </span>
        </div>
        <div className={`dcd-noise dcd-noise--${i}`} aria-hidden="true">
          <span className="dcd-noise-band" />
          <span className="dcd-noise-band dcd-noise-band--b" />
        </div>
        {i === 0 ? (
          <div className="dcd-stamp" aria-hidden="true">FORBIDDEN</div>
        ) : null}
      </div>
    </div>
  ));

  return (
    <div className="vc-root vc-root--islands vc-decoding-root">
      <article
        className={`vc-album vc-reveal vc-rise vc-decoding${revealed ? " is-revealed" : ""}`}
        aria-label="ERROR — засекреченный альбом"
      >
        <div className="vc-cover">
          <p
            className={`vc-album-index${revealed ? " is-index-revealed" : ""}`}
            aria-hidden="true"
            style={{ "--vc-index-delay": "1.2s", "--vc-index-duration": "0.5s", "--vc-index-stagger": "0.035s" }}
          >
            ERROR{".".repeat(dots)}
          </p>
          <div className="vc-cascade dcd-cascade" ref={cascadeRef}>
            {cascadeItems}
          </div>
        </div>
        <div>
          <p className="vc-kicker vc-album-meta dcd-meta" aria-label={META}>
            {Array.from(META).map((ch, i) => (
              <span key={i} className="dcd-meta-char" style={{ "--i": i }} aria-hidden="true">
                {ch === " " ? "\u00A0" : ch}
              </span>
            ))}
          </p>
          <h3 className="vc-h dcd-title" aria-label={TITLE}>
            {title}
          </h3>
          <div className="vc-list">
            {rows.map((row, i) => (
              <button
                key={i}
                type="button"
                className={`vc-row dcd-row${row.denied ? " is-denied" : ""}${row.flash ? " is-flash" : ""}${hits[i] ? " is-hit" : ""}`}
                style={{ "--vc-ri": i, "--plate-w": `${PLATE_WIDTHS[i]}%` }}
                onClick={() => handleRowClick(i)}
                onMouseEnter={() => startGlitch(i)}
                aria-label={`Секретный трек ${String(i + 1).padStart(2, "0")}`}
              >
                <span className="vc-idx dcd-idx">{String(i + 1).padStart(2, "0")}</span>
                <span className="dcd-thumb" aria-hidden="true">
                  <span className="dcd-cross">
                    <img src={CROSS_IMAGE} alt="" draggable="false" />
                  </span>
                </span>
                <span className="dcd-row-meta">
                  <span className={`dcd-plate${plates[i] !== null ? " is-glitching" : ""}`} aria-hidden="true">
                    {plates[i] ?? ""}
                  </span>
                  <span className="dcd-progress" aria-hidden="true">
                    <span className="dcd-progress-fill" style={{ width: `${row.p}%` }} />
                  </span>
                  <span className="dcd-sub" aria-hidden="true">VOGUE <span className="dcd-blocks">████</span></span>
                </span>
                <span className="vc-duration dcd-access">{row.denied ? "ACCESS DENIED" : "?:??"}</span>
              </button>
            ))}
          </div>
        </div>
      </article>
      {toast ? (
        <div key={toast.id} className="dcd-toast" role="status">
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
