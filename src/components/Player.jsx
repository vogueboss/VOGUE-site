import { useCallback, useEffect, useRef, useState } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { PLAYBACK_SPEEDS, encodeMediaPath, formatSpeed, formatTime } from "../utils/media.js";
import MobilePlayer from "./MobilePlayer.jsx";

function useIsMobilePlayer() {
  const query = "(max-width: 1199px)";
  const [matches, setMatches] = useState(() => (
    typeof window !== "undefined" && window.matchMedia(query).matches
  ));

  useEffect(() => {
    const mediaQuery = window.matchMedia(query);
    const onChange = (event) => setMatches(event.matches);
    setMatches(mediaQuery.matches);
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }, []);

  return matches;
}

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

function PrevTrackIcon() {
  return (
    <svg className="icon-prev" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4.5" width="3.2" height="15" rx="1.2" fill="currentColor" stroke="none" />
      <path d="M21 4.5v15L9 12z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function NextTrackIcon() {
  return (
    <svg className="icon-next" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 4.5v15l12-7.5z" fill="currentColor" stroke="none" />
      <rect x="17.8" y="4.5" width="3.2" height="15" rx="1.2" fill="currentColor" stroke="none" />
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

function VolumeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
      <path d="M16 9a5 5 0 0 1 0 6m2.5-8.5a8.5 8.5 0 0 1 0 11" />
    </svg>
  );
}

function MutedVolumeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
      <path d="M16 9l5 6m0-6-5 6" />
    </svg>
  );
}

function FullscreenIcon({ expanded }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {expanded ? (
        <path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5" />
      ) : (
        <path d="M4 9V4h5m6 0h5v5M20 15v5h-5m-6 0H4v-5" />
      )}
    </svg>
  );
}

