import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { PLAYBACK_SPEEDS, encodeMediaPath, formatSpeed, formatTime } from "../utils/media.js";
import { parseLyricsLines } from "../utils/lyricsSearch.js";
import MobilePlayer from "./MobilePlayer.jsx";

// The generated lyrics index maps every audio track to its one lyric file
// (LRC first, then TXT). Loaded once and shared by all lookups.
let lyricsIndexPromise = null;
function loadLyricsIndex() {
  if (!lyricsIndexPromise) {
    lyricsIndexPromise = fetch("/music/lyrics-index.json")
      .then((response) => (response.ok ? response.json() : []))
      .catch(() => []);
  }
  return lyricsIndexPromise;
}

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

function ModeButton({ active, onClick, label, className, children, dataTooltip }) {
  return (
    <button
      type="button"
      className={`player-mode-button${active ? " is-active" : ""}${className ? ` ${className}` : ""}`}
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      {...(dataTooltip ? { "data-tooltip": label } : { title: label })}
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
      <path d="M16 9a5 5 0 0 1 0 6m2.5-8.5a8.5 8.5 0 0 1 0 11m2.5-13.5a12 12 0 0 1 0 16" />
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

function LowVolumeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
      <path d="M16 9a5 5 0 0 1 0 6" />
    </svg>
  );
}

function MidVolumeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
      <path d="M16 9a5 5 0 0 1 0 6m2.5-8.5a8.5 8.5 0 0 1 0 11" />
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
      <ModeButton active={shuffleEnabled} onClick={toggleShuffle} label="Случайный порядок" dataTooltip>
        <ShuffleIcon />
      </ModeButton>
      <button type="button" onClick={prev} disabled={!hasPrev} aria-label="Назад" data-tooltip="Назад">
        <PrevTrackIcon />
      </button>
      <button
        type="button"
        className={`track-play player-bar-play${isPlaying ? " is-playing" : " is-paused"}`}
        onClick={toggle}
        aria-label={isPlaying ? "Пауза" : "Воспроизвести"}
        data-tooltip={isPlaying ? "Пауза" : "Слушать"}
      >
        {isPlaying ? <span className="icon-pause" aria-hidden="true" /> : <span className="icon-play" aria-hidden="true" />}
      </button>
      <button
        type="button"
        onClick={next}
        disabled={!hasNext}
        aria-label="Следующий трек"
        data-tooltip={nextTrack ? `${nextTrack.title} — ${nextTrack.artist || "VOGUE"}` : "Следующий трек"}
      >
        <NextTrackIcon />
      </button>
      <ModeButton active={repeatOne} onClick={toggleRepeatOne} label="Повторять трек" className="player-repeat-button" dataTooltip>
        <RepeatOneIcon />
      </ModeButton>
      <div className="player-speed" ref={speedRef}>
        <button
          type="button"
          className={`player-speed-button${playbackRate !== 1 ? " is-active" : ""}`}
          onClick={() => setSpeedMenuOpen((open) => !open)}
          aria-label="Скорость воспроизведения"
          data-tooltip="Скорость воспроизведения"
          aria-expanded={speedMenuOpen}
          aria-pressed={playbackRate !== 1}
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

  const volumePercent = Math.round(volume * 100);
  const VolumeStateIcon =
    volume === 0
      ? MutedVolumeIcon
      : volumePercent <= 33
        ? LowVolumeIcon
        : volumePercent <= 66
          ? MidVolumeIcon
          : VolumeIcon;

  return (
    <div className="player-bar-volume">
      <button
        type="button"
        className="player-volume-toggle"
        onClick={toggleMute}
        aria-label={volume > 0 ? "Выключить звук" : "Включить звук"}
        aria-pressed={volume === 0}
      >
        <VolumeStateIcon />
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
  // Two-state bottom panel: false = only the small bottom tab is visible,
  // true = the full player slides out. Lives in Player (never unmounted on
  // route changes) so the state survives navigation.
  const [playerPanelOpen, setPlayerPanelOpen] = useState(false);
  const controlsTimerRef = useRef(null);
  const playerBarMainRef = useRef(null);
  const artworkRef = useRef(null);
  const artworkButtonRef = useRef(null);
  const tiltRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const artworkDraggingRef = useRef(false);
  const artworkMovedRef = useRef(false);
  const artworkPointerStartRef = useRef(null);
  const tiltRafRef = useRef(null);
  const lyricsScrollRef = useRef(null);
  const manualLyricsScrollRef = useRef(false);
  const lyricsReturnTimerRef = useRef(null);
  const lyricsTextWrapRef = useRef(null);
  const lyricsLineRefs = useRef([]);
  const lyricsTouchStartYRef = useRef(null);
  const [lyricsTranslateY, setLyricsTranslateY] = useState(0);
  const [playerBarVisible, setPlayerBarVisible] = useState(true);
  const [dominantColor, setDominantColor] = useState("#252525");
  const [isLyricsOpen, setIsLyricsOpen] = useState(false);
  const [isLyricsClosing, setIsLyricsClosing] = useState(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const speedRef = useRef(null);
  const lyricsArtworkRef = useRef(null);
  const lyricsSeekRef = useRef(null);

  useEffect(() => {
    const sync = () => {
      if (lyricsArtworkRef.current && lyricsSeekRef.current) {
        lyricsSeekRef.current.style.width = `${lyricsArtworkRef.current.offsetWidth}px`;
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    if (lyricsArtworkRef.current) ro.observe(lyricsArtworkRef.current);
    return () => ro.disconnect();
  }, [currentTrack, isLyricsOpen]);

  useEffect(() => {
    if (!speedMenuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (!speedRef.current?.contains(event.target)) setSpeedMenuOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [speedMenuOpen]);
  const [manualLyricsScroll, setManualLyricsScroll] = useState(false);
  const [lyrics, setLyrics] = useState({ trackId: null, status: "idle", text: "" });
  const parsedLyrics = useMemo(
    () => (lyrics.status === "loaded" ? parseLyricsLines(lyrics.text) : []),
    [lyrics.status, lyrics.text],
  );
  const hasSyncedLyrics = useMemo(() => parsedLyrics.some((line) => Number.isFinite(line.time)), [parsedLyrics]);
  // Active line: currentTime >= its timecode and < the next timed line.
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
  const isPlayerViewOpen = isFullscreenOpen || isLyricsOpen;
  const artwork = currentTrack?.cover || covers.artwork;
  const isAv2Artwork = typeof artwork === "string" && /\/covers\/av2\.(?:png|jpe?g)(?:$|\?)/.test(artwork);
  const displayTitle = currentTrack?.title || "VOGUE";
  const displayArtist = currentTrack?.artist || (currentTrack ? null : "Выберите трек");

  const revealPlayerBar = useCallback(() => {
    setPlayerBarVisible(true);
    window.clearTimeout(controlsTimerRef.current);
    if (isLyricsOpen) return;
    controlsTimerRef.current = window.setTimeout(() => {
      setPlayerBarVisible(false);
    }, 3000);
  }, [isLyricsOpen]);
  const handleOpenExpanded = useCallback(() => {
    revealPlayerBar();
    openExpanded();
  }, [openExpanded, revealPlayerBar]);
  const closePlayerView = useCallback(() => {
    if (isLyricsOpen && !isFullscreenOpen) {
      setIsLyricsClosing(true);
      return;
    }
    setIsLyricsClosing(false);
    setIsLyricsOpen(false);
    closeExpanded();
  }, [closeExpanded, isFullscreenOpen, isLyricsOpen]);
  const handleFullscreenToggle = () => {
    if (isFullscreenOpen) {
      closePlayerView();
      return;
    }
    if (isLyricsOpen) {
      setIsLyricsClosing(false);
      setIsLyricsOpen(false);
    }
    handleOpenExpanded();
  };

  useEffect(() => {
    if (!isPlayerViewOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (isLyricsOpen) {
      // В режиме просмотра текста плеер не скрывается по бездействию мыши.
      window.clearTimeout(controlsTimerRef.current);
      setPlayerBarVisible(true);
    } else {
      revealPlayerBar();
    }

    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePlayerView();
      }
    };

    if (!isLyricsOpen) window.addEventListener("pointermove", revealPlayerBar);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(controlsTimerRef.current);
      if (lyricsReturnTimerRef.current) {
        window.clearTimeout(lyricsReturnTimerRef.current);
        lyricsReturnTimerRef.current = null;
      }
      window.removeEventListener("pointermove", revealPlayerBar);
      document.removeEventListener("keydown", onKey);
      playerBarMainRef.current?.focus();
    };
  }, [isPlayerViewOpen, isLyricsOpen, closePlayerView, revealPlayerBar]);

  useEffect(() => {
    // При закрытии текста сохраняем последний результат: так текст не
    // сменяется заглушкой во время анимации исчезновения.
    if (!isLyricsOpen) return;
    if (!currentTrack?.id || !currentTrack.src) {
      setLyrics({ trackId: null, status: "idle", text: "" });
      return;
    }

    const trackId = currentTrack.id;
    const lyricsBase = currentTrack.src.replace(/\.mp3$/i, "");
    if (lyricsBase === currentTrack.src) {
      setLyrics({ trackId, status: "missing", text: "" });
      return;
    }

    const controller = new AbortController();
    setLyrics({ trackId, status: "loading", text: "" });

    const loadLyricsText = async (url) => {
      const response = await fetch(encodeMediaPath(url), { signal: controller.signal, cache: "no-cache" });
      const contentType = response.headers.get("content-type") || "";
      return response.ok && !contentType.toLowerCase().includes("text/html")
        ? response.text()
        : null;
    };

    (async () => {
      // Format priority: LRC first, then TXT. The generated lyrics index knows
      // the exact lyric path of the track (for example " (Стандарт).lrc");
      // sibling files with the same name are the fallback.
      const candidates = [`${lyricsBase}.lrc`, `${lyricsBase}.txt`];
      const index = await loadLyricsIndex();
      const entry = index.find((item) => item.trackSrc === currentTrack.src);
      if (entry?.textPath) {
        const existing = candidates.indexOf(entry.textPath);
        if (existing >= 0) candidates.splice(existing, 1);
        candidates.unshift(entry.textPath);
      }
      for (const url of candidates) {
        if (controller.signal.aborted) return;
        try {
          const text = await loadLyricsText(url);
          if (controller.signal.aborted) return;
          if (text && text.trim()) {
            setLyrics({ trackId, status: "loaded", text });
            return;
          }
        } catch (fetchError) {
          if (fetchError?.name === "AbortError") return;
        }
      }
      if (!controller.signal.aborted) setLyrics({ trackId, status: "missing", text: "" });
    })();

    return () => controller.abort();
  }, [currentTrack?.id, currentTrack?.src, isLyricsOpen]);

  useEffect(() => {
    manualLyricsScrollRef.current = false;
    setManualLyricsScroll(false);
    setLyricsTranslateY(0);
    if (lyricsReturnTimerRef.current) {
      window.clearTimeout(lyricsReturnTimerRef.current);
      lyricsReturnTimerRef.current = null;
    }
    if (lyricsScrollRef.current) lyricsScrollRef.current.scrollTop = 0;
  }, [currentTrack?.id, isPlayerViewOpen, isLyricsOpen]);

  useEffect(() => {
    if (
      !isLyricsOpen
      || lyrics.status !== "loaded"
      || lyrics.trackId !== currentTrack?.id
      || manualLyricsScrollRef.current
      || activeLyricsIndex < 0
      || !hasSyncedLyrics
    ) {
      return;
    }

    const container = lyricsScrollRef.current;
    const line = lyricsLineRefs.current[activeLyricsIndex];
    const wrap = lyricsTextWrapRef.current;
    if (!container || !line || !wrap) return;

    const containerHeight = container.clientHeight;
    const lineCenter = line.offsetTop + line.offsetHeight / 2;
    setLyricsTranslateY(containerHeight * 0.46 - lineCenter);
  }, [activeLyricsIndex, currentTrack?.id, isLyricsOpen, lyrics.status, lyrics.trackId, manualLyricsScroll, hasSyncedLyrics]);

  const handleLyricsWheel = (event) => {
    if (!hasSyncedLyrics) return;
    event.preventDefault();
    if (!manualLyricsScrollRef.current) {
      manualLyricsScrollRef.current = true;
      setManualLyricsScroll(true);
    }
    setLyricsTranslateY((value) => value - event.deltaY);
    if (lyricsReturnTimerRef.current) window.clearTimeout(lyricsReturnTimerRef.current);
    lyricsReturnTimerRef.current = window.setTimeout(() => {
      manualLyricsScrollRef.current = false;
      setManualLyricsScroll(false);
      lyricsReturnTimerRef.current = null;
    }, 3000);
  };

  const handleLyricsTouchStart = (event) => {
    if (!hasSyncedLyrics) return;
    const touch = event.touches?.[0];
    if (touch) lyricsTouchStartYRef.current = touch.clientY;
  };

  const handleLyricsTouchMove = (event) => {
    if (!hasSyncedLyrics) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    event.preventDefault();
    const delta = (lyricsTouchStartYRef.current ?? touch.clientY) - touch.clientY;
    lyricsTouchStartYRef.current = touch.clientY;
    if (!manualLyricsScrollRef.current) {
      manualLyricsScrollRef.current = true;
      setManualLyricsScroll(true);
    }
    setLyricsTranslateY((value) => value - delta);
    if (lyricsReturnTimerRef.current) window.clearTimeout(lyricsReturnTimerRef.current);
    lyricsReturnTimerRef.current = window.setTimeout(() => {
      manualLyricsScrollRef.current = false;
      setManualLyricsScroll(false);
      lyricsReturnTimerRef.current = null;
    }, 3000);
  };

  const pauseLyricsAutoScroll = () => {
    if (manualLyricsScrollRef.current) return;
    manualLyricsScrollRef.current = true;
    setManualLyricsScroll(true);
  };

  const returnLyricsToCurrentTime = () => {
    if (lyricsReturnTimerRef.current) {
      window.clearTimeout(lyricsReturnTimerRef.current);
      lyricsReturnTimerRef.current = null;
    }
    manualLyricsScrollRef.current = false;
    setManualLyricsScroll(false);
    const container = lyricsScrollRef.current;
    if (!container) return;

    if (activeLyricsIndex >= 0) {
      const activeLine = container.querySelector(`[data-lyrics-index="${activeLyricsIndex}"]`);
      activeLine?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    // Unsynchronised lyrics: fall back to proportional scroll.
    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    const progress = duration > 0 ? Math.min(Math.max(currentTime / duration, 0), 1) : 0;
    container.scrollTo({ top: maxScroll * progress, behavior: "smooth" });
  };

  const handleLyricsLineClick = (time) => {
    if (!Number.isFinite(time)) return;
    manualLyricsScrollRef.current = false;
    setManualLyricsScroll(false);
    seek(time);
  };

  const handleLyricsKeyDown = (event) => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) {
      pauseLyricsAutoScroll();
    }
  };

  const toggleLyrics = () => {
    if (isMobilePlayer) {
      // On the mobile player the lyrics replace the artwork inside the open
      // fullscreen sheet; do not close the sheet itself.
      setIsLyricsOpen((open) => !open);
      return;
    }
    if (isLyricsOpen) {
      closePlayerView();
      return;
    }
    if (isFullscreenOpen) closeExpanded();
    setIsLyricsOpen(true);
  };

  useEffect(() => {
    if (!isLyricsClosing) return undefined;
    const timer = window.setTimeout(() => {
      setIsLyricsClosing(false);
      setIsLyricsOpen(false);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [isLyricsClosing]);

  const onSeek = (eventOrValue) => {
    const value =
      typeof eventOrValue === "number"
        ? eventOrValue
        : Number(eventOrValue?.target?.value);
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
      artworkButtonRef.current?.classList.remove("is-artwork-dragging", "is-artwork-lifted");
      artworkDraggingRef.current = false;
      artworkMovedRef.current = false;
      tiltRef.current = { x: 0, y: 0, targetX: 0, targetY: 0 };
      return undefined;
    }

    const animate = () => {
      const tilt = tiltRef.current;
      const easing = artworkDraggingRef.current ? 0.18 : 0.1;
      tilt.x += (tilt.targetX - tilt.x) * easing;
      tilt.y += (tilt.targetY - tilt.y) * easing;
      if (artworkRef.current) {
        artworkRef.current.style.transform =
          `rotateY(${tilt.x.toFixed(3)}deg) rotateX(${tilt.y.toFixed(3)}deg)`;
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
    artworkButtonRef.current?.classList.add("is-artwork-dragging");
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
    artworkButtonRef.current?.classList.remove("is-artwork-dragging");
    if (!artworkMovedRef.current) {
      artworkButtonRef.current?.classList.add("is-artwork-lifted");
    }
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
    if (isFullscreenOpen) {
      artworkButtonRef.current?.classList.add("is-artwork-lifted");
      return;
    }
    closePlayerView();
  }, [closePlayerView, isFullscreenOpen]);

  const panelCollapsed = !playerPanelOpen && !isPlayerViewOpen;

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
        panelOpen={playerPanelOpen}
        onOpenPanel={() => setPlayerPanelOpen(true)}
        onClosePanel={() => setPlayerPanelOpen(false)}
      />
    );
  }

  return (
    <>
      {!playerPanelOpen ? (
        <button
          type="button"
          className="player-tab"
          onClick={() => setPlayerPanelOpen(true)}
          aria-label="Открыть плеер"
        >
          <span className="player-tab__line" aria-hidden="true" />
        </button>
      ) : null}

      <div
        className={`player-bar${isFullscreenOpen ? " is-fullscreen is-overlay" : ""}${isPlayerViewOpen && !playerBarVisible ? " is-fullscreen-hidden" : ""}${panelCollapsed ? " is-collapsed" : ""}`}
        role="region"
        aria-label="Плеер"
        aria-hidden={panelCollapsed}
        inert={panelCollapsed}
        onFocusCapture={isPlayerViewOpen ? revealPlayerBar : undefined}
      >
        {playerPanelOpen && !isPlayerViewOpen ? (
          <button
            type="button"
            className="player-sheet-handle"
            onClick={() => setPlayerPanelOpen(false)}
            aria-label="Свернуть плеер"
          >
            <span className="player-sheet-handle__line" aria-hidden="true" />
          </button>
        ) : null}

        <button
          ref={playerBarMainRef}
          type="button"
          className="player-bar-main"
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
            data-tooltip="Текст песни"
          >
            <LyricsIcon />
          </button>
          <PlayerVolume volume={volume} setVolume={setVolume} />
        </div>

        {error ? <p className="player-error">{error}</p> : null}
      </div>

      {isFullscreenOpen ? (
        <div
          className={`player-fullscreen${currentTrack?.releaseType === "single" ? " is-single" : ""}${isAv2Artwork ? " is-av2" : ""}`}
          role="region"
          aria-label="Полноэкранный режим плеера"
          style={{ "--player-dominant-color": dominantColor }}
        >
          <button
            type="button"
            className={`player-fullscreen-close${playerBarVisible ? "" : " is-hidden"}`}
            onClick={closePlayerView}
            aria-label="Закрыть полноэкранный режим"
            title="Закрыть полноэкранный режим"
          >
            <span aria-hidden="true" />
          </button>
          <section className="player-fullscreen-main">
            <div className="player-fullscreen-artwork-stage">
              <div className="player-fullscreen-artwork-frame">
                <button
                  ref={artworkButtonRef}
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
              </div>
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
          </section>
        </div>
      ) : null}

      {isLyricsOpen ? (
        <div
          className={`player-lyrics-modal${isLyricsClosing ? " is-closing" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label="Текст песни"
          onClick={(event) => {
            if (event.target === event.currentTarget) closePlayerView();
          }}
        >
          <div className="player-lyrics-modal-panel">
            <button
              type="button"
              className="player-lyrics-modal-close"
              onClick={closePlayerView}
              aria-label="Закрыть текст песни"
              title="Закрыть текст песни"
            >
              <span aria-hidden="true" />
            </button>
            <div className="player-lyrics-modal-left">
              <div className="player-fullscreen-artwork-frame">
                {artwork ? (
                  <img
                    ref={lyricsArtworkRef}
                    src={artwork}
                    alt=""
                    className="player-fullscreen-artwork"
                    draggable={false}
                    onDragStart={(event) => event.preventDefault()}
                  />
                ) : null}
                <div className="player-fullscreen-artwork-overlay">
                  <div className="player-fullscreen-artwork-row">
                    <button
                      type="button"
                      className="player-fullscreen-artwork-control"
                      onClick={prev}
                      disabled={!hasPrev}
                      aria-label="Предыдущий трек"
                      title="Предыдущий трек"
                    >
                      <PrevTrackIcon />
                    </button>
                    <button
                      type="button"
                      className="player-fullscreen-artwork-control is-primary"
                      onClick={toggle}
                      aria-label={isPlaying ? "Пауза" : "Воспроизвести"}
                      title={isPlaying ? "Пауза" : "Слушать"}
                    >
                      {isPlaying ? <span className="icon-pause" aria-hidden="true" /> : <span className="icon-play" aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      className="player-fullscreen-artwork-control"
                      onClick={next}
                      disabled={!hasNext}
                      aria-label="Следующий трек"
                      title="Следующий трек"
                    >
                      <NextTrackIcon />
                    </button>
                  </div>
                  <div className="player-fullscreen-artwork-row player-fullscreen-artwork-row--secondary">
                    <ModeButton active={shuffleEnabled} onClick={toggleShuffle} label="Случайный порядок">
                      <ShuffleIcon />
                    </ModeButton>
                    <div className="player-speed" ref={speedRef}>
                      <button
                        type="button"
                        className={`player-speed-button${playbackRate !== 1 ? " is-active" : ""}${speedMenuOpen ? " is-open" : ""}`}
                        onClick={() => setSpeedMenuOpen((open) => !open)}
                        aria-label="Скорость воспроизведения"
                        title="Скорость воспроизведения"
                        aria-expanded={speedMenuOpen}
                        aria-pressed={playbackRate !== 1}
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
                    <ModeButton active={repeatOne} onClick={toggleRepeatOne} label="Повторять трек" className="player-repeat-button">
                      <RepeatOneIcon />
                    </ModeButton>
                  </div>
                </div>
              </div>
              <div className="player-lyrics-meta">
                <span className="player-fullscreen-track-title">{displayTitle}</span>
                {displayArtist ? <span className="player-fullscreen-artist">{displayArtist}</span> : null}
                <div ref={lyricsSeekRef} className="player-lyrics-seek">
                  <div className="player-bar-seek-wrap">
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
                      style={{ "--seek-progress": `${(duration > 0 ? Math.min(Math.max(currentTime / duration, 0), 1) : 0) * 100}%` }}
                    />
                  </div>
                  <div className="player-lyrics-seek-times">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration || undefined)}</span>
                  </div>
                </div>
              </div>
            </div>
            <aside
              ref={lyricsScrollRef}
              className="player-fullscreen-lyrics"
              aria-label="Текст песни"
              tabIndex={0}
              onWheel={handleLyricsWheel}
              onTouchStart={handleLyricsTouchStart}
              onTouchMove={handleLyricsTouchMove}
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
                  <div
                    className="player-fullscreen-lyrics-text"
                    ref={lyricsTextWrapRef}
                    style={{ transform: `translateY(${lyricsTranslateY}px)` }}
                  >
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
                        const className = `player-fullscreen-lyrics-line${stateClass}${hasSyncedLyrics && timed ? " is-clickable" : ""}`;
                        if (!timed) {
                          return (
                            <p
                              key={index}
                              className={className}
                              data-lyrics-index={index}
                              ref={(element) => {
                                lyricsLineRefs.current[index] = element;
                              }}
                            >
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
                            ref={(element) => {
                              lyricsLineRefs.current[index] = element;
                            }}
                            onClick={() => {
                              handleLyricsLineClick(line.time);
                              if (lyricsReturnTimerRef.current) {
                                window.clearTimeout(lyricsReturnTimerRef.current);
                                lyricsReturnTimerRef.current = null;
                              }
                              manualLyricsScrollRef.current = false;
                              setManualLyricsScroll(false);
                            }}
                          >
                            {line.text}
                          </button>
                        );
                      })
                    ) : (
                      <p className="player-fullscreen-lyrics-line is-unsynced">{lyrics.text}</p>
                    )}
                  </div>
                </>
              ) : (
                <p>Текст песни пока отсутствует</p>
              )}
            </aside>
          </div>
        </div>
      ) : null}
    </>
  );
}
