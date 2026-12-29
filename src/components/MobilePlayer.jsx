import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PLAYBACK_SPEEDS, formatSpeed, formatTime } from "../utils/media.js";
import { parseLyricsLines } from "../utils/lyricsSearch.js";

// The mobile panel shows plain lines. LRC time tags are markup, not text.
function lyricsDisplayText(text) {
  const raw = String(text || "");
  if (!/^\s*\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]/m.test(raw)) return raw;
  return parseLyricsLines(raw).map((line) => line.text).join("\n");
}

const RING_RADIUS = 25;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6.5" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none" />
      <rect x="13.9" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function PrevIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4.5" width="3.2" height="15" rx="1.2" fill="currentColor" stroke="none" />
      <path d="M21 4.5v15L9 12z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 4.5v15l12-7.5z" fill="currentColor" stroke="none" />
      <rect x="17.8" y="4.5" width="3.2" height="15" rx="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ShuffleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5m4 4 2 2" />
    </svg>
  );
}

function RepeatAllIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />
    </svg>
  );
}

function RepeatOneIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />
      <text x="12" y="14.8" textAnchor="middle">1</text>
    </svg>
  );
}

function LyricsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 4.5h14v15H5zM8 8h8M8 11.5h8M8 15h5" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function SpeedIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 18a8.5 8.5 0 1 1 15 0" />
      <path d="m12 14 4-5" />
      <circle cx="12" cy="14" r="1.25" />
      <path d="M7 17h.01M17 17h.01" />
    </svg>
  );
}

