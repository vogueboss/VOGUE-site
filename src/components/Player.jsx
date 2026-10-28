import { useEffect, useId, useRef } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { formatTime } from "../utils/media.js";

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
    hasNext,
    hasPrev,
    toggle,
    next,
    prev,
    seek,
    setVolume,
    openExpanded,
    closeExpanded,
  } = usePlayer();

  const overlayRef = useRef(null);
  const closeRef = useRef(null);
  const compactPlayRef = useRef(null);
  const titleId = useId();
  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;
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

        <div className="player-bar-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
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
