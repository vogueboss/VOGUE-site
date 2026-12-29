import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { flattenQueue, getCatalog } from "../data/catalog.js";
import { VOGUE_BIO } from "../data/bio.js";
import { formatTime, padIndex } from "../utils/media.js";
import TelegramIcon from "./TelegramIcon.jsx";
import {
  MIN_QUERY_LENGTH,
  formatTimecode,
  getPhrasePattern,
  normalizeLyricsText,
  searchLyrics,
} from "../utils/lyricsSearch.js";

function normalizeText(value) {
  return value.toLocaleLowerCase("ru").replace(/[ё]/g, "е");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&");
}

function HighlightedLine({ text, query }) {
  const source = getPhrasePattern(query);
  if (!source) return text;
  const pattern = new RegExp(`(${source})`, "giu");
  const parts = text.split(pattern);
  if (parts.length < 2) return text;
  return parts.map((part, index) =>
    index % 2 === 1 ? <mark key={`${part}-${index}`} className="lyrics-mark">{part}</mark> : part,
  );
}

function LyricsResultCard({ result, query, onPlay }) {
  const { entry, time, snippet } = result;
  const hasTime = Number.isFinite(time);
  const meta = `${entry.releaseType === "album" ? "Альбом" : "Сингл"}${entry.year ? ` · ${entry.year}` : ""}`;
  const play = () => onPlay(entry, hasTime ? time : 0);
  return (
    <article
      className="lyrics-card"
      role="button"
      tabIndex={0}
      onClick={play}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          play();
        }
      }}
      aria-label={`${hasTime ? `Слушать с ${formatTimecode(time)}: ` : "Слушать: "}${entry.title}`}
    >
      <div className="lyrics-card-head">
        <span className="lyrics-card-title">{entry.title}</span>
        {hasTime ? (
          <button
            type="button"
            className="lyrics-time-chip"
            onClick={(event) => {
              event.stopPropagation();
              onPlay(entry, time);
            }}
            aria-label={`Слушать с ${formatTimecode(time)}`}
          >
            <span className="lyrics-time-icon" aria-hidden="true" />
            {formatTimecode(time)}
          </button>
        ) : null}
      </div>
      <span className="lyrics-card-meta">{meta}</span>
      <div className="lyrics-card-snippet">
        {snippet.map((line, index) => (
          <p key={index}><HighlightedLine text={line.text} query={query} /></p>
        ))}
      </div>
    </article>
  );
}

function BestTrackRow({ index, track, selected, playing, onPlay }) {
  const hasDuration = Number.isFinite(track.duration) && track.duration > 0;
  return (
    <button
      type="button"
      className={`best-row${selected ? " is-selected" : ""}${playing ? " is-playing" : ""}`}
      onClick={onPlay}
      aria-label={playing ? `Пауза: ${track.title}` : `Слушать: ${track.title}`}
    >
      <span className="best-row-index" aria-hidden="true">
        <span className="best-row-num">{padIndex(index + 1)}</span>
        <span className="best-row-play"><span className="best-icon-play" /></span>
        <span className="best-eq">
          {[0, 0.18, 0.36, 0.12].map((delay, i) => (
            <span key={i} style={{ animationDelay: `${delay}s` }} />
          ))}
        </span>
      </span>
      <img
        className="best-row-cover"
        src={track.cover || "/covers/av1.webp"}
        alt=""
        loading="lazy"
        onError={(event) => {
          const img = event.currentTarget;
          if (!img.dataset.fallback) {
            img.dataset.fallback = "1";
            img.src = "/covers/av1.webp";
          }
        }}
      />
      <span className="best-row-meta">
        <span className="best-row-title">{track.title}</span>
        <span className="best-row-artist">{track.artist || "VOGUE"}</span>
      </span>
      <span className="best-row-duration">{hasDuration ? formatTime(track.duration) : "–:––"}</span>
    </button>
  );
}

