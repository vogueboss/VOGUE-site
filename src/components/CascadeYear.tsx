import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDuration } from "../hooks/useDurations.js";
import { formatTime } from "../utils/media.js";

export type Track = { title: string; artist: string | null; src?: string; id?: string };
export type Album = { title: string; cover?: string; tracks: Track[] };
export type YearEntry = { year: number; albums: Album[]; singles: (Track & { cover?: string })[] };

type PlayState = { current: string | null; isPlaying: boolean; toggle: (id: string, t: Track) => void };

const pad = (n: number) => String(n).padStart(2, "0");

function albumMeta(album: Album, year: number) {
  const releaseType = ((album.tracks[0] as Track & { releaseType?: string })?.releaseType ?? "album").toUpperCase();
  return `${releaseType} · ${year} · ${album.tracks.length} TRACKS`;
}

function SafeImage({
  src,
  alt,
  className,
  style,
  fallback,
}: {
  src?: string;
  alt: string;
  className?: string;
  style?: Record<string, string | number>;
  fallback: string;
}) {
  const [imageSrc, setImageSrc] = useState(src || fallback);

  useEffect(() => {
    setImageSrc(src || fallback);
  }, [src, fallback]);

  return (
    <img
      src={imageSrc}
      alt={alt}
      className={className}
      style={style}
      decoding="async"
      onError={() => setImageSrc(fallback)}
    />
  );
}

function Eq() {
  return (
    <span className="vc-eq" aria-hidden="true">
      {[0, 0.2, 0.4].map((d) => <span key={d} style={{ animationDelay: `${d}s` }} />)}
    </span>
  );
}

function Row({ id, idx, t, play, thumb, fallback, divider, animIndex }: { id: string; idx: number; t: Track & { cover?: string }; play: PlayState; thumb?: string; fallback: string; divider?: boolean; animIndex: number }) {
  const currentId = t.id ?? id;
  const resolvedCurrent = play.current ?? null;
  const selected = resolvedCurrent === currentId;
  const showPause = selected && play.isPlaying;
  const duration = useDuration(t.src);

  return (
    <button
      type="button"
      onClick={() => play.toggle(currentId, t)}
      className={`vc-row ${selected ? "is-selected" : ""} ${showPause ? "is-playing" : ""} ${divider ? "vc-row--divider" : ""}`}
      style={{ ["--vc-ri" as string]: animIndex }}
    >
                  <span className={`vc-idx-wrap${showPause ? " is-playing" : ""}`}>
        <span className="vc-idx">{pad(idx)}</span>
        {showPause ? <Eq /> : null}
        {thumb ? null : (
          <span
            className="vc-row-play"
            aria-hidden="true"
            onClick={(e) => {
              e.stopPropagation();
              play.toggle(currentId, t);
            }}
          >
            {showPause ? <span className="vc-icon-pause" /> : <span className="vc-icon-play" />}
          </span>
        )}
      </span>
      {thumb ? (
        <span className="vc-thumb-wrap">
          <span
            className="vc-row-play"
            aria-hidden="true"
            onClick={(e) => {
              e.stopPropagation();
              play.toggle(currentId, t);
            }}
          >
            {showPause ? <span className="vc-icon-pause" /> : <span className="vc-icon-play" />}
          </span>
          <SafeImage src={thumb} alt="" className="vc-thumb" fallback={fallback} />
        </span>
      ) : null}
      <span className="vc-meta">
        <span className="vc-title">{t.title}</span>
        {t.artist ? <span className="vc-artist">{t.artist}</span> : null}
      </span>
      <span className="vc-duration">{duration ? formatTime(duration) : "–:––"}</span>
    </button>
  );
}

