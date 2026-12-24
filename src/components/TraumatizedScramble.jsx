import { useEffect, useLayoutEffect, useRef } from "react";

const WORD = "Traumatized";
const LETTERS = Array.from(WORD);
const GLYPHS = Array.from("ABCDEFGHKMNRSTWXZabdeghkmnqrstwxyz§&%$#@");
const APPEAR_STEP = 40;
const FIX_BASE = 400;
const FIX_STEP = 60;
const RANDOM_STEP = 45;
const TOTAL_MS = FIX_BASE + (LETTERS.length - 1) * FIX_STEP;
const INITIAL_DELAY_MS = 500;

// Prevents the same intro start token from launching the initial scramble twice,
// e.g. under React StrictMode double mount or a repeated effect run.
let processedInitialStartToken = 0;
const ALBUM_HREF = "#/2026";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function canHover() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover)").matches
  );
}

function randomGlyph(previous) {
  if (GLYPHS.length === 0) return "";
  let index = Math.floor(Math.random() * GLYPHS.length);
  let glyph = GLYPHS[index];
  if (glyph === previous) glyph = GLYPHS[(index + 1) % GLYPHS.length];
  return glyph;
}

export default function TraumatizedScramble({ startToken = 0, startDelay = 500 }) {
  const linkRef = useRef(null);
  const letterRefs = useRef([]);
  const reducedRef = useRef(prefersReducedMotion());
  const isAnimatingRef = useRef(false);
  const visibleRef = useRef(false);
  const rafRef = useRef(0);
  const repeatTimerRef = useRef(0);
  const delayRef = useRef(0);
  const startDelayRef = useRef(startDelay);
  const lastStartTokenRef = useRef(0);
  const startTimeRef = useRef(0);
  const nextRandomRef = useRef(RANDOM_STEP);
  const modeRef = useRef("initial");
  const appearedRef = useRef(LETTERS.map(() => false));
  const fixedRef = useRef(LETTERS.map(() => false));

  const cancelLoop = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  };

  const clearDelay = () => {
    if (delayRef.current) {
      clearTimeout(delayRef.current);
      delayRef.current = 0;
    }
  };

  const clearRepeatTimer = () => {
    if (repeatTimerRef.current) {
      clearTimeout(repeatTimerRef.current);
      repeatTimerRef.current = 0;
    }
  };

  // Measure the real glyph advance widths and spread one continuous gradient
  // across the whole word. Runs after fonts are ready and again on resize.
  const measureLetters = () => {
    const spans = letterRefs.current;
    if (!spans.length || !spans[0]) return;

    const computed = window.getComputedStyle(spans[0]);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.font = `${computed.fontStyle} ${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`;

    const widths = LETTERS.map((letter) => ctx.measureText(letter).width);
    const total = widths.reduce((sum, width) => sum + width, 0);

    let offset = 0;
    spans.forEach((span, index) => {
      if (!span) return;
      const width = widths[index];
      span.style.width = `${width.toFixed(3)}px`;
      span.style.backgroundSize = `${total.toFixed(3)}px 100%`;
      span.style.backgroundPosition = `${(-offset).toFixed(3)}px 0`;
      offset += width;
    });
  };

  const showFinalWord = () => {
    const spans = letterRefs.current;
    spans.forEach((span, index) => {
      if (!span) return;
      span.textContent = LETTERS[index];
      span.style.transition = "none";
      span.style.opacity = "1";
    });
    visibleRef.current = true;
    isAnimatingRef.current = false;
    linkRef.current?.classList.remove("trauma-scramble--hidden");
  };

  const runFrame = (now) => {
    if (!isAnimatingRef.current) {
      rafRef.current = 0;
      return;
    }

    const elapsed = now - startTimeRef.current;
    const spans = letterRefs.current;
    const isHoverMode = modeRef.current === "hover";
    const randomTick = elapsed >= nextRandomRef.current;
    if (randomTick) nextRandomRef.current += RANDOM_STEP;

    let allFixed = true;

    for (let i = 0; i < LETTERS.length; i++) {
      const span = spans[i];
      if (!span) continue;
      const fixAt = FIX_BASE + i * FIX_STEP;

      if (elapsed >= fixAt) {
        if (!fixedRef.current[i]) {
          fixedRef.current[i] = true;
          appearedRef.current[i] = true;
          span.textContent = LETTERS[i];
          span.style.transition = "opacity 0.3s";
          span.style.opacity = "1";
        }
        continue;
      }

      allFixed = false;
      const appearAt = isHoverMode ? 0 : i * APPEAR_STEP;

      if (elapsed >= appearAt) {
        if (!appearedRef.current[i]) {
          appearedRef.current[i] = true;
          span.textContent = randomGlyph(span.textContent);
          span.style.transition = "none";
          span.style.opacity = "0.55";
        } else if (randomTick) {
          span.textContent = randomGlyph(span.textContent);
        }
      }
    }

    if (allFixed || elapsed >= TOTAL_MS) {
      for (let i = 0; i < LETTERS.length; i++) {
        const span = spans[i];
        if (span && !fixedRef.current[i]) {
          fixedRef.current[i] = true;
          span.textContent = LETTERS[i];
          span.style.transition = "opacity 0.3s";
          span.style.opacity = "1";
        }
      }
      isAnimatingRef.current = false;
      rafRef.current = 0;
      visibleRef.current = true;
      linkRef.current?.classList.remove("trauma-scramble--hidden");

      // Repeat the initial scramble 5s after the previous one finishes.
      if (modeRef.current === "initial" && !reducedRef.current && !document.hidden) {
        clearRepeatTimer();
        repeatTimerRef.current = window.setTimeout(() => {
          repeatTimerRef.current = 0;
          if (reducedRef.current || document.hidden || isAnimatingRef.current) return;
          measureLetters();
          startScramble("initial");
        }, 5000);
      }
      return;
    }

    rafRef.current = requestAnimationFrame(runFrame);
  };

  const startScramble = (mode) => {
    const spans = letterRefs.current;
    modeRef.current = mode;
    appearedRef.current = LETTERS.map(() => mode === "hover");
    fixedRef.current = LETTERS.map(() => false);
    nextRandomRef.current = RANDOM_STEP;

    spans.forEach((span, index) => {
      if (!span) return;
      span.style.transition = "none";
      if (mode === "initial") {
        span.textContent = LETTERS[index];
        span.style.opacity = "0";
      } else {
        span.textContent = randomGlyph(LETTERS[index]);
        span.style.opacity = "0.55";
      }
    });

    if (mode === "hover") {
      // Commit the visible 0.55 state without a fade, then enable the
      // opacity transition for the fixation steps.
      if (linkRef.current) void linkRef.current.offsetWidth;
      spans.forEach((span) => {
        if (span) span.style.transition = "opacity 0.3s";
      });
    }

    visibleRef.current = true;
    isAnimatingRef.current = true;
    linkRef.current?.classList.remove("trauma-scramble--hidden");
    startTimeRef.current = performance.now();
    cancelLoop();
    rafRef.current = requestAnimationFrame(runFrame);
  };

  useEffect(() => {
    startDelayRef.current = startDelay;
  }, [startDelay]);

  const handleMouseEnter = () => {
    if (reducedRef.current) return;
    if (isAnimatingRef.current) return;
    if (!visibleRef.current) return;
    if (!canHover()) return;

    isAnimatingRef.current = true;
    measureLetters();
    startScramble("hover");
  };

  useLayoutEffect(() => {
    measureLetters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    const reduceQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const onResize = () => measureLetters();
    let resizeObserver = null;
    const picture = linkRef.current?.closest(".home-picture");
    if (picture && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => measureLetters());
      resizeObserver.observe(picture);
    }
    window.addEventListener("resize", onResize);

    const onFontsLoadingDone = () => {
      if (!cancelled) measureLetters();
    };
    document.fonts?.addEventListener?.("loadingdone", onFontsLoadingDone);
    document.fonts?.ready?.then?.(() => {
      if (!cancelled) measureLetters();
    });

    const beginInitial = async () => {
      try {
        const first = letterRefs.current[0];
        const fontSize = first ? window.getComputedStyle(first).fontSize : "16px";
        if (document.fonts && typeof document.fonts.load === "function") {
          try {
            await document.fonts.load(`${fontSize} "UnifrakturMaguntia"`, WORD);
          } catch {
            // If the font request fails, fall back to the document fonts state.
          }
        }
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch {
        // Keep going with the fallback font.
      }
      if (cancelled) return;
      measureLetters();
      if (cancelled) return;

      delayRef.current = window.setTimeout(() => {
        delayRef.current = 0;
        if (cancelled || reducedRef.current) return;
        measureLetters();
        startScramble("initial");
      }, INITIAL_DELAY_MS);
    };

    const onReduceChange = () => {
      reducedRef.current = !!(reduceQuery && reduceQuery.matches);
      if (reducedRef.current) {
        clearDelay();
        clearRepeatTimer();
        cancelLoop();
        showFinalWord();
      }
    };

    if (reduceQuery && typeof reduceQuery.addEventListener === "function") {
      reduceQuery.addEventListener("change", onReduceChange);
    }

    reducedRef.current = !!(reduceQuery && reduceQuery.matches);

    if (reducedRef.current) {
      cancelLoop();
      clearDelay();
      showFinalWord();
    } else {
      // The initial scramble is started by the parent intro timeline. Keep the
      // word hidden until that moment.
      visibleRef.current = false;
      linkRef.current?.classList.add("trauma-scramble--hidden");
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearRepeatTimer();
        cancelLoop();
        isAnimatingRef.current = false;
        showFinalWord();
      } else if (!reducedRef.current) {
        clearRepeatTimer();
        repeatTimerRef.current = window.setTimeout(() => {
          repeatTimerRef.current = 0;
          if (reducedRef.current || document.hidden || isAnimatingRef.current) return;
          measureLetters();
          startScramble("initial");
        }, 5000);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      clearDelay();
      clearRepeatTimer();
      cancelLoop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", onResize);
      document.fonts?.removeEventListener?.("loadingdone", onFontsLoadingDone);
      if (resizeObserver) resizeObserver.disconnect();
      if (reduceQuery && typeof reduceQuery.removeEventListener === "function") {
        reduceQuery.removeEventListener("change", onReduceChange);
      }
      isAnimatingRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {

    if (!startToken || lastStartTokenRef.current === startToken) return;
    lastStartTokenRef.current = startToken;

    if (reducedRef.current) {
      showFinalWord();
      return;
    }

    let cancelled = false;
    isAnimatingRef.current = true;
    visibleRef.current = false;
    linkRef.current?.classList.add("trauma-scramble--hidden");

    const begin = async () => {
      try {
        const first = letterRefs.current[0];
        const fontSize = first ? window.getComputedStyle(first).fontSize : "16px";
        if (document.fonts && typeof document.fonts.load === "function") {
          try {
            await document.fonts.load(`${fontSize} "UnifrakturMaguntia"`, WORD);
          } catch {
            // If the font request fails, fall back to the document fonts state.
          }
        }
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch {
        // Keep going with the fallback font.
      }
      if (cancelled) return;
      measureLetters();
      if (cancelled) return;

      delayRef.current = window.setTimeout(() => {
        delayRef.current = 0;
        if (cancelled || reducedRef.current) return;
        if (processedInitialStartToken === startToken) return;
        processedInitialStartToken = startToken;
        measureLetters();
        startScramble("initial");
      }, startDelayRef.current);
    };

    begin();

    return () => {

      cancelled = true;
      clearDelay();
      clearRepeatTimer();
      cancelLoop();
      isAnimatingRef.current = false;
    };
  }, [startToken]);

  return (
    <a
      ref={linkRef}
      href={ALBUM_HREF}
      aria-label="Traumatized"
      className={`trauma-scramble${reducedRef.current ? "" : " trauma-scramble--hidden"}`}
      onMouseEnter={handleMouseEnter}
    >
      {LETTERS.map((letter, index) => (
        <span
          key={`${letter}-${index}`}
          ref={(element) => {
            letterRefs.current[index] = element;
          }}
          className="trauma-scramble__letter"
          aria-hidden="true"
        >
          {letter}
        </span>
      ))}
    </a>
  );
}