export default function VogueNavigator({ open, onOpenChange, crossRef }) {
  const [openSection, setOpenSection] = useState(null);
  const [lyricsIndex, setLyricsIndex] = useState([]);
  const [bestIndex, setBestIndex] = useState([]);
  const [bestLoading, setBestLoading] = useState(false);
  const [bestRendered, setBestRendered] = useState(false);
  const indexesRequestedRef = useRef(false);
  const [lyricsInput, setLyricsInput] = useState("");
  const [lyricsResults, setLyricsResults] = useState(null);
  const [lyricsQuery, setLyricsQuery] = useState("");
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [lyricsError, setLyricsError] = useState("");
  const [sectionHeights, setSectionHeights] = useState({ bio: 0, best: 0, lyrics: 0 });
  const panelRef = useRef(null);
  const sectionsRef = useRef(null);
  const lyricsInputRef = useRef(null);
  const contentRefs = useRef({});
  const { currentTrack, isPlaying, playFromQueue, playTrackAt, toggle } = usePlayer();
  const catalogQueue = useMemo(() => flattenQueue(getCatalog()), []);
  const bestTracks = useMemo(() => {
    const catalog = getCatalog();
    const defaultCover = catalog.covers?.artwork || "/covers/av1.webp";
    return bestIndex.map((item) => {
      const normalizedTitle = normalizeText(item.title || "");
      const catalogTrack = catalogQueue.find((track) => normalizeText(track.title || "") === normalizedTitle);
      return {
        ...(catalogTrack || { id: item.id, src: item.src }),
        title: item.title || catalogTrack?.title || "",
        artist: item.artist || catalogTrack?.artist || "VOGUE",
        cover: catalogTrack?.cover || defaultCover,
      };
    });
  }, [bestIndex, catalogQueue]);

  useEffect(() => {
    if (!open) return;
    if (indexesRequestedRef.current) return;
    indexesRequestedRef.current = true;
    let cancelled = false;
    Promise.all([
      fetch("/music/lyrics-index.json").then((response) => response.ok ? response.json() : []),
      fetch("/music/best-index.json").then((response) => response.ok ? response.json() : []),
    ])
      .then(([lyrics, best]) => {
        if (cancelled) return;
        setLyricsIndex(lyrics);
        setBestIndex(best);
      })
      .catch(() => {
        if (cancelled) return;
        indexesRequestedRef.current = false;
        setLyricsIndex([]);
        setBestIndex([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    // Block clicks on the content area while the modal is open: the click only closes it.
    const handleContentClick = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (panelRef.current?.contains(target)) return;
      if (
        target.closest(
          ".site-header, .stem-player, .navigator-curtain"
        )
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      onOpenChange(false);
    };
    document.addEventListener("click", handleContentClick, true);
    return () => document.removeEventListener("click", handleContentClick, true);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onOpenChange]);

  useLayoutEffect(() => {
    const next = { bio: 0, best: 0, lyrics: 0 };
    if (openSection) {
      const el = contentRefs.current[openSection];
      const inner = el ? el.querySelector(".section-inner") : null;
      if (el) next[openSection] = inner ? inner.scrollHeight : el.scrollHeight;
    }
    setSectionHeights(next);
    const handleResize = () => {
      if (openSection) {
        const el = contentRefs.current[openSection];
        const inner = el ? el.querySelector(".section-inner") : null;
        if (el) setSectionHeights((prev) => ({ ...prev, [openSection]: inner ? inner.scrollHeight : el.scrollHeight }));
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [openSection, lyricsResults, bestIndex]);

  const loadBest = async () => {
    setBestLoading(true);
    try {
      const response = await fetch("/music/best-index.json");
      const data = response.ok ? await response.json() : [];
      setBestIndex(data);
    } catch {
      setBestIndex([]);
    } finally {
      setBestLoading(false);
    }
  };

  const toggleSection = (id) => {
    if (openSection === id) {
      setOpenSection(null);
      return;
    }
    if (id === "best") {
      setBestRendered(true);
      if (bestIndex.length === 0 && !bestLoading) loadBest();
    }
    setOpenSection(id);
  };

  useLayoutEffect(() => {
    if (!openSection) return;
    if (sectionsRef.current) sectionsRef.current.scrollTop = 0;
  }, [openSection]);

  const playBestAt = (index) => {
    if (bestTracks.length === 0) return;
    if (currentTrack?.id === bestTracks[index]?.id) {
      toggle();
      return;
    }
    playFromQueue(bestTracks, index);
  };

  const playAllBest = () => {
    if (bestTracks.length === 0) {
      if (!bestLoading) loadBest();
      return;
    }
    playFromQueue(bestTracks, 0);
  };

  const playLyricsResult = (entry, seconds = 0) => {
    const title = normalizeText(entry.title || "");
    const candidates = catalogQueue.filter((track) => normalizeText(track.title || "") === title);
    const catalogTrack = candidates.find((track) => track.year === entry.year) || candidates[0];
    if (!catalogTrack) return;
    playTrackAt(catalogTrack.id, seconds);
  };

  useEffect(() => {
    const query = lyricsInput.trim();
    if (!query) {
      setLyricsResults(null);
      setLyricsQuery("");
      setLyricsError("");
      setLyricsLoading(false);
      return;
    }
    setLyricsQuery(query);
    if (normalizeLyricsText(query).length < MIN_QUERY_LENGTH) {
      setLyricsResults(null);
      setLyricsError(`Введите минимум ${MIN_QUERY_LENGTH} символа`);
      setLyricsLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLyricsLoading(true);
      setLyricsError("");
      try {
        let index = lyricsIndex;
        if (index.length === 0) {
          const response = await fetch("/music/lyrics-index.json");
          index = response.ok ? await response.json() : [];
          if (!cancelled) setLyricsIndex(index);
        }
        if (cancelled) return;
        setLyricsResults(searchLyrics(index, query) || []);
      } catch {
        if (!cancelled) {
          setLyricsError("Ошибка поиска.");
          setLyricsResults(null);
        }
      } finally {
        if (!cancelled) setLyricsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lyricsInput]);

  const isOpen = (id) => openSection === id;

  const [closing, setClosing] = useState(false);
  const [geometry, setGeometry] = useState(null);
  const [slit, setSlit] = useState(null);
  const closeTimerRef = useRef(null);
  const wasOpenRef = useRef(false);

  const measureGeometry = useCallback(() => {
    const cross = crossRef?.current;
    if (!cross) return;
    const rect = cross.getBoundingClientRect();
    if (rect.width <= 0) return;
    const width = rect.width;
    // Desktop (>= 1200): the fixed-px geometry offsets follow the same linear
    // scale as the CSS (1 at the 2560 reference, 1 below 1200). The measured
    // cross/header/player rects are already proportional.
    const k = window.innerWidth >= 1200 ? window.innerWidth / 2560 : 1;
    const header = document.querySelector(".site-header");
    let right = 28 * k;
    let headerBottom = 0;
    if (header) {
      const headerRect = header.getBoundingClientRect();
      headerBottom = headerRect.bottom;
      const paddingRight = parseFloat(getComputedStyle(header).paddingRight) || 0;
      right = Math.max(12 * k, window.innerWidth - (headerRect.right - paddingRight));
    }
    const players = [".stem-player"]
      .map((selector) => document.querySelector(selector))
      .filter((el) => el && el.getClientRects().length > 0 && getComputedStyle(el).display !== "none");
    const playerTop = players.length
      ? Math.min(...players.map((el) => el.getBoundingClientRect().top))
      : window.innerHeight;
    const crossBottom = rect.top + width * 1.2865;
    const top = Math.max(headerBottom + 8 * k, crossBottom + 10 * k);
    setGeometry({
      top,
      right,
      lineLeft: rect.left + width * 0.4952,
      // On mobile the panel must stop above the bottom player bar; desktop
      // keeps the original 12px gap.
      maxHeight: Math.max(window.innerWidth < 1200 ? 120 : 180 * k, playerTop - top - (window.innerWidth < 1200 ? 40 : 12) * k),
      overlayTop: headerBottom,
      overlayHeight: Math.max(0, playerTop - headerBottom),
    });
  }, [crossRef]);

  useLayoutEffect(() => {
    measureGeometry();
    document.fonts?.ready?.then(measureGeometry).catch(() => {});
    window.addEventListener("resize", measureGeometry);
    const cross = crossRef?.current;
    let observer;
    if (cross && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measureGeometry);
      observer.observe(cross);
    }
    return () => {
      window.removeEventListener("resize", measureGeometry);
      observer?.disconnect();
    };
  }, [measureGeometry, crossRef, open]);

  // Curtain axis: distances from the cross bar center to the panel's left and right edges.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const cross = crossRef?.current;
    if (!panel || !cross) return;
    const crossRect = cross.getBoundingClientRect();
    if (crossRect.width <= 0) return;
    const panelRect = panel.getBoundingClientRect();
    if (panelRect.width <= 0) return;
    const lineX = crossRect.left + crossRect.width * 0.4952;
    const left = Math.min(Math.max(0, lineX - panelRect.left), panelRect.width);
    const right = Math.max(0, panelRect.width - left);
    setSlit((prev) => {
      if (prev && Math.abs(prev.left - left) < 0.5 && Math.abs(prev.right - right) < 0.5) return prev;
      return { left, right };
    });
  }, [geometry, crossRef, open]);

  useLayoutEffect(() => {
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
    if (open) {
      setClosing(false);
      wasOpenRef.current = true;
      measureGeometry();
      panelRef.current?.focus({ preventScroll: true });
      return;
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      setClosing(true);
      closeTimerRef.current = window.setTimeout(() => {
        setClosing(false);
        closeTimerRef.current = null;
      }, 480);
      crossRef?.current?.focus({ preventScroll: true });
    }
  }, [open, crossRef, measureGeometry]);

  useEffect(() => () => window.clearTimeout(closeTimerRef.current), []);

  const curtainStyle = geometry
    ? {
        "--nav-top": `${geometry.top}px`,
        "--nav-right": `${geometry.right}px`,
        "--nav-maxh": `${geometry.maxHeight}px`,
        "--nav-overlay-top": `${geometry.overlayTop}px`,
        "--nav-overlay-height": `${geometry.overlayHeight}px`,
        ...(slit
          ? { "--nav-slit-l": `${slit.left}px`, "--nav-slit-r": `${slit.right}px` }
          : {}),
      }
    : undefined;

  return (
    <div className={`navigator-curtain${open ? " is-open" : ""}${closing ? " is-closing" : ""}`} style={curtainStyle}>
      <div className="navigator-backdrop" aria-hidden="true" />

      <aside ref={panelRef} tabIndex={-1} className={`navigator-panel${openSection === "bio" ? " navigator-panel--fade" : ""}`} aria-label="VOGUE NAVIGATOR" aria-hidden={!open}>
        <button type="button" className="navigator-close" onClick={() => onOpenChange(false)} aria-label="Закрыть навигатор">×</button>

        <div className="navigator-greeting">
          <p>LOST? GOOD.</p>
          <a
            className="section-play-all navigator-telegram"
            href="https://t.me/+G-9EVyTLlGo0NWMy"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Telegram-канал"
          >
            <TelegramIcon className="navigator-telegram-icon" />
            <span className="navigator-telegram-label">I'm CEO, bitch</span>
          </a>
        </div>

        <div className="navigator-divider" />

        <div className="navigator-sections" ref={sectionsRef}>
          <button
            type="button"
            className={`section-toggle${isOpen("bio") ? " is-open" : ""}`}
            onClick={() => toggleSection("bio")}
            aria-expanded={isOpen("bio")}
          >
            Биография VOGUE
            <svg className={`section-chevron${isOpen("bio") ? " is-open" : ""}`} viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2 4 L6 8 L10 4" />
            </svg>
          </button>
          <div className={`section-panel${isOpen("bio") ? " is-open" : ""}`}>
            <div className="section-content" ref={(el) => { if (el) contentRefs.current.bio = el; }} style={{ height: `${sectionHeights.bio}px` }}>
              <div className="section-inner section-inner--bio">
                <div className="bio-timeline">
                  {VOGUE_BIO.map((item, index) => (
                    <div className="bio-item" key={index}>
                      <p className="bio-item-title">{item.title}</p>
                      <p className="bio-item-text">{item.text}</p>
                      {index === VOGUE_BIO.length - 1 ? (
                        <p className="bio-slogan">MAKE MUSIC MATTER</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className={`section-head${isOpen("best") ? " is-open" : ""}`}>
            <button
              type="button"
              className="section-head-title"
              onClick={() => toggleSection("best")}
              aria-expanded={isOpen("best")}
            >
              Лучшие треки
            </button>
            <button
              type="button"
              className="section-play-all"
              onClick={playAllBest}
              disabled={bestTracks.length === 0}
              aria-label="Слушать всё: лучшие треки"
            >
              <span className="section-play-all-icon" aria-hidden="true" />
              Слушать всё
            </button>
            <button
              type="button"
              className="section-head-chevron"
              onClick={() => toggleSection("best")}
              aria-label={isOpen("best") ? "Свернуть лучшие треки" : "Раскрыть лучшие треки"}
            >
              <svg className={`section-chevron${isOpen("best") ? " is-open" : ""}`} viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2 4 L6 8 L10 4" />
              </svg>
            </button>
          </div>
          <div className={`section-panel${isOpen("best") ? " is-open" : ""}`}>
            <div className="section-content" ref={(el) => { if (el) contentRefs.current.best = el; }} style={{ height: `${sectionHeights.best}px` }}>
              <div className="section-inner">
                {!bestRendered ? (
                  <p className="section-status">Загрузка…</p>
                ) : bestLoading ? (
                  <p className="section-status">Загрузка…</p>
                ) : bestTracks.length === 0 ? (
                  <p className="section-status">Папка лучших треков пока пустая.</p>
                ) : (
                  <div className="best-list">
                    {bestTracks.map((track, index) => (
                      <BestTrackRow
                        key={`${track.id}-${index}`}
                        index={index}
                        track={track}
                        selected={currentTrack?.id === track.id}
                        playing={currentTrack?.id === track.id && isPlaying}
                        onPlay={() => playBestAt(index)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`section-toggle${isOpen("lyrics") ? " is-open" : ""}`}
            onClick={() => toggleSection("lyrics")}
            aria-expanded={isOpen("lyrics")}
          >
            Поиск по тексту
            <svg className={`section-chevron${isOpen("lyrics") ? " is-open" : ""}`} viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2 4 L6 8 L10 4" />
            </svg>
          </button>
          <div className={`section-panel${isOpen("lyrics") ? " is-open" : ""}`}>
            <div className="section-content" ref={(el) => { if (el) contentRefs.current.lyrics = el; }} style={{ height: `${sectionHeights.lyrics}px` }}>
              <div className="section-inner">
                <div className="lyrics-form">
                  <svg className="lyrics-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="m16 16 4.5 4.5" />
                  </svg>
                  <input
                    ref={lyricsInputRef}
                    type="search"
                    value={lyricsInput}
                    onChange={(event) => setLyricsInput(event.target.value)}
                    placeholder="Строчка из песни, фраза..."
                    aria-label="Поиск по тексту песен"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  {lyricsInput ? (
                    <button
                      type="button"
                      className="lyrics-clear"
                      onClick={() => {
                        setLyricsInput("");
                        lyricsInputRef.current?.focus();
                      }}
                      aria-label="Очистить поиск"
                    >
                      ×
                    </button>
                  ) : null}
                </div>

                {lyricsLoading ? (
                  <p className="section-status">Поиск…</p>
                ) : null}
                {lyricsError ? (
                  <p className="section-status">{lyricsError}</p>
                ) : null}
                {lyricsResults ? (
                  lyricsResults.length === 0 ? (
                    <div className="lyrics-empty">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="11" cy="11" r="6.5" />
                        <path d="m16 16 4.5 4.5" />
                      </svg>
                      <p>По такому запросу строчек не нашлось.</p>
                    </div>
                  ) : (
                    <>
                      <div className="lyrics-results-bar">
                        <span className="lyrics-badge">Найдено: {lyricsResults.length}</span>
                      </div>
                      <div className="lyrics-results">
                        {lyricsResults.map((result) => (
                          <LyricsResultCard
                            key={result.entry.id}
                            result={result}
                            query={lyricsQuery}
                            onPlay={playLyricsResult}
                          />
                        ))}
                      </div>
                    </>
                  )
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