function CascadeCover({
  src,
  alt,
  fallback,
  compactLayout = false,
}: {
  src: string;
  alt: string;
  fallback: string;
  compactLayout?: boolean;
}) {
  const cascadeRef = useRef<HTMLDivElement>(null);

  // Measure the offset from every cover to the middle cover at rest. The
  // curtain animation stacks the covers on the middle one with translate(),
  // so the offset must be known in pixels for the current layout (desktop
  // cascade and the mobile layouts place the covers differently).
  useLayoutEffect(() => {
    const cascade = cascadeRef.current;
    if (!cascade) return;
    const items = Array.from(cascade.querySelectorAll<HTMLElement>(".vc-cascade-item"));
    if (items.length === 0) return;

    const measure = () => {
      // Once the cascade has been revealed, its covers are already in their
      // final (spread) positions and the stacked offsets (--vc-sx/--vc-sy)
      // are no longer needed. Re-measuring would toggle `vc-measuring`
      // (animation: none), which restarts vc-cover-spread on resize/fullscreen.
      if (cascade.closest(".vc-reveal")?.classList.contains("is-revealed")) return;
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
      if (valid) cascade.classList.add("vc-cascade--measured");
      else cascade.classList.remove("vc-cascade--measured");
    };

    // Re-measure as soon as any cover image finishes loading, so the stacked
    // offsets are up to date before the reveal runs (ResizeObserver alone is async).
    const imgs = Array.from(cascade.querySelectorAll<HTMLImageElement>(".vc-cascade-img"));
    const onImgLoad = () => measure();
    imgs.forEach((img) => {
      img.addEventListener("load", onImgLoad);
      img.addEventListener("error", onImgLoad);
    });

    measure();
    imgs.forEach((img) => {
      if (img.complete) {
        requestAnimationFrame(measure);
        if (typeof img.decode === "function") {
          img.decode().then(() => requestAnimationFrame(measure)).catch(() => {});
        }
      }
    });
    const safetyTimer = window.setTimeout(() => {
      if (!cascade.classList.contains("vc-cascade--measured")) {
        cascade.classList.add("vc-cascade--measured");
      }
    }, 500);
    const ro = new ResizeObserver(measure);
    ro.observe(cascade);
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(safetyTimer);
      imgs.forEach((img) => {
        img.removeEventListener("load", onImgLoad);
        img.removeEventListener("error", onImgLoad);
      });
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [src, compactLayout]);

  const images = [2, 1, 0].map((i) => (
    <div
      key={i}
      className={`vc-cascade-item vc-cascade-item--${i === 0 ? "front" : i === 1 ? "mid" : "back"}${i === 0 ? " vc-cascade-item--main" : ""}`}
      style={{ left: `${i * 23}%`, top: `${i * 14}%`, zIndex: 3 - i, ["--vc-d" as string]: `${i * 14}px`, ["--vc-ci" as string]: i === 2 ? 0 : i, ["--vc-lift" as string]: i === 0 ? "0px" : i === 1 ? "-25px" : "-52px" }}
    >
      <div className="vc-cascade-media">
        <SafeImage
          src={src}
          alt={i === 0 ? alt : ""}
          className={`vc-cascade-img${i === 0 ? " vc-cascade-img--main" : ""}`}
          fallback={fallback}
        />
      </div>
    </div>
  ));

  return (
    <div className="vc-cascade" ref={cascadeRef}>
      {compactLayout ? <div className="vc-cascade-frame">{images}</div> : images}
    </div>
  );
}

function AnimatedTitle({ title }: { title: string }) {
  let letterIndex = 0;
  const words = title.split(" ");
  return (
    <>
      {words.map((word, wi) => (
        <Fragment key={`${word}-${wi}`}>
          {wi > 0 ? " " : null}
          <span className="vc-word">
            {Array.from(word).map((ch, ci) => {
              const idx = letterIndex++;
              return (
                <span key={ci} className="vc-letter" style={{ ["--vc-li" as string]: idx }}>
                  {ch}
                </span>
              );
            })}
          </span>
        </Fragment>
      ))}
    </>
  );
}

export function CascadeYear({
  entry,
  fallbackCover,
  onPlay,
  activeId,
  isPlaying = false,
}: {
  entry: YearEntry;
  fallbackCover: string;
  onPlay?: (t: Track | null) => void;
  activeId?: string | null;
  isPlaying?: boolean;
}) {
  const [current, setCurrent] = useState<string | null>(activeId ?? null);
  const hasAlbums = entry.albums.length > 0;
  const is2026 = entry.year === 2026;
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeId !== undefined) setCurrent(activeId ?? null);
  }, [activeId]);

  // The cascade covers are absolutely positioned and can reach below the album
  // grid. Extend each island so its bottom sits 32px below the lowest visible
  // element (cover or track list), whatever the cover aspect ratio or width.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const update = () => {
      // On desktop the fixed-px bottom gap constants follow the same linear
      // scale as the rest of the 2K layout (1 at 2560, 1 below 1200).
      const k = window.innerWidth >= 1200 ? window.innerWidth / 2560 : 1;
      root.querySelectorAll<HTMLElement>(".vc-album, .vc-singles-wrap").forEach((island) => {
        const isSingles = island.classList.contains("vc-singles-wrap");
        // Measure everything relative to the island top.
        const islandTop = island.getBoundingClientRect().top;

        // Albums may have a cascade whose covers can extend below the track list.
        const cascade = isSingles ? null : island.querySelector<HTMLElement>(".vc-cascade");
        const cascadeRect = cascade?.getBoundingClientRect();

        let coverBottom = -Infinity;
        if (!isSingles) {
          island.querySelectorAll<HTMLElement>(".vc-cascade-img").forEach((img) => {
            let bottom = img.getBoundingClientRect().bottom - islandTop;
            // Desktop: measure the layout bottom of the cover without CSS
            // transforms. getBoundingClientRect() during the reveal/curtain
            // reflects the stacked/partly-spread state, so the album island was
            // under-padded and the covers slid below it during the animation.
            // offsetTop/offsetHeight give the stable layout geometry before
            // transform, independent of the measurement moment.
            if (window.innerWidth >= 1200 && cascade && cascadeRect) {
              let offset = 0;
              let node: HTMLElement | null = img;
              while (node && node !== cascade) {
                offset += node.offsetTop;
                node = node.offsetParent as HTMLElement | null;
              }
              if (node === cascade) bottom = cascadeRect.top - islandTop + offset + img.offsetHeight;
            }
            let ancestor: HTMLElement | null = img.parentElement;
            while (ancestor && ancestor !== island) {
              if (getComputedStyle(ancestor).overflowY !== "visible") {
                bottom = Math.min(bottom, ancestor.getBoundingClientRect().bottom - islandTop);
              }
              ancestor = ancestor.parentElement;
            }
            coverBottom = Math.max(coverBottom, bottom);
          });
          if (!Number.isFinite(coverBottom)) coverBottom = 0;

          if (cascade && cascadeRect) {
            const trim = Math.max(0, cascadeRect.bottom - islandTop - coverBottom);
            const nextMargin = trim > 0.01 ? `${-trim}px` : "";
            if (cascade.style.marginBottom !== nextMargin) cascade.style.marginBottom = nextMargin;
          }
        } else {
          coverBottom = 0;
        }

        let flowBottom = -Infinity;
        const rows = island.querySelectorAll<HTMLElement>(".vc-row");
        if (rows.length > 0) {
          rows.forEach((row) => {
            flowBottom = Math.max(flowBottom, row.getBoundingClientRect().bottom - islandTop);
          });
        } else {
          island.querySelectorAll<HTMLElement>(".vc-album-index, .vc-h, .vc-kicker, .vc-heading").forEach((el) => {
            flowBottom = Math.max(flowBottom, el.getBoundingClientRect().bottom - islandTop);
          });
        }
        if (!Number.isFinite(flowBottom)) flowBottom = 0;

        // Tablet/phone one-column layouts: a cascade whose covers overflow its
        // own box (e.g. the 2026 TRAUMATIZED frame) must not paint over the
        // album meta line. Measure the real gap and push the meta down so it
        // matches the other albums (systemic, not album-specific).
        if (!isSingles && window.innerWidth < 901) {
          const metaEl = island.querySelector<HTMLElement>(".vc-album-meta");
          if (metaEl) {
            const targetGap = 32 * k;
            for (let pass = 0; pass < 4; pass++) {
              const metaTop = metaEl.getBoundingClientRect().top - islandTop;
              const currentGap = metaTop - coverBottom;
              const delta = targetGap - currentGap;
              if (Math.abs(delta) <= 0.5) break;
              const currentMargin = parseFloat(getComputedStyle(metaEl).marginTop) || 0;
              metaEl.style.marginTop = `${Math.max(0, currentMargin + delta)}px`;
              void metaEl.offsetHeight;
            }
          }
        }

        const lowest = Math.max(flowBottom, coverBottom);
        const currentPadding = parseFloat(getComputedStyle(island).paddingBottom) || 0;
        const contentBoxBottom = island.getBoundingClientRect().bottom - islandTop - currentPadding;

        // Per-album visual corrections (cover extending below the track list).
        let bottomTrim = 0;
        if (!isSingles) {
          if (island.classList.contains("vc-album--business-class")) bottomTrim = 30 * k;
          if (island.classList.contains("vc-album--season-1-already-goat")) bottomTrim = -20 * k;
          if (island.classList.contains("vc-album--worst-day")) bottomTrim = -20 * k;
          if (island.classList.contains("vc-album--zlo")) bottomTrim = -20 * k;
        }

        // Current intended gap (before the 50px minimum) for this island type.
        const baseGap = isSingles ? 23.58 * k : (32 * k - bottomTrim);

        let firstOffset = 0;
        if (island.parentElement?.firstElementChild === island) {
          const page = island.closest<HTMLElement>(".year-page");
          if (page) firstOffset = parseFloat(getComputedStyle(page).paddingTop) || 0;
        }

        // Apply the 50px minimum to the final gap, preserving any larger value.
        const minBaseGap = 50 * k - firstOffset;
        const effectiveGap = Math.max(baseGap, minBaseGap);

        const nextPadding0 = Math.max(0, lowest + effectiveGap - contentBoxBottom);
        const nextPadding = nextPadding0 + firstOffset;
        const next = `${Math.round(nextPadding * 1000) / 1000}px`;
        if (island.style.paddingBottom !== next) island.style.paddingBottom = next;
      });
    };

    let rafId = 0;
    const throttledUpdate = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        update();
      });
    };
    update();
    const imgs = Array.from(root.querySelectorAll<HTMLImageElement>("img"));
    const onImg = () => throttledUpdate();
    imgs.forEach((img) => {
      img.addEventListener("load", onImg);
      img.addEventListener("error", onImg);
    });
    const safety = window.setTimeout(() => throttledUpdate(), 3000);
    const observer = new ResizeObserver(throttledUpdate);
    observer.observe(root);
    root.querySelectorAll(".vc-cascade-img, .vc-row").forEach((el) => observer.observe(el));
    window.addEventListener("resize", throttledUpdate);
    const mainEl = root.closest("main");
    const onScroll = () => throttledUpdate();
    window.addEventListener("scroll", onScroll, { passive: true });
    if (mainEl) mainEl.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(safety);
      imgs.forEach((img) => {
        img.removeEventListener("load", onImg);
        img.removeEventListener("error", onImg);
      });
      observer.disconnect();
      window.removeEventListener("resize", throttledUpdate);
      window.removeEventListener("scroll", onScroll);
      if (mainEl) mainEl.removeEventListener("scroll", onScroll);
    };
  }, [entry]);

    // Curtain reveal: run once per album / singles block when it enters the
  // viewport. Blocks already visible on load wait for the first painted frame.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const blocks = Array.from(root.querySelectorAll<HTMLElement>(".vc-album, .vc-singles-wrap"));
    if (blocks.length === 0) return;

    // On the 2026 page the Singles block may already be on screen together with
    // the Traumatized album. In that case its reveal is tied to the album's
    // reveal (see below) instead of running on its own accelerated schedule.
    const singlesBlock = is2026 ? root.querySelector<HTMLElement>(".vc-singles-wrap") : null;
    const desktopReveal =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(min-width: 1200px)").matches;
    const singlesInitiallyVisible =
      !!singlesBlock &&
      (() => {
        const r = singlesBlock.getBoundingClientRect();
        const visible = Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0));
        const ratio = r.height > 0 ? visible / r.height : 0;
        return ratio > 0 && (!desktopReveal || ratio >= 0.28);
      })();

    blocks.forEach((block) => {
      block.classList.remove("is-revealed");
      block.querySelectorAll<HTMLElement>(".vc-album-index").forEach((index) => index.classList.remove("is-index-revealed"));
    });

    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    const cleanups: Array<() => void> = [];

    // The album number is timed so its last letter finishes together with the
    // cover cascade: delay = cover end - numbering duration. The per-letter
    // stagger is preserved; if numbering would be longer than the covers it
    // starts with them and its duration is shortened to fit.
    const prepareIndexTiming = (album: HTMLElement) => {
      const index = album.querySelector<HTMLElement>(".vc-album-index");
      if (!index || cancelled) return;
      const parseTimes = (value: string) =>
        value.split(",").map((part) => {
          const trimmed = part.trim();
          const num = parseFloat(trimmed);
          if (!Number.isFinite(num)) return 0;
          return trimmed.endsWith("ms") ? num : num * 1000;
        });
      // Only the side covers (first and third) determine the sync point;
      // the middle cover finishes later and must not affect numbering.
      const coverEndMs = Array.from(album.querySelectorAll<HTMLElement>(".vc-cascade-item--front, .vc-cascade-item--back")).reduce((max, el) => {
        const style = getComputedStyle(el);
        const names = style.animationName.split(",").map((n) => n.trim());
        const delays = parseTimes(style.animationDelay);
        const durations = parseTimes(style.animationDuration);
        names.forEach((name, i) => {
          if (name !== "vc-cover-clip" && name !== "vc-cover-spread") return;
          const end = (delays[i] ?? 0) + (durations[i] ?? 0);
          if (end > max) max = end;
        });
        return max;
      }, 0);
      const letterCount = Math.max(1, index.querySelectorAll(".vc-letter").length);
      const staggerMs = 35;
      const numberingDurationMs = 900;
      const totalNumberingMs = numberingDurationMs + (letterCount - 1) * staggerMs;
            let baseDelayMs = coverEndMs - totalNumberingMs;
      let durationMs = numberingDurationMs;
      if (baseDelayMs < 0) {
        baseDelayMs = 0;
        durationMs = Math.max(0, coverEndMs - (letterCount - 1) * staggerMs);
      }
      // Compensate for the measured browser delay of the cover cascade so the
      // numbering finishes together with the side covers (~2054 ms).
      baseDelayMs += 348;

      index.style.setProperty("--vc-index-delay", `${baseDelayMs}ms`);
      index.style.setProperty("--vc-index-duration", `${durationMs}ms`);
      index.style.setProperty("--vc-index-stagger", `${staggerMs}ms`);
      index.classList.add("is-index-revealed");
    };

    const revealBlock = (block: HTMLElement) => {
      if (cancelled) return;
      block.classList.add("is-revealed");
      if (block.classList.contains("vc-album")) prepareIndexTiming(block);

      // Gate the extra hover cascade until the curtain has finished AND the
      // pointer has left the whole cascade area. This prevents the hover from
      // firing automatically when the cursor is still over a cover.
      if (!reduceMotion) {
        const cascades = Array.from(block.querySelectorAll<HTMLElement>(".vc-cascade"));
        cascades.forEach((cascade) => {
          const items = Array.from(cascade.querySelectorAll<HTMLElement>(".vc-cascade-item"));
          cascade.classList.add("hover-locked");

          let animationDone = false;

          // Unlock only after the curtain has finished AND the pointer is no
          // longer over the whole cascade. The actual hover state is checked
          // directly (instead of a tracked flag), so a missed mouseleave can
          // never leave the lock stuck.
          const tryUnlock = () => {
            if (!animationDone) return;
            if (cascade.matches(":hover")) return;
            cascade.classList.remove("hover-locked");
          };

          // Safety net for cases where the pointer leaves without a matching
          // event (fast moves, scroll, tab switches): re-evaluate on any
          // pointer movement / scroll.
          const onWindowActivity = () => {
            if (!cascade.classList.contains("hover-locked")) return;
            tryUnlock();
          };
          window.addEventListener("pointermove", onWindowActivity);
          window.addEventListener("scroll", onWindowActivity, true);

          // Leave detection: the moment the pointer actually leaves the cascade
          // area we can drop the lock (provided the curtain has finished).
          const onLeave = () => {
            if (!animationDone) return;
            cascade.classList.remove("hover-locked");
          };
          cascade.addEventListener("pointerleave", onLeave);
          cascade.addEventListener("mouseleave", onLeave);

          // Safety net for environments where the expected leave event is not
          // delivered (tab switches, window blur, fast moves).
          const onWindowBlur = () => {
            if (!cascade.classList.contains("hover-locked")) return;
            tryUnlock();
          };
          window.addEventListener("blur", onWindowBlur);
          document.addEventListener("visibilitychange", onWindowBlur);

          let onEnd: ((event: AnimationEvent) => void) | undefined;
          if (items.length > 0) {
            let remaining = items.length;
            onEnd = (event: AnimationEvent) => {
              if (event.animationName !== "vc-cover-spread") return;
              const item = event.target as HTMLElement;
              item.removeEventListener("animationend", onEnd);
              remaining -= 1;
              if (remaining <= 0) {
                animationDone = true;
                tryUnlock();
              }
            };
            items.forEach((item) => item.addEventListener("animationend", onEnd));
          } else {
            animationDone = true;
            tryUnlock();
          }

          cleanups.push(() => {
            window.removeEventListener("pointermove", onWindowActivity);
            window.removeEventListener("scroll", onWindowActivity, true);
            cascade.removeEventListener("pointerleave", onLeave);
            cascade.removeEventListener("mouseleave", onLeave);
            window.removeEventListener("blur", onWindowBlur);
            document.removeEventListener("visibilitychange", onWindowBlur);
            if (items.length > 0 && onEnd) items.forEach((item) => item.removeEventListener("animationend", onEnd));
          });
        });
      }
    };

    if (reduceMotion || typeof IntersectionObserver === "undefined") {
      blocks.forEach((block) => {
        block.classList.add("is-revealed");
        if (block.classList.contains("vc-album")) {
          requestAnimationFrame(() => prepareIndexTiming(block));
        }
      });
      return;
    }

    // Wait until the album's cover images are loaded and decoded before
    // revealing, so the cascade's initial (stacked) state is measured and
    // painted before the animation starts, and no image decode happens mid-flight.
    // Accepts a single element or a list, so the 2026 album and its Singles
    // block can be revealed in the same frame.
    const revealWhenReady = (target: HTMLElement | HTMLElement[]) => {
      if (cancelled) return;
      const els = Array.isArray(target) ? target : [target];
      const imgs = els.flatMap((el) => Array.from(el.querySelectorAll<HTMLImageElement>(".vc-cascade-img")));
      const pending = imgs.filter((img) => !(img.complete && img.naturalWidth > 0));
      const start = () => {
        Promise.all(
          imgs.map((img) => (typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve()))
        ).then(() => {
          if (cancelled) return;
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              if (cancelled) return;
              els.forEach((el) => revealBlock(el));
            });
          });
        });
      };
      if (pending.length === 0) {
        start();
        return;
      }
      let remaining = pending.length;
      const onLoad = () => {
        if (cancelled) return;
        remaining -= 1;
        if (remaining <= 0) {
          pending.forEach((img) => img.removeEventListener("load", onLoad));
          pending.forEach((img) => img.removeEventListener("error", onLoad));
          start();
        }
      };
      pending.forEach((img) => {
        img.addEventListener("load", onLoad, { once: true });
        img.addEventListener("error", onLoad, { once: true });
      });
      // Safety net: never wait forever if an image fails to load.
      window.setTimeout(() => {
        if (cancelled) return;
        pending.forEach((img) => img.removeEventListener("load", onLoad));
        pending.forEach((img) => img.removeEventListener("error", onLoad));
        start();
      }, 3000);
    };

    let singlesCoRevealed = false;
    const scrollRoot = window.innerWidth < 1200 ? (rootRef.current?.closest("main") || null) : null;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          observer.unobserve(el);
          // On 2026, when the Traumatized album and Singles are both on screen
          // from the start, reveal them in the same frame so their animations
          // stay synchronised.
          if (
            is2026 &&
            singlesInitiallyVisible &&
            !singlesCoRevealed &&
            el.classList.contains("vc-album") &&
            singlesBlock
          ) {
            singlesCoRevealed = true;
            observer.unobserve(singlesBlock);
            revealWhenReady([el, singlesBlock]);
          } else {
            revealWhenReady(el);
          }
        });
      },
      { root: scrollRoot, threshold: desktopReveal ? 0.28 : 0 }
    );

    blocks.forEach((block) => {
      if (is2026 && singlesInitiallyVisible && block === singlesBlock) return;
      observer.observe(block);
    });

    // On mobile the page scrolls inside `main`, which IntersectionObserver does
    // not reliably report; reveal blocks from a scroll listener instead.
    if (window.innerWidth < 1200) {
      const mainEl = rootRef.current?.closest("main");
      const tryRevealOnScroll = () => {
        if (cancelled) return;
        blocks.forEach((block) => {
          if (block.classList.contains("is-revealed")) return;
          const r = block.getBoundingClientRect();
          const container = mainEl ? mainEl.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
          const visible = Math.max(0, Math.min(r.bottom, container.bottom) - Math.max(r.top, container.top));
          // Reveal when the block has entered or been scrolled past (not only when
          // currently visible), so instant jumps do not skip intermediate blocks.
          // Reveal when the block is not entirely below the visible area: this
          // covers blocks currently visible and blocks already scrolled past.
          if (r.top >= container.bottom) return;
          observer.unobserve(block);
          revealWhenReady(block);
        });
      };
      if (mainEl) mainEl.addEventListener("scroll", tryRevealOnScroll, { passive: true });
      window.addEventListener("scroll", tryRevealOnScroll, { passive: true });
      // Initial check.
      requestAnimationFrame(tryRevealOnScroll);
      cleanups.push(() => {
        if (mainEl) mainEl.removeEventListener("scroll", tryRevealOnScroll);
        window.removeEventListener("scroll", tryRevealOnScroll);
      });
    }

    return () => {
      cancelled = true;
      observer.disconnect();
      cleanups.forEach((fn) => fn());
    };
  }, [entry]);

  const play: PlayState = {
    current: activeId ?? current,
    isPlaying,
    toggle: (id, t) => {
      const next = (activeId ?? current) === id ? null : id;
      setCurrent(next);
      onPlay?.(next ? t : null);
    },
  };

  const singlesColumns = (() => {
    if (entry.singles.length === 0) return [];
    const splitIndex = Math.ceil(entry.singles.length / 2);
    return [entry.singles.slice(0, splitIndex), entry.singles.slice(splitIndex)];
  })();

  return (
    <div className="vc-root vc-root--islands" ref={rootRef}>
      {hasAlbums ? (
        <>
          {entry.albums.map((a, ai) => (
            <Fragment key={a.title}>
            <article
              className={`vc-album vc-reveal vc-rise${entry.year === 2026 && a.title === "TRAUMATIZED" ? " vc-album--traumatized-2026" : ""}${a.title === "The Worst Day" ? " vc-album--worst-day" : ""}${a.title === "ZLO" ? " vc-album--zlo" : ""}${a.title === "BUSINESS CLASS" ? " vc-album--business-class" : ""}${a.title === "SEASON 1: ALREADY GOAT" ? " vc-album--season-1-already-goat" : ""}${a.title === "From Ghetto to Ghetto" ? " vc-album--from-ghetto-to-ghetto" : ""}`}
              style={{ animationDelay: `${ai * 0.08}s` }}
            >
              <div className="vc-cover">
                <p className="vc-album-index">
                  <AnimatedTitle title={`#${pad(ai + 1)} / ALBUM`} />
                </p>
                <CascadeCover
                  src={a.cover ?? fallbackCover}
                  alt={a.title}
                  fallback={fallbackCover}
                  compactLayout={entry.year === 2026 && a.title === "TRAUMATIZED"}
                />
              </div>
              <div>
                <p className="vc-kicker vc-album-meta">{albumMeta(a, entry.year)}</p>
                <h3 className="vc-h">
                  <AnimatedTitle title={a.title} />
                </h3>
                <div className="vc-list">
                  {a.tracks.map((t, i) => (
                    <Row
                      key={`${a.title}-${i}`}
                      id={`${a.title}-${i}`}
                      idx={i + 1}
                      animIndex={i}
                      t={t}
                      play={play}
                      fallback={fallbackCover}
                    />
                  ))}
                </div>
              </div>
            </article>
            {ai < entry.albums.length - 1 || entry.singles.length > 0 ? (
              <div className="vc-separator" aria-hidden="true" />
            ) : null}
            </Fragment>
          ))}
        </>
      ) : null}

      {entry.singles.length > 0 && (
        <section className={`vc-singles-wrap vc-reveal vc-rise${is2026 ? " vc-singles-sync" : ""}`}>
          <div className="vc-section-heading vc-section-heading--singles">
            <h2 className="vc-heading">
              <AnimatedTitle title="#SINGL3S" />
            </h2>
          </div>

          <div className="vc-singles-grid">
            {singlesColumns.map((column, columnIndex) => (
              <div key={`single-col-${columnIndex}`} className="vc-singles-list">
                {column.map((t, i) => (
                  <Row
                    key={`s-${columnIndex}-${i}`}
                    id={`s-${columnIndex}-${i}`}
                    idx={columnIndex * Math.ceil(entry.singles.length / 2) + i + 1}
                    animIndex={columnIndex * Math.ceil(entry.singles.length / 2) + i}
                    t={t}
                    play={play}
                    thumb={t.cover ?? fallbackCover}
                    fallback={fallbackCover}
                    divider={entry.year === 2026 && t.title === "Matrix"}
                  />
                ))}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