export default function MobilePlayer({
  covers,
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  playbackRate,
  isFullscreenOpen,
  error,
  shuffleEnabled,
  repeatMode,
  hasNext,
  hasPrev,
  toggle,
  next,
  prev,
  toggleShuffle,
  cycleRepeat,
  setPlaybackRate,
  onSeek,
  openExpanded,
  closePlayerView,
  isLyricsOpen,
  toggleLyrics,
  lyrics,
  lyricsScrollRef,
  manualLyricsScroll,
  pauseLyricsAutoScroll,
  returnLyricsToCurrentTime,
  handleLyricsKeyDown,
  panelOpen = true,
  onOpenPanel,
  onClosePanel,
}) {
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [fullscreenVisible, setFullscreenVisible] = useState(isFullscreenOpen);
  const [fullscreenClosing, setFullscreenClosing] = useState(false);
  const [fullscreenEntered, setFullscreenEntered] = useState(false);
  const fullscreenRef = useRef(null);
  const dragRef = useRef(null);
  const speedRef = useRef(null);
  const artworkRef = useRef(null);
  const tiltRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const artworkDraggingRef = useRef(false);
  const tiltRafRef = useRef(null);
  const artworkTouchRef = useRef(null);
  const artwork = currentTrack?.cover || covers.artwork;
  const [backdrop, setBackdrop] = useState({ current: artwork, previous: null, id: 0 });

  useEffect(() => {
    setBackdrop((previous) => (
      previous.current === artwork
        ? previous
        : { current: artwork, previous: previous.current, id: previous.id + 1 }
    ));
  }, [artwork]);
  const displayTitle = currentTrack?.title || "VOGUE";
  const displayArtist = currentTrack?.artist || (currentTrack ? null : "Выберите трек");
  const progress = duration > 0 ? Math.min(Math.max(currentTime / duration, 0), 1) : 0;
  const parsedLyrics = useMemo(
    () => (lyrics.status === "loaded" ? parseLyricsLines(lyrics.text) : []),
    [lyrics.status, lyrics.text],
  );
  const hasSyncedLyrics = useMemo(
    () => parsedLyrics.some((line) => Number.isFinite(line.time)),
    [parsedLyrics],
  );
  const activeLyricsIndex = useMemo(() => {
    if (!hasSyncedLyrics) return -1;
    let active = -1;
    for (let index = 0; index < parsedLyrics.length; index += 1) {
      const time = parsedLyrics[index].time;
      if (!Number.isFinite(time)) continue;
      if (time <= currentTime) active = index;
      else break;
    }
    return active;
  }, [parsedLyrics, hasSyncedLyrics, currentTime]);

  useEffect(() => {
    if (!isLyricsOpen || !hasSyncedLyrics || activeLyricsIndex < 0) return;
    const container = lyricsScrollRef.current;
    const line = container?.querySelector(`[data-lyrics-index="${activeLyricsIndex}"]`);
    if (!container || !line) return;
    const target = line.offsetTop - container.clientHeight / 2 + line.clientHeight / 2;
    container.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
  }, [activeLyricsIndex, isLyricsOpen, hasSyncedLyrics]);

  useEffect(() => {
    if (isLyricsOpen && lyricsScrollRef.current) lyricsScrollRef.current.scrollTop = 0;
  }, [isLyricsOpen, currentTrack?.id]);

  const repeatLabel = repeatMode === "one"
    ? "Повторять трек"
    : repeatMode === "all"
      ? "Повторять очередь"
      : "Повтор выключен";

  useEffect(() => {
    if (!speedMenuOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!speedRef.current?.contains(event.target)) {
        setSpeedMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("click", closeOnOutsideClick);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("click", closeOnOutsideClick);
    };
  }, [speedMenuOpen]);

  useEffect(() => {
    if (!isFullscreenOpen) setSpeedMenuOpen(false);
  }, [isFullscreenOpen]);

  const finishFullscreenClose = () => {
    setFullscreenClosing(false);
    setFullscreenVisible(false);
    setFullscreenEntered(false);
  };

  useEffect(() => {
    if (isFullscreenOpen) {
      setFullscreenVisible(true);
      setFullscreenClosing(false);
      return;
    }
    if (!fullscreenVisible || fullscreenClosing) return;
    setFullscreenClosing(true);
  }, [isFullscreenOpen, fullscreenVisible, fullscreenClosing]);

  useLayoutEffect(() => {
    if (!fullscreenVisible || !isFullscreenOpen || fullscreenClosing || fullscreenEntered) return;
    const el = fullscreenRef.current;
    if (!el) return;
    void el.offsetHeight;
    setFullscreenEntered(true);
  }, [fullscreenVisible, isFullscreenOpen, fullscreenClosing, fullscreenEntered]);

  useEffect(() => {
    if (!fullscreenClosing) return undefined;
    const el = fullscreenRef.current;
    if (el) {
      el.style.transition = "";
      el.style.transform = "";
    }
    const timer = window.setTimeout(finishFullscreenClose, 420);
    return () => {
      window.clearTimeout(timer);
    };
  }, [fullscreenClosing]);

  useEffect(() => {
    const el = fullscreenRef.current;
    if (!el || !fullscreenVisible || fullscreenClosing || !isFullscreenOpen) return undefined;

    let settleTimer = 0;

    const findScrollable = (node) => {
      let current = node;
      while (current && current !== el) {
        const overflowY = window.getComputedStyle(current).overflowY;
        if ((overflowY === "auto" || overflowY === "scroll") && current.scrollHeight > current.clientHeight + 1) {
          return current;
        }
        current = current.parentElement;
      }
      return el;
    };

    const snapBack = () => {
      el.style.transition = "transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)";
      el.style.transform = "";
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        if (el.isConnected) el.style.transition = "";
      }, 330);
    };

    const release = (cancelled) => {
      const drag = dragRef.current;
      dragRef.current = null;
      if (!drag || !drag.dragging) return;
      const threshold = Math.min(140, window.innerHeight * 0.18);
      const shouldClose = !cancelled && (
        drag.offset > threshold || (drag.velocity > 0.55 && drag.offset > 30)
      );
      if (shouldClose) {
        closePlayerView();
      } else {
        snapBack();
      }
    };

    const handleTouchStart = (event) => {
      if (event.touches.length !== 1) {
        if (dragRef.current?.dragging) release(true);
        dragRef.current = null;
        return;
      }
      const touch = event.touches[0];
      const scrollable = findScrollable(event.target);
      if (scrollable && scrollable.scrollTop > 0) {
        dragRef.current = null;
        return;
      }
      window.clearTimeout(settleTimer);
      dragRef.current = {
        id: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        lastY: touch.clientY,
        lastTime: event.timeStamp,
        velocity: 0,
        offset: 0,
        dragging: false,
      };
    };

    const handleTouchMove = (event) => {
      const drag = dragRef.current;
      if (!drag) return;
      const touch = Array.from(event.touches).find((item) => item.identifier === drag.id);
      if (!touch) return;
      const dx = touch.clientX - drag.startX;
      const dy = touch.clientY - drag.startY;
      if (!drag.dragging) {
        if (Math.abs(dx) > 8 && Math.abs(dx) >= Math.abs(dy)) {
          dragRef.current = null;
          return;
        }
        if (dy < -8) {
          dragRef.current = null;
          return;
        }
        if (dy <= 8) return;
        drag.dragging = true;
        el.style.transition = "none";
      }
      if (event.cancelable) event.preventDefault();
      const offset = Math.max(0, dy);
      drag.offset = offset;
      const dt = event.timeStamp - drag.lastTime;
      if (dt > 0) {
        const instant = (touch.clientY - drag.lastY) / dt;
        drag.velocity = drag.velocity * 0.7 + instant * 0.3;
        drag.lastY = touch.clientY;
        drag.lastTime = event.timeStamp;
      }
      el.style.transform = `translate3d(0, ${offset}px, 0)`;
    };

    const handleTouchEnd = () => release(false);
    const handleTouchCancel = () => release(true);

    el.addEventListener("touchstart", handleTouchStart);
    el.addEventListener("touchmove", handleTouchMove, { passive: false });
    el.addEventListener("touchend", handleTouchEnd);
    el.addEventListener("touchcancel", handleTouchCancel);
    return () => {
      window.clearTimeout(settleTimer);
      dragRef.current = null;
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
      el.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [fullscreenVisible, fullscreenClosing, isFullscreenOpen, closePlayerView]);

  const handleFullscreenTransitionEnd = (event) => {
    if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
    if (fullscreenClosing) finishFullscreenClose();
  };

  useEffect(() => {
    if (!fullscreenVisible || fullscreenClosing || !isFullscreenOpen) {
      if (artworkRef.current) artworkRef.current.style.transform = "";
      tiltRef.current = { x: 0, y: 0, targetX: 0, targetY: 0 };
      artworkDraggingRef.current = false;
      return undefined;
    }

    const animate = () => {
      const tilt = tiltRef.current;
      const easing = artworkDraggingRef.current ? 0.18 : 0.1;
      tilt.x += (tilt.targetX - tilt.x) * easing;
      tilt.y += (tilt.targetY - tilt.y) * easing;
      if (artworkRef.current) {
        const scale = artworkDraggingRef.current ? 1.03 : 1;
        artworkRef.current.style.transform =
          `perspective(1100px) rotateY(${tilt.x.toFixed(3)}deg) rotateX(${tilt.y.toFixed(3)}deg) scale(${scale})`;
      }
      tiltRafRef.current = window.requestAnimationFrame(animate);
    };
    tiltRafRef.current = window.requestAnimationFrame(animate);
    return () => {
      if (tiltRafRef.current) window.cancelAnimationFrame(tiltRafRef.current);
    };
  }, [fullscreenVisible, fullscreenClosing, isFullscreenOpen]);

  const handleArtworkTouchStart = (event) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    artworkTouchRef.current = {
      id: touch.identifier,
      startX: touch.clientX,
      startY: touch.clientY,
      moved: false,
    };
    event.stopPropagation();
  };

  const handleArtworkTouchMove = (event) => {
    const touchState = artworkTouchRef.current;
    if (!touchState) return;
    const touch = Array.from(event.touches).find((item) => item.identifier === touchState.id);
    if (!touch) return;
    if (Math.hypot(touch.clientX - touchState.startX, touch.clientY - touchState.startY) > 4) {
      touchState.moved = true;
    }
    if (!touchState.moved) return;
    event.preventDefault();
    event.stopPropagation();
    artworkDraggingRef.current = true;
    const xRatio = (touch.clientX / window.innerWidth - 0.5) * 2;
    const yRatio = (touch.clientY / window.innerHeight - 0.5) * 2;
    tiltRef.current.targetX = Math.max(-12, Math.min(12, xRatio * 12));
    tiltRef.current.targetY = Math.max(-12, Math.min(12, -yRatio * 12));
  };

  const handleArtworkTouchEnd = () => {
    artworkDraggingRef.current = false;
    tiltRef.current.targetX = 0;
    tiltRef.current.targetY = 0;
    artworkTouchRef.current = null;
  };

  return (
    <>
      {!panelOpen ? (
        <button
          type="button"
          className="player-tab"
          onClick={onOpenPanel}
          aria-label="Открыть плеер"
        >
          <span className="player-tab__line" aria-hidden="true" />
        </button>
      ) : null}

      <div
        className={`mplayer-bar${panelOpen ? "" : " is-collapsed"}`}
        role="region"
        aria-label="Плеер"
        aria-hidden={!panelOpen}
        inert={!panelOpen}
      >
        {panelOpen ? (
          <button
            type="button"
            className="player-sheet-handle"
            onClick={onClosePanel}
            aria-label="Свернуть плеер"
          >
            <span className="player-sheet-handle__line" aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="button"
          className="mplayer-bar-main"
          onClick={openExpanded}
          aria-label="Открыть плеер"
        >
          {artwork ? <img src={artwork} alt="" className="mplayer-thumb" /> : null}
          <span className="mplayer-bar-copy">
            <span className="mplayer-bar-title">{displayTitle}</span>
            {displayArtist ? <span className="mplayer-bar-artist">{displayArtist}</span> : null}
          </span>
        </button>
        <div className="mplayer-bar-play-wrap">
          <svg className="mplayer-progress-ring" viewBox="0 0 56 56" aria-hidden="true">
            <circle
              className="mplayer-progress-ring-track"
              cx="28"
              cy="28"
              r={RING_RADIUS}
            />
            <circle
              className="mplayer-progress-ring-value"
              cx="28"
              cy="28"
              r={RING_RADIUS}
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
            />
          </svg>
          <button
            type="button"
            className="mplayer-bar-play"
            onClick={toggle}
            aria-label={isPlaying ? "Пауза" : "Воспроизвести"}
          >
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
          </button>
        </div>
        {error ? <p className="mplayer-error">{error}</p> : null}
      </div>

      {fullscreenVisible ? (
        <div
          ref={fullscreenRef}
          className={`mplayer-fullscreen${fullscreenEntered && !fullscreenClosing ? " is-open" : ""}${fullscreenClosing ? " is-closing" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label="Плеер"
          onTransitionEnd={handleFullscreenTransitionEnd}
        >
          <div className="mplayer-backdrop" aria-hidden="true">
            {backdrop.previous ? (
              <div
                className="mplayer-backdrop-layer"
                style={{ backgroundImage: `url("${backdrop.previous}")` }}
              />
            ) : null}
            {backdrop.current ? (
              <div
                key={backdrop.id}
                className="mplayer-backdrop-layer is-current"
                style={{ backgroundImage: `url("${backdrop.current}")` }}
              />
            ) : null}
          </div>

          <div className="mplayer-top">
            <button
              type="button"
              className="mplayer-close"
              onClick={closePlayerView}
              aria-label="Свернуть плеер"
            >
              <ChevronDownIcon />
            </button>
          </div>

          <div className="mplayer-artwork-stage">
            <div className="mplayer-stage-frame">
              {artwork ? (
                <img
                  ref={artworkRef}
                  src={artwork}
                  alt=""
                  className={`mplayer-artwork${isLyricsOpen ? " is-hidden" : ""}`}
                  aria-hidden={isLyricsOpen}
                  draggable={false}
                  onDragStart={(event) => event.preventDefault()}
                  onTouchStart={handleArtworkTouchStart}
                  onTouchMove={handleArtworkTouchMove}
                  onTouchEnd={handleArtworkTouchEnd}
                  onTouchCancel={handleArtworkTouchEnd}
                />
              ) : null}
              <aside
                ref={lyricsScrollRef}
                className={`mplayer-stage-lyrics${isLyricsOpen ? " is-visible" : ""}`}
                role="region"
                aria-label="Текст песни"
                aria-hidden={!isLyricsOpen}
                tabIndex={isLyricsOpen ? 0 : -1}
                onWheel={pauseLyricsAutoScroll}
                onTouchMove={pauseLyricsAutoScroll}
                onKeyDown={handleLyricsKeyDown}
              >
                {lyrics.trackId !== currentTrack?.id || lyrics.status === "loading" ? (
                  <p>Загружаем текст…</p>
                ) : lyrics.status === "loaded" ? (
                  <>
                    <button
                      type="button"
                      className={`mplayer-lyrics-current${manualLyricsScroll ? " is-visible" : ""}`}
                      onClick={returnLyricsToCurrentTime}
                      aria-hidden={!manualLyricsScroll}
                      tabIndex={manualLyricsScroll ? 0 : -1}
                    >
                      К текущему моменту
                    </button>
                    <div className="mplayer-lyrics-text">
                      {parsedLyrics.length > 0 ? (
                        parsedLyrics.map((line, index) => {
                          const timed = Number.isFinite(line.time);
                          const active = index === activeLyricsIndex;
                          const stateClass = hasSyncedLyrics
                            ? active
                              ? " is-active"
                              : index < activeLyricsIndex
                                ? " is-past"
                                : " is-future"
                            : " is-unsynced";
                          const className = `mplayer-lyrics-line${stateClass}${hasSyncedLyrics && timed ? " is-clickable" : ""}`;
                          if (!timed) {
                            return (
                              <p key={index} className={className} data-lyrics-index={index}>
                                {line.text}
                              </p>
                            );
                          }
                          return (
                            <button
                              key={index}
                              type="button"
                              className={className}
                              data-lyrics-index={index}
                              onClick={() => {
                                if (Number.isFinite(line.time)) onSeek(line.time);
                              }}
                            >
                              {line.text}
                            </button>
                          );
                        })
                      ) : (
                        <p className="mplayer-lyrics-line is-unsynced">{lyrics.text}</p>
                      )}
                    </div>
                  </>
                ) : (
                  <p>Текст песни пока отсутствует</p>
                )}
              </aside>
            </div>
          </div>

          <div className="mplayer-meta">
            <span className="mplayer-title">{displayTitle}</span>
            {displayArtist ? <span className="mplayer-artist">{displayArtist}</span> : null}
          </div>

          <div className="mplayer-seek">
            <div className="mplayer-seek-wrap" style={{ "--seek-progress": `${progress * 100}%` }}>
              <div className="mplayer-seek-track" aria-hidden="true">
                <div className="mplayer-seek-fill" />
              </div>
              <input
                className="mplayer-seek-range"
                type="range"
                min="0"
                max={duration || 0}
                step="0.1"
                value={Math.min(currentTime, duration || 0)}
                onChange={onSeek}
                disabled={!currentTrack || !duration}
                aria-label="Перемотка"
              />
            </div>
            <div className="mplayer-times">
              <span className="mplayer-time">{formatTime(currentTime)}</span>
              <span className="mplayer-time">{formatTime(duration || undefined)}</span>
            </div>
          </div>

          <div className="mplayer-controls">
            <button
              type="button"
              className="mplayer-control"
              onClick={prev}
              disabled={!hasPrev}
              aria-label="Предыдущий трек"
            >
              <PrevIcon />
            </button>
            <button
              type="button"
              className="mplayer-play"
              onClick={toggle}
              aria-label={isPlaying ? "Пауза" : "Воспроизвести"}
            >
              {isPlaying ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button
              type="button"
              className="mplayer-control"
              onClick={next}
              disabled={!hasNext}
              aria-label="Следующий трек"
            >
              <NextIcon />
            </button>
          </div>

          <div className="mplayer-extra">
            <button
              type="button"
              className={`mplayer-extra-button${shuffleEnabled ? " is-active" : ""}`}
              onClick={toggleShuffle}
              aria-label="Случайный порядок"
              aria-pressed={shuffleEnabled}
            >
              <ShuffleIcon />
            </button>
            <button
              type="button"
              className={`mplayer-extra-button mplayer-extra-lyrics${isLyricsOpen ? " is-active" : ""}`}
              onClick={toggleLyrics}
              disabled={!currentTrack}
              aria-label="Текст песни"
              aria-pressed={isLyricsOpen}
            >
              <LyricsIcon />
            </button>
            <div className="mplayer-speed-wrap" ref={speedRef}>
              <button
                type="button"
                className={`mplayer-extra-button mplayer-speed${playbackRate !== 1 ? " is-active" : ""}`}
                onClick={() => setSpeedMenuOpen((open) => !open)}
                aria-label="Скорость воспроизведения"
                title="Скорость воспроизведения"
                aria-expanded={speedMenuOpen}
              >
                <SpeedIcon />
              </button>
              {speedMenuOpen ? (
                <div className="mplayer-speed-menu" role="menu" aria-label="Скорость воспроизведения">
                  {PLAYBACK_SPEEDS.map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      role="menuitem"
                      className={playbackRate === speed ? "is-selected" : ""}
                      aria-checked={playbackRate === speed}
                      onClick={() => {
                        setPlaybackRate(speed);
                        setSpeedMenuOpen(false);
                      }}
                    >
                      {formatSpeed(speed)}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <button
              type="button"
              className={`mplayer-extra-button${repeatMode !== "off" ? " is-active" : ""}`}
              onClick={cycleRepeat}
              aria-label={repeatLabel}
              aria-pressed={repeatMode !== "off"}
            >
              {repeatMode === "one" ? <RepeatOneIcon /> : <RepeatAllIcon />}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
