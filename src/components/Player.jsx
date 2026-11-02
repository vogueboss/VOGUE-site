import { useEffect, useId, useRef } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { formatTime } from "../utils/media.js";

function ModeButton({ active, onClick, label, children }) {
  return (
    <button
      type="button"
      className={`player-mode-button${active ? " is-active" : ""}`}
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
    >
      {children}
    </button>
  );
}

function ShuffleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5m4 4 2 2" />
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

export default function Player() {
  const {
    covers,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    expanded,
    error,
    shuffleEnabled,
    repeatOne,
    hasNext,
    hasPrev,
    toggle,
    next,
    prev,
    toggleShuffle,
    toggleRepeatOne,
    seek,
    setVolume,
    openExpanded,
    closeExpanded,
  } = usePlayer();

  const overlayRef = useRef(null);
  const closeRef = useRef(null);
  const compactPlayRef = useRef(null);
  const titleId = useId();
  const artwork = covers.artwork;
  const displayTitle = currentTrack?.title || "VOGUE";
  const displayArtist = currentTrack?.artist || (currentTrack ? null : "Выберите трек");

  useEffect(() => {
    if (!expanded) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeExpanded();
        return;
      }
      if (event.key !== "Tab" || !overlayRef.current) return;
      const focusable = [
        ...overlayRef.current.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ),
      ];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      compactPlayRef.current?.focus();
    };
  }, [expanded, closeExpanded]);

  const onSeek = (event) => {
    const value = Number(event.target.value);
    seek(value);
  };

  return (
    <>
      <div className="player-bar" role="region" aria-label="Плеер">
        <button
          type="button"
          className="player-bar-main"
          onClick={openExpanded}
          aria-label="Открыть плеер"
        >
          {artwork ? <img src={artwork} alt="" className="player-thumb" /> : null}
          <span className="player-bar-copy">
            <span className="player-bar-title">{displayTitle}</span>
            {displayArtist ? <span className="player-bar-artist">{displayArtist}</span> : null}
          </span>
        </button>

        <div className="player-bar-center">
          <div className="player-bar-controls">
            <ModeButton
              active={shuffleEnabled}
              onClick={toggleShuffle}
              label="Случайный порядок"
            >
              <ShuffleIcon />
            </ModeButton>
            <button type="button" onClick={prev} disabled={!hasPrev} aria-label="Предыдущий трек">
              <span className="icon-prev" aria-hidden="true" />
            </button>
            <button
              ref={compactPlayRef}
              type="button"
              className="track-play player-bar-play"
              onClick={toggle}
              aria-label={isPlaying ? "Пауза" : "Воспроизвести"}
            >
              {isPlaying ? <span className="icon-pause" aria-hidden="true" /> : <span className="icon-play" aria-hidden="true" />}
            </button>
            <button type="button" onClick={next} disabled={!hasNext} aria-label="Следующий трек">
              <span className="icon-next" aria-hidden="true" />
            </button>
            <ModeButton
              active={repeatOne}
              onClick={toggleRepeatOne}
              label="Повторять трек"
            >
              <RepeatOneIcon />
            </ModeButton>
          </div>

          <div className="player-bar-seek-inline">
            <span className="player-time player-time-current">{formatTime(currentTime)}</span>
            <input
              className="player-bar-seek"
              type="range"
              min="0"
              max={duration || 0}
              step="0.1"
              value={Math.min(currentTime, duration || 0)}
              onChange={onSeek}
              disabled={!currentTrack || !duration}
              aria-label="Перемотка"
            />
            <span className="player-time player-time-total">{formatTime(duration || undefined)}</span>
          </div>
        </div>

        <div className="player-bar-volume">
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(event) => setVolume(Number(event.target.value))}
            aria-label="Громкость"
          />
        </div>

        {error ? <p className="player-error">{error}</p> : null}
      </div>

      {expanded ? (
        <div className="player-overlay" ref={overlayRef}>
          <button
            type="button"
            className="player-backdrop"
            aria-label="Закрыть плеер"
            onClick={closeExpanded}
          />
          <div
            className="player-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <button
              ref={closeRef}
              type="button"
              className="player-close"
              onClick={closeExpanded}
              aria-label="Закрыть плеер"
            >
              ×
            </button>
            {artwork ? <img src={artwork} alt="" className="player-cover" /> : null}
            <h2 id={titleId} className="player-modal-title">
              {displayTitle}
            </h2>
            {displayArtist ? <p className="player-modal-artist">{displayArtist}</p> : null}
            <div className="player-expanded-row">
              <div className="player-expanded-seek">
                <div className="player-seek-group">
                  <span className="player-time player-time-current">{formatTime(currentTime)}</span>
                  <input
                    type="range"
                    min="0"
                    max={duration || 0}
                    step="0.1"
                    value={Math.min(currentTime, duration || 0)}
                    onChange={onSeek}
                    disabled={!currentTrack || !duration}
                    aria-label="Перемотка"
                  />
                  <span className="player-time player-time-total">{formatTime(duration || undefined)}</span>
                </div>
              </div>
              <div className="player-controls">
                <ModeButton
                  active={shuffleEnabled}
                  onClick={toggleShuffle}
                  label="Случайный порядок"
                >
                  <ShuffleIcon />
                </ModeButton>
                <button type="button" onClick={prev} disabled={!hasPrev} aria-label="Предыдущий трек">
                  <span className="icon-prev" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="player-main-play"
                  onClick={toggle}
                  aria-label={isPlaying ? "Пауза" : "Воспроизвести"}
                >
                  {isPlaying ? <span className="icon-pause" aria-hidden="true" /> : <span className="icon-play" aria-hidden="true" />}
                </button>
                <button type="button" onClick={next} disabled={!hasNext} aria-label="Следующий трек">
                  <span className="icon-next" aria-hidden="true" />
                </button>
                <ModeButton
                  active={repeatOne}
                  onClick={toggleRepeatOne}
                  label="Повторять трек"
                >
                  <RepeatOneIcon />
                </ModeButton>
              </div>
              <div className="player-expanded-volume">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(event) => setVolume(Number(event.target.value))}
                  aria-label="Громкость"
                />
              </div>
            </div>
            <div className="seek-row">
              <span>{formatTime(currentTime)}</span>
              <span />
              <span>{formatTime(duration || undefined)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
