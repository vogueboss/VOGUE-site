import { useEffect, useRef, useState } from "react";
import { PLAYBACK_SPEEDS, formatSpeed, formatTime } from "../utils/media.js";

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
}) {
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const speedRef = useRef(null);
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

  return (
    <>
      <div className="mplayer-bar" role="region" aria-label="Плеер">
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

      {isFullscreenOpen ? (
        <div
          className="mplayer-fullscreen"
          role="dialog"
          aria-modal="true"
          aria-label="Плеер"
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
                  src={artwork}
                  alt=""
                  className={`mplayer-artwork${isLyricsOpen ? " is-hidden" : ""}`}
                  aria-hidden={isLyricsOpen}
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
                    <div className="mplayer-lyrics-text">{lyrics.text}</div>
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
            <div className="mplayer-seek-wrap">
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
                style={{ "--seek-progress": `${progress * 100}%` }}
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