function PlayerTransportControls({
  isPlaying,
  shuffleEnabled,
  repeatOne,
  hasNext,
  hasPrev,
  nextTrack,
  playbackRate,
  setPlaybackRate,
  toggle,
  next,
  prev,
  toggleShuffle,
  toggleRepeatOne,
}) {
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const speedRef = useRef(null);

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

  return (
    <div className="player-bar-controls">
      <ModeButton active={shuffleEnabled} onClick={toggleShuffle} label="Случайный порядок">
        <ShuffleIcon />
      </ModeButton>
      <button type="button" onClick={prev} disabled={!hasPrev} aria-label="Назад" title="Назад">
        <PrevTrackIcon />
      </button>
      <button
        type="button"
        className={`track-play player-bar-play${isPlaying ? " is-playing" : " is-paused"}`}
        onClick={toggle}
        aria-label={isPlaying ? "Пауза" : "Воспроизвести"}
        title={isPlaying ? "Пауза" : "Слушать"}
      >
        {isPlaying ? <span className="icon-pause" aria-hidden="true" /> : <span className="icon-play" aria-hidden="true" />}
      </button>
      <button
        type="button"
        onClick={next}
        disabled={!hasNext}
        aria-label="Следующий трек"
        title={nextTrack ? `${nextTrack.title} — ${nextTrack.artist || "VOGUE"}` : "Следующий трек"}
      >
        <NextTrackIcon />
      </button>
      <ModeButton active={repeatOne} onClick={toggleRepeatOne} label="Повторять трек">
        <RepeatOneIcon />
      </ModeButton>
      <div className="player-speed" ref={speedRef}>
        <button
          type="button"
          className={`player-speed-button${speedMenuOpen ? " is-open" : ""}`}
          onClick={() => setSpeedMenuOpen((open) => !open)}
          aria-label="Скорость воспроизведения"
          title="Скорость воспроизведения"
          aria-expanded={speedMenuOpen}
        >
          <SpeedIcon />
        </button>
        {speedMenuOpen ? (
          <div className="player-speed-menu" role="menu" aria-label="Скорость воспроизведения">
            {PLAYBACK_SPEEDS.map((speed) => (
              <button
                key={speed}
                type="button"
                role="menuitem"
                className={playbackRate === speed ? "is-selected" : ""}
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
    </div>
  );
}

function PlayerSeek({ currentTrack, currentTime, duration, onSeek }) {
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverPosition, setHoverPosition] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const progress = duration > 0 ? Math.min(Math.max(currentTime / duration, 0), 1) : 0;

  const updateHover = (event) => {
    if (!duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const position = rect.width > 0 ? Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1) : 0;
    setHoverPosition(position);
    setHoverTime(position * duration);
  };

  return (
    <div className="player-bar-seek-inline">
      <span className="player-time player-time-current">{formatTime(currentTime)}</span>
      <div className="player-bar-seek-wrap">
        {hoverTime !== null ? (
          <span
            className="player-bar-seek-tooltip"
            style={{ left: `${(hoverPosition ?? 0) * 100}%` }}
            aria-hidden="true"
          >
            {formatTime(hoverTime)}
          </span>
        ) : null}
        <input
          className="player-bar-seek"
          type="range"
          min="0"
          max={duration || 0}
          step="0.1"
          value={Math.min(currentTime, duration || 0)}
          onChange={onSeek}
          onPointerMove={updateHover}
          onPointerEnter={updateHover}
          onPointerLeave={() => {
            if (!isDragging) {
              setHoverTime(null);
              setHoverPosition(null);
            }
          }}
          onPointerDown={() => setIsDragging(true)}
          onPointerUp={() => setIsDragging(false)}
          disabled={!currentTrack || !duration}
          aria-label="Перемотка"
          style={{ "--seek-progress": `${progress * 100}%` }}
        />
      </div>
      <span className="player-time player-time-total">{formatTime(duration || undefined)}</span>
    </div>
  );
}

function PlayerVolume({ volume, setVolume }) {
  const volumeBeforeMuteRef = useRef(volume > 0 ? volume : 0.9);

  useEffect(() => {
    if (volume > 0) volumeBeforeMuteRef.current = volume;
  }, [volume]);

  const toggleMute = () => {
    setVolume(volume > 0 ? 0 : volumeBeforeMuteRef.current || 0.9);
  };

  return (
    <div className="player-bar-volume">
      <button
        type="button"
        className="player-volume-toggle"
        onClick={toggleMute}
        aria-label={volume > 0 ? "Выключить звук" : "Включить звук"}
        aria-pressed={volume === 0}
      >
        {volume > 0 ? <VolumeIcon /> : <MutedVolumeIcon />}
      </button>
      <input
        className="player-bar-volume-range"
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={volume}
        onChange={(event) => setVolume(Number(event.target.value))}
        aria-label="Громкость"
        style={{ "--volume-progress": `${Math.round(volume * 100)}%` }}
      />
    </div>
  );
}

function getDominantColor(image) {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  context.drawImage(image, 0, 0, size, size);
  const pixels = context.getImageData(0, 0, size, size).data;
  const colors = new Map();
  for (let index = 0; index < pixels.length; index += 4) {
    if (pixels[index + 3] < 128) continue;
    const r = pixels[index];
    const g = pixels[index + 1];
    const b = pixels[index + 2];
    const key = `${r >> 4},${g >> 4},${b >> 4}`;
    const color = colors.get(key);
    if (color) {
      color.r += r;
      color.g += g;
      color.b += b;
      color.count += 1;
    } else {
      colors.set(key, { r, g, b, count: 1 });
    }
  }

  let dominant = null;
  for (const color of colors.values()) {
    if (!dominant || color.count > dominant.count) dominant = color;
  }
  if (!dominant) return null;

  const red = dominant.r / dominant.count / 255;
  const green = dominant.g / dominant.count / 255;
  const blue = dominant.b / dominant.count / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const difference = max - min;
  let hue = 0;
  if (difference > 0) {
    if (max === red) hue = ((green - blue) / difference) % 6;
    else if (max === green) hue = (blue - red) / difference + 2;
    else hue = (red - green) / difference + 4;
  }
  hue = (hue * 60 + 360) % 360;
  const saturation = difference === 0
    ? 0
    : difference / (1 - Math.abs(2 * lightness - 1));
  const backgroundSaturation = Math.max(0.35, Math.min(saturation, 0.72));
  const backgroundLightness = Math.max(0.28, Math.min(lightness * 2.5, 0.46));

  return `hsl(${Math.round(hue)} ${Math.round(backgroundSaturation * 100)}% ${Math.round(backgroundLightness * 100)}%)`;
}

export default function Player() {
  const {
    covers,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    playbackRate,
    expanded: isFullscreenOpen,
    error,
    shuffleEnabled,
    repeatOne,
    repeatMode,
    hasNext,
    hasPrev,
    nextTrack,
    toggle,
    next,
    prev,
    toggleShuffle,
    toggleRepeatOne,
    cycleRepeat,
    seek,
    setVolume,
    setPlaybackRate,
    openExpanded,
    closeExpanded,
  } = usePlayer();
  const isMobilePlayer = useIsMobilePlayer();

  const controlsTimerRef = useRef(null);
  const playerBarMainRef = useRef(null);
  const artworkRef = useRef(null);
  const tiltRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const artworkDraggingRef = useRef(false);
  const artworkMovedRef = useRef(false);
  const artworkPointerStartRef = useRef(null);
  const tiltRafRef = useRef(null);
  const lyricsScrollRef = useRef(null);
  const manualLyricsScrollRef = useRef(false);
  const [playerBarVisible, setPlayerBarVisible] = useState(true);
  const [dominantColor, setDominantColor] = useState("#252525");
  const [isLyricsOpen, setIsLyricsOpen] = useState(false);
  const [manualLyricsScroll, setManualLyricsScroll] = useState(false);
  const [lyrics, setLyrics] = useState({ trackId: null, status: "idle", text: "" });
  const isPlayerViewOpen = isFullscreenOpen || isLyricsOpen;
  const artwork = currentTrack?.cover || covers.artwork;
  const isAv2Artwork = typeof artwork === "string" && /\/covers\/av2\.png(?:$|\?)/.test(artwork);
  const displayTitle = currentTrack?.title || "VOGUE";
  const displayArtist = currentTrack?.artist || (currentTrack ? null : "Выберите трек");

  const revealPlayerBar = useCallback(() => {
    setPlayerBarVisible(true);
    window.clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = window.setTimeout(() => {
      setPlayerBarVisible(false);
    }, 3000);
  }, []);
  const handleOpenExpanded = useCallback(() => {
    revealPlayerBar();
    openExpanded();
  }, [openExpanded, revealPlayerBar]);
  const closePlayerView = useCallback(() => {
    setIsLyricsOpen(false);
    closeExpanded();
  }, [closeExpanded]);
  const handleFullscreenToggle = () => {
    if (isFullscreenOpen) {
      closePlayerView();
    } else {
      handleOpenExpanded();
    }
  };

  useEffect(() => {
    if (!isPlayerViewOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    revealPlayerBar();

    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePlayerView();
      }
    };

    window.addEventListener("pointermove", revealPlayerBar);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(controlsTimerRef.current);
      window.removeEventListener("pointermove", revealPlayerBar);
      document.removeEventListener("keydown", onKey);
      playerBarMainRef.current?.focus();
    };
  }, [isPlayerViewOpen, closePlayerView, revealPlayerBar]);

  useEffect(() => {
    // При закрытии текста сохраняем последний результат: так текст не
    // сменяется заглушкой во время анимации исчезновения.
    if (!isLyricsOpen) return;
    if (!currentTrack?.id || !currentTrack.src) {
      setLyrics({ trackId: null, status: "idle", text: "" });
      return;
    }

    const trackId = currentTrack.id;
    const lyricsSrc = currentTrack.src.replace(/\.mp3$/i, ".txt");
    if (lyricsSrc === currentTrack.src) {
      setLyrics({ trackId, status: "missing", text: "" });
      return;
    }

    const controller = new AbortController();
    setLyrics({ trackId, status: "loading", text: "" });

    fetch(encodeMediaPath(lyricsSrc), { signal: controller.signal, cache: "no-cache" })
      .then((response) => {
        const contentType = response.headers.get("content-type") || "";
        return response.ok && !contentType.toLowerCase().includes("text/html")
          ? response.text()
          : null;
      })
      .then((text) => {
        if (controller.signal.aborted) return;
        if (text === null || !text.trim()) {
          setLyrics({ trackId, status: "missing", text: "" });
          return;
        }
        setLyrics({ trackId, status: "loaded", text });
      })
      .catch((fetchError) => {
        if (fetchError?.name !== "AbortError") {
          setLyrics({ trackId, status: "missing", text: "" });
        }
      });

    return () => controller.abort();
  }, [currentTrack?.id, currentTrack?.src, isLyricsOpen]);

  useEffect(() => {
    manualLyricsScrollRef.current = false;
    setManualLyricsScroll(false);
    if (lyricsScrollRef.current) lyricsScrollRef.current.scrollTop = 0;
  }, [currentTrack?.id, isPlayerViewOpen, isLyricsOpen]);

  useEffect(() => {
    const container = lyricsScrollRef.current;
    if (
      !isLyricsOpen
      || lyrics.status !== "loaded"
      || lyrics.trackId !== currentTrack?.id
      || !container
      || manualLyricsScrollRef.current
    ) {
      return;
    }

    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    const progress = duration > 0 ? Math.min(Math.max(currentTime / duration, 0), 1) : 0;
    const scrollTop = maxScroll * progress;
    if (isPlaying) {
      container.scrollTo({ top: scrollTop, behavior: "smooth" });
    } else {
      container.scrollTop = scrollTop;
    }
  }, [currentTime, currentTrack?.id, duration, isPlaying, lyrics, isLyricsOpen, manualLyricsScroll]);

  const pauseLyricsAutoScroll = () => {
    if (manualLyricsScrollRef.current) return;
    manualLyricsScrollRef.current = true;
    setManualLyricsScroll(true);
  };

  const returnLyricsToCurrentTime = () => {
    manualLyricsScrollRef.current = false;
    setManualLyricsScroll(false);
    const container = lyricsScrollRef.current;
    if (!container) return;

    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    const progress = duration > 0 ? Math.min(Math.max(currentTime / duration, 0), 1) : 0;
    container.scrollTo({ top: maxScroll * progress, behavior: "smooth" });
  };

  const handleLyricsKeyDown = (event) => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) {
      pauseLyricsAutoScroll();
    }
  };

  const toggleLyrics = () => {
    setIsLyricsOpen((isOpen) => !isOpen);
  };

  const onSeek = (event) => {
    const value = Number(event.target.value);
    seek(value);
  };

  const onArtworkLoad = (event) => {
    try {
      const color = getDominantColor(event.currentTarget);
      if (color) setDominantColor(color);
    } catch (colorError) {
      console.error("Не удалось определить цвет обложки плеера.", colorError);
    }
  };

  useEffect(() => {
    if (!isMobilePlayer && isPlayerViewOpen && artworkRef.current?.complete && artworkRef.current.naturalWidth > 0) {
      onArtworkLoad({ currentTarget: artworkRef.current });
    }
  }, [isMobilePlayer, isPlayerViewOpen, artwork]);

  useEffect(() => {
    if (!isFullscreenOpen) {
      if (artworkRef.current) artworkRef.current.style.transform = "";
      tiltRef.current = { x: 0, y: 0, targetX: 0, targetY: 0 };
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
  }, [isFullscreenOpen]);

  const handleArtworkPointerDown = useCallback((event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    artworkDraggingRef.current = true;
    artworkMovedRef.current = false;
    artworkPointerStartRef.current = { x: event.clientX, y: event.clientY };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch (error) {
      // Ignore capture errors.
    }
    event.preventDefault();
  }, []);

  const handleArtworkPointerMove = useCallback((event) => {
    if (!artworkDraggingRef.current) return;
    const start = artworkPointerStartRef.current;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4) {
      artworkMovedRef.current = true;
    }
    const xRatio = (event.clientX / window.innerWidth - 0.5) * 2;
    const yRatio = (event.clientY / window.innerHeight - 0.5) * 2;
    tiltRef.current.targetX = Math.max(-12, Math.min(12, xRatio * 12));
    tiltRef.current.targetY = Math.max(-12, Math.min(12, -yRatio * 12));
    event.preventDefault();
  }, []);

  const handleArtworkPointerUp = useCallback((event) => {
    if (!artworkDraggingRef.current) return;
    artworkDraggingRef.current = false;
    tiltRef.current.targetX = 0;
    tiltRef.current.targetY = 0;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch (error) {
      // Ignore release errors.
    }
  }, []);

  const handleArtworkClick = useCallback((event) => {
    if (artworkMovedRef.current) {
      artworkMovedRef.current = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    closePlayerView();
  }, [closePlayerView]);

  if (isMobilePlayer) {
    return (
      <MobilePlayer
        covers={covers}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        playbackRate={playbackRate}
        isFullscreenOpen={isFullscreenOpen}
        error={error}
        shuffleEnabled={shuffleEnabled}
        repeatMode={repeatMode}
        hasNext={hasNext}
        hasPrev={hasPrev}
        toggle={toggle}
        next={next}
        prev={prev}
        toggleShuffle={toggleShuffle}
        cycleRepeat={cycleRepeat}
        setPlaybackRate={setPlaybackRate}
        onSeek={onSeek}
        openExpanded={handleOpenExpanded}
        closePlayerView={closePlayerView}
        isLyricsOpen={isLyricsOpen}
        toggleLyrics={toggleLyrics}
        lyrics={lyrics}
        lyricsScrollRef={lyricsScrollRef}
        manualLyricsScroll={manualLyricsScroll}
        pauseLyricsAutoScroll={pauseLyricsAutoScroll}
        returnLyricsToCurrentTime={returnLyricsToCurrentTime}
        handleLyricsKeyDown={handleLyricsKeyDown}
      />
    );
  }

  return (
    <>
      <div
        className={`player-bar${isFullscreenOpen ? " is-fullscreen" : ""}${isPlayerViewOpen ? " is-overlay" : ""}${isPlayerViewOpen && !playerBarVisible ? " is-fullscreen-hidden" : ""}`}
        role="region"
        aria-label="Плеер"
        onFocusCapture={isPlayerViewOpen ? revealPlayerBar : undefined}
      >
        <button
          ref={playerBarMainRef}
          type="button"
          className="player-bar-main"
          onClick={handleOpenExpanded}
          aria-label="Открыть полноэкранный плеер"
        >
          {artwork ? <img src={artwork} alt="" className="player-thumb" /> : null}
          <span className="player-bar-copy">
            <span className="player-bar-title">{displayTitle}</span>
            {displayArtist ? <span className="player-bar-artist">{displayArtist}</span> : null}
          </span>
        </button>

        <div className="player-bar-center">
          <PlayerTransportControls
            isPlaying={isPlaying}
            shuffleEnabled={shuffleEnabled}
            repeatOne={repeatOne}
            hasNext={hasNext}
            hasPrev={hasPrev}
            nextTrack={nextTrack}
            playbackRate={playbackRate}
            setPlaybackRate={setPlaybackRate}
            toggle={toggle}
            next={next}
            prev={prev}
            toggleShuffle={toggleShuffle}
            toggleRepeatOne={toggleRepeatOne}
          />
          <PlayerSeek currentTrack={currentTrack} currentTime={currentTime} duration={duration} onSeek={onSeek} />
        </div>

        <div className="player-bar-actions">
          <button
            type="button"
            className={`player-lyrics-toggle${isLyricsOpen ? " is-active" : ""}`}
            onClick={toggleLyrics}
            disabled={!currentTrack}
            aria-label="Текст песни"
            aria-pressed={isLyricsOpen}
            title="Текст песни"
          >
            <LyricsIcon />
          </button>
          <PlayerVolume volume={volume} setVolume={setVolume} />
          <button
            type="button"
            className={`player-fullscreen-toggle${isFullscreenOpen ? " is-active" : ""}`}
            onClick={handleFullscreenToggle}
            aria-label={isFullscreenOpen ? "Закрыть полноэкранный режим" : "Открыть полноэкранный режим"}
            aria-pressed={isFullscreenOpen}
            title={isFullscreenOpen ? "Закрыть полноэкранный режим" : "Полноэкранный режим"}
          >
            <FullscreenIcon expanded={isFullscreenOpen} />
          </button>
        </div>

        {error ? <p className="player-error">{error}</p> : null}
      </div>

      {isPlayerViewOpen ? (
        <div
          className={`player-fullscreen${currentTrack?.releaseType === "single" ? " is-single" : ""}${isAv2Artwork ? " is-av2" : ""}`}
          role="region"
          aria-label={isFullscreenOpen ? "Полноэкранный режим плеера" : "Текст песни"}
          style={{ "--player-dominant-color": dominantColor }}
        >
          {isFullscreenOpen ? (
            <button
              type="button"
              className={`player-fullscreen-close${playerBarVisible ? "" : " is-hidden"}`}
              onClick={closePlayerView}
              aria-label="Закрыть полноэкранный режим"
              title="Закрыть полноэкранный режим"
            >
              <span aria-hidden="true" />
            </button>
          ) : null}
          <section className={`player-fullscreen-main${isLyricsOpen ? " is-lyrics-visible" : ""}${isLyricsOpen && !playerBarVisible ? " has-track-label" : ""}`}>
            <div className="player-fullscreen-artwork-stage">
              <button
                type="button"
                className="player-fullscreen-artwork-button"
                onClick={handleArtworkClick}
                onPointerDown={handleArtworkPointerDown}
                onPointerMove={handleArtworkPointerMove}
                onPointerUp={handleArtworkPointerUp}
                onPointerCancel={handleArtworkPointerUp}
                aria-label="Закрыть полноэкранный плеер"
              >
                {artwork ? (
                  <img
                    ref={artworkRef}
                    src={artwork}
                    alt=""
                    className="player-fullscreen-artwork"
                    onLoad={onArtworkLoad}
                    draggable={false}
                    onDragStart={(event) => event.preventDefault()}
                  />
                ) : null}
              </button>
              <button
                type="button"
                className={`player-fullscreen-title${playerBarVisible ? "" : " is-visible"}`}
                onClick={closePlayerView}
                aria-label="Закрыть полноэкранный плеер"
                aria-hidden={playerBarVisible}
                tabIndex={playerBarVisible ? -1 : 0}
              >
                <span className="player-fullscreen-track-title">{displayTitle}</span>
                {displayArtist ? <span className="player-fullscreen-artist">{displayArtist}</span> : null}
              </button>
            </div>
            {isLyricsOpen ? (
              <aside
                ref={lyricsScrollRef}
                className="player-fullscreen-lyrics"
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
                      className={`player-fullscreen-lyrics-current${manualLyricsScroll ? " is-visible" : ""}`}
                      onClick={returnLyricsToCurrentTime}
                      aria-hidden={!manualLyricsScroll}
                      tabIndex={manualLyricsScroll ? 0 : -1}
                    >
                      К текущему моменту
                    </button>
                    <div className="player-fullscreen-lyrics-text">{lyrics.text}</div>
                  </>
                ) : (
                  <p>Текст песни пока отсутствует</p>
                )}
              </aside>
            ) : null}
          </section>
        </div>
      ) : null}
    </>
  );
}
