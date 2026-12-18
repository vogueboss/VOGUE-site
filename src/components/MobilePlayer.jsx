import { formatTime } from "../utils/media.js";

const MOBILE_SPEEDS = [1, 1.5, 2];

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
      <rect x="4" y="5" width="2.2" height="14" rx="1" fill="currentColor" stroke="none" />
      <path d="M19 5v14l-11-7z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 5v14l11-7z" fill="currentColor" stroke="none" />
      <rect x="17.8" y="5" width="2.2" height="14" rx="1" fill="currentColor" stroke="none" />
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

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m15 5-7 7 7 7" />
    </svg>
  );
}

function formatSpeed(rate) {
  return `${String(rate).replace(".", ",")}×`;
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
  const artwork = currentTrack?.cover || covers.artwork;
  const displayTitle = currentTrack?.title || "VOGUE";
  const displayArtist = currentTrack?.artist || (currentTrack ? null : "Выберите трек");
  const progress = duration > 0 ? Math.min(Math.max(currentTime / duration, 0), 1) : 0;
  const repeatLabel = repeatMode === "one"
    ? "Повторять трек"
    : repeatMode === "all"
      ? "Повторять очередь"
      : "Повтор выключен";

  const cycleSpeed = () => {
    const index = MOBILE_SPEEDS.indexOf(playbackRate);
    const nextSpeed = MOBILE_SPEEDS[(index + 1) % MOBILE_SPEEDS.length] ?? MOBILE_SPEEDS[0];
    setPlaybackRate(nextSpeed);
  };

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
        <button
          type="button"
          className="mplayer-bar-play"
          onClick={toggle}
          aria-label={isPlaying ? "Пауза" : "Воспроизвести"}
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>
        {error ? <p className="mplayer-error">{error}</p> : null}
      </div>

      {isFullscreenOpen ? (
        <div
          className="mplayer-fullscreen"
          role="dialog"
          aria-modal="true"
          aria-label="Плеер"
        >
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
            {artwork ? <img src={artwork} alt="" className="mplayer-artwork" /> : null}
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
              className={`mplayer-extra-button${isLyricsOpen ? " is-active" : ""}`}
              onClick={toggleLyrics}
              disabled={!currentTrack}
              aria-label="Текст песни"
              aria-pressed={isLyricsOpen}
            >
              <LyricsIcon />
            </button>
            <button
              type="button"
              className={`mplayer-extra-button${repeatMode !== "off" ? " is-active" : ""}`}
              onClick={cycleRepeat}
              aria-label={repeatLabel}
              aria-pressed={repeatMode !== "off"}
            >
              {repeatMode === "one" ? <RepeatOneIcon /> : <RepeatAllIcon />}
            </button>
            <button
              type="button"
              className="mplayer-extra-button mplayer-speed"
              onClick={cycleSpeed}
              aria-label={`Скорость: ${formatSpeed(playbackRate)}`}
            >
              {formatSpeed(playbackRate)}
            </button>
          </div>

          {isLyricsOpen ? (
            <div className="mplayer-lyrics-view" role="region" aria-label="Текст песни">
              <div className="mplayer-lyrics-head">
                <button
                  type="button"
                  className="mplayer-close"
                  onClick={toggleLyrics}
                  aria-label="Назад к плееру"
                >
                  <BackIcon />
                </button>
                <span className="mplayer-lyrics-title">{displayTitle}</span>
              </div>
              <aside
                ref={lyricsScrollRef}
                className="mplayer-lyrics"
                aria-label="Текст песни"
                tabIndex={0}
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
          ) : null}
        </div>
      ) : null}
    </>
  );
}
