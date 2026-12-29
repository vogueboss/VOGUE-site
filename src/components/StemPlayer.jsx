import { useCallback, useEffect, useRef, useState } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import "./stem-player.css";

const MAX_VOLUME_LEVEL = 5;
const FLASH_MS = 700;
const FLASH_STEP_MS = 120;

const SLITS = [
  { act: "vup", angle: 0, label: "Громче" },
  { act: "next", angle: 90, label: "Следующий трек" },
  { act: "vdn", angle: 180, label: "Тише" },
  { act: "prev", angle: 270, label: "Предыдущий трек" },
];

const PLAY_PATH = "M7 4v16l13-8z";
const PAUSE_PATH = "M7 4h3v16H7zM14 4h3v16h-3z";

export default function StemPlayer() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volumeLevel,
    setVolumeLevel,
    toggle,
    next,
    prev,
    seek,
  } = usePlayer();
  const [open, setOpen] = useState(false);

  const slitRefs = useRef([]);
  const expandRef = useRef(null);
  const centerRef = useRef(null);
  const flashRef = useRef({ act: null, at: 0 });
  const isPlayingRef = useRef(isPlaying);
  const volumeLevelRef = useRef(volumeLevel);
  const autoExpandedRef = useRef(false);

  isPlayingRef.current = isPlaying;
  volumeLevelRef.current = volumeLevel;

  // The player starts collapsed. The first time any track starts playing,
  // expand it automatically; after that the user controls the collapsed state.
  useEffect(() => {
    if (isPlaying && !autoExpandedRef.current) {
      autoExpandedRef.current = true;
      setOpen(true);
    }
  }, [isPlaying]);

  const triggerFlash = useCallback((act) => {
    flashRef.current = { act, at: performance.now() };
  }, []);

  // The light logic runs on requestAnimationFrame and writes classes directly
  // to the dot elements, so it does not re-render React on every frame.
  useEffect(() => {
    let rafId = 0;
    const tick = (now) => {
      const flash = flashRef.current;
      const flashing = Boolean(flash.act) && now - flash.at < FLASH_MS;

      for (let j = 0; j < SLITS.length; j += 1) {
        let level;
        if (flashing) {
          if (flash.act === "play") {
            level = j === Math.floor(now / FLASH_STEP_MS) % 4 ? MAX_VOLUME_LEVEL : 0;
          } else if (flash.act === "vup" || flash.act === "vdn") {
            level = j === 0 || j === 2 ? volumeLevelRef.current : 0;
          } else {
            const target = flash.act === "next" ? 1 : flash.act === "prev" ? 3 : -1;
            level = j === target ? MAX_VOLUME_LEVEL : 0;
          }
        } else if (isPlayingRef.current) {
          level = Math.round(
            2
            + 2.6
              * Math.abs(Math.sin(now / 180 + j * 1.7))
              * Math.abs(Math.sin(now / 530 + j)),
          );
        } else {
          level = j === 0 ? 1 : 0;
        }

        const button = slitRefs.current[j];
        if (!button) continue;
        const dots = button.children;
        for (let i = 0; i < dots.length; i += 1) {
          // DOM index 4 is the dot closest to the disc center; light from the
          // center outward: level N lights N dots.
          dots[i].classList.toggle("is-on", (4 - i) < level);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCollapse = (event) => {
    const keyboard = event?.detail === 0;
    setOpen(false);
    if (keyboard) {
      window.requestAnimationFrame(() => expandRef.current?.focus());
    } else if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const handleExpand = (event) => {
    const keyboard = event?.detail === 0;
    setOpen(true);
    if (keyboard) {
      window.requestAnimationFrame(() => centerRef.current?.focus());
    } else if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const handlePlay = () => {
    triggerFlash("play");
    toggle();
  };

  const handleNext = () => {
    triggerFlash("next");
    next(isPlayingRef.current);
  };

  const handlePrev = () => {
    triggerFlash("prev");
    prev(isPlayingRef.current);
  };

  const handleVolumeUp = () => {
    setVolumeLevel(Math.min(MAX_VOLUME_LEVEL, volumeLevelRef.current + 1));
    triggerFlash("vup");
  };

  const handleVolumeDown = () => {
    setVolumeLevel(Math.max(0, volumeLevelRef.current - 1));
    triggerFlash("vdn");
  };

  const title = currentTrack?.title || "VOGUE";
  const totalDuration = duration > 0
    ? duration
    : (Number.isFinite(currentTrack?.duration) ? currentTrack.duration : 0);
  const safeTime = totalDuration > 0
    ? Math.min(Math.max(currentTime, 0), totalDuration)
    : 0;
  const progress = totalDuration > 0 ? safeTime / totalDuration : 0;
  const progressPercent = `${(progress * 100).toFixed(2)}%`;

  const seekToRatio = (clientX, element) => {
    if (!currentTrack || !(totalDuration > 0)) return;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
    seek(ratio * totalDuration);
  };

  const handleBarClick = (event) => {
    seekToRatio(event.clientX, event.currentTarget);
  };

  const handleBarKeyDown = (event) => {
    if (!currentTrack || !(totalDuration > 0)) return;
    const step = event.shiftKey ? 15 : 5;
    let nextTime = null;

    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      nextTime = Math.min(totalDuration, safeTime + step);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      nextTime = Math.max(0, safeTime - step);
    } else if (event.key === "Home") {
      nextTime = 0;
    } else if (event.key === "End") {
      nextTime = totalDuration;
    }

    if (nextTime === null) return;
    event.preventDefault();
    seek(nextTime);
  };

  const handleSlitClick = (act) => {
    if (act === "vup") handleVolumeUp();
    else if (act === "vdn") handleVolumeDown();
    else if (act === "next") handleNext();
    else if (act === "prev") handlePrev();
  };

  return (
    <div className="stem-player">
      <div
        className={`stem-disc${open ? "" : " is-closed"}${isPlaying ? " is-playing" : ""}`}
      >
        <div
          className="stem-disc__content"
          aria-hidden={open ? undefined : "true"}
        >
          <button
            type="button"
            className="stem-hide"
            onClick={handleCollapse}
            aria-label="Свернуть плеер"
            title="Скрыть"
            tabIndex={open ? 0 : -1}
          />

          {SLITS.map((slit, index) => (
            <button
              key={slit.act}
              type="button"
              ref={(element) => {
                slitRefs.current[index] = element;
              }}
              className="stem-slit"
              style={{ transform: `rotate(${slit.angle}deg) translateY(-60px)` }}
              onClick={() => handleSlitClick(slit.act)}
              aria-label={slit.label}
              title={slit.label}
              tabIndex={open ? 0 : -1}
            >
              {[0, 1, 2, 3, 4].map((dot) => (
                <span key={dot} className="stem-dot" aria-hidden="true" />
              ))}
            </button>
          ))}

          <button
            type="button"
            ref={centerRef}
            className="stem-center"
            onClick={handlePlay}
            aria-label={isPlaying ? "Пауза" : "Воспроизвести"}
            title={isPlaying ? "Пауза" : "Воспроизвести"}
            tabIndex={open ? 0 : -1}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={isPlaying ? PAUSE_PATH : PLAY_PATH} />
            </svg>
          </button>

          <div className="stem-meta">
            <b className="stem-title">{title}</b>
            <div
              className="stem-bar"
              role="slider"
              tabIndex={open ? 0 : -1}
              aria-label="Перемотка"
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={Math.round(totalDuration)}
              aria-valuenow={Math.round(safeTime)}
              aria-disabled={currentTrack && totalDuration > 0 ? undefined : "true"}
              onClick={handleBarClick}
              onKeyDown={handleBarKeyDown}
            >
              <span
                className="stem-bar__fill"
                style={{ width: progressPercent }}
                aria-hidden="true"
              />
              <span
                className="stem-bar__knob"
                style={{ left: progressPercent }}
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          ref={expandRef}
          className="stem-expand"
          onClick={handleExpand}
          aria-label="Развернуть плеер"
          tabIndex={open ? -1 : 0}
          aria-hidden={open ? "true" : undefined}
        />
      </div>
    </div>
  );
}
