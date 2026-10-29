import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flattenQueue, getCatalog } from "../data/catalog.js";
import { encodeMediaPath } from "../utils/media.js";
import { markUnresolved, primeDurations } from "../hooks/useDurations.js";

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {
  const catalog = getCatalog();
  const queue = useMemo(() => flattenQueue(catalog), [catalog]);

  // Длительности из каталога (ffprobe) засасываем в общий store до рендера
  // списков: треки сразу показывают корректное время, живые Audio-пробники
  // больше не запускаются массово и не создают шторм запросов.
  useMemo(() => {
    primeDurations(queue);
    markUnresolved(queue);
  }, [queue]);
  const audioRef = useRef(null);
  const indexRef = useRef(-1);
  const playAtRef = useRef(null);
  const cancelPendingPlayRef = useRef(null);
  const pendingResumeRef = useRef(false);
  const lastErrorSrcRef = useRef(null);
  const retriedSrcRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.9);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const audio = new Audio();
    // preload=auto: метаданные (в т.ч. duration) начинают грузиться сразу,
    // без этого при первом клике play() может бросить NotAllowedError/AbortError,
    // а в панели плеера показывается 0:00 до начала загрузки.
    audio.preload = "auto";
    audio.volume = 0.9;
    audioRef.current = audio;

    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      const next = indexRef.current + 1;
      if (next < queue.length) {
        playAtRef.current?.(next);
      } else {
        setIsPlaying(false);
      }
    };
    const onError = () => {
      const failedSrc = audio.currentSrc || audio.src;
      // Разовые сетевые сбои на GitHub Pages (обрыв соединения при загрузке
      // больших файлов) дают MEDIA_ELEMENT_ERROR без реальной проблемы с
      // файлом. Для каждого src делаем одну автоматическую перезагрузку:
      // сбрасываем src, грузим файл заново и продолжаем играть.
      if (failedSrc && lastErrorSrcRef.current === failedSrc && retriedSrcRef.current !== failedSrc) {
        retriedSrcRef.current = failedSrc;
        window.setTimeout(() => {
          if ((audioRef.current ?? audio) !== audio) return;
          if (!audio.paused) return;
          audio.load();
          audio.play().catch(() => {});
        }, 800);
        return;
      }
      setError("Не удалось загрузить аудиофайл. Нажмите Play ещё раз.");
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("durationchange", onDuration);
    audio.addEventListener("loadedmetadata", onDuration);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      if (cancelPendingPlayRef.current) {
        cancelPendingPlayRef.current();
        cancelPendingPlayRef.current = null;
      }
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("durationchange", onDuration);
      audio.removeEventListener("loadedmetadata", onDuration);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, []);

  const playAt = useCallback(
    (index) => {
      const audio = audioRef.current;
      const track = queue[index];
      if (!audio || !track) return;

      indexRef.current = index;
      setCurrentIndex(index);
      setError(null);
      setCurrentTime(0);
      pendingResumeRef.current = false;
      if (cancelPendingPlayRef.current) {
        cancelPendingPlayRef.current();
        cancelPendingPlayRef.current = null;
      }

      const nextSrc = encodeMediaPath(track.src);
      const absolute = new URL(nextSrc, window.location.origin).href;
      if (audio.src !== absolute) {
        audio.src = nextSrc;
      }

      // Не запускаем play() до готовности метаданных: вызов на пустом буфере
      // прерывается (AbortError) или блокируется политикой браузера и даёт
      // ложное «Воспроизведение заблокировано браузером». Ждём loadeddata
      // (короткий таймаут — на случай медленной сети), затем играем.
      let cancelled = false;
      const startPlayback = () => {
        if (cancelled) return;
        const promise = audio.play();
        if (promise) {
          promise.catch((err) => {
            if (cancelled || err?.name === "AbortError") return;
            if (err?.name === "NotAllowedError") {
              // Браузер заблокировал автоплей. Запоминаем намерение:
              // следующее нажатие Play (жест пользователя) продолжит трек
              // с начала без повторной загрузки.
              pendingResumeRef.current = true;
              audio.currentTime = 0;
              setError("Воспроизведение заблокировано браузером. Нажмите Play ещё раз.");
            } else if (err?.name !== "NotSupportedError") {
              // Ошибки загрузки/декодирования ловит обработчик события error.
              setError("Не удалось запустить воспроизведение. Нажмите Play ещё раз.");
            }
          });
        }
      };

      const onReady = () => {
        audio.removeEventListener("loadeddata", onReady);
        startPlayback();
      };

      if (audio.readyState >= 2) {
        startPlayback();
      } else {
        audio.addEventListener("loadeddata", onReady);
        window.setTimeout(() => {
          audio.removeEventListener("loadeddata", onReady);
          if (!cancelled && audio.paused) startPlayback();
        }, 15000);
      }

      // Отменяем предыдущую ожидающую запуска попытку, если трек сменился.
      const prevCancel = cancelPendingPlayRef.current;
      cancelPendingPlayRef.current = () => {
        cancelled = true;
        audio.removeEventListener("loadeddata", onReady);
        if (prevCancel) prevCancel();
      };
    },
    [queue],
  );

  useEffect(() => {
    playAtRef.current = playAt;
  }, [playAt]);

  const playTrack = useCallback(
    (id) => {
      const index = queue.findIndex((track) => track.id === id);
      if (index === -1) {
        setError("Трек не найден в каталоге.");
        return;
      }
      if (index === indexRef.current && audioRef.current) {
        if (audioRef.current.paused) {
          // Если предыдущая попытка была заблокирована автоплеем или сорвана
          // ошибкой загрузки, это нажатие — жест пользователя: возобновляем
          // без смены src. При повторной ошибке сработает обработчик события
          // error и запустит одну автоматическую перезагрузку файла.
          pendingResumeRef.current = false;
          setError(null);
          audioRef.current.play().catch(() => {});
        } else {
          audioRef.current.pause();
        }
        return;
      }
      playAt(index);
    },
    [playAt, queue],
  );

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (indexRef.current < 0) {
      if (queue[0]) playAt(0);
      return;
    }
    if (audio.paused) {
      pendingResumeRef.current = false;
      setError(null);
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [playAt, queue]);

  const next = useCallback(() => {
    const upcoming = indexRef.current + 1;
    if (upcoming < queue.length) playAt(upcoming);
  }, [playAt, queue]);

  const prev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    const previous = indexRef.current - 1;
    if (previous >= 0) playAt(previous);
  }, [playAt]);

  const seek = useCallback((time) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(time)) return;
    audio.currentTime = Math.min(Math.max(time, 0), audio.duration || time);
    setCurrentTime(audio.currentTime);
  }, []);

  const setVolume = useCallback((value) => {
    const nextVolume = Math.min(Math.max(value, 0), 1);
    setVolumeState(nextVolume);
    if (audioRef.current) audioRef.current.volume = nextVolume;
  }, []);

  const currentTrack = currentIndex >= 0 ? queue[currentIndex] : null;
  const hasNext = currentIndex >= 0 && currentIndex < queue.length - 1;
  const hasPrev = currentIndex > 0 || (currentTrack && currentTime > 0);

  const value = {
    queue,
    covers: catalog.covers,
    currentTrack,
    currentIndex,
    isPlaying,
    currentTime,
    duration,
    volume,
    expanded,
    error,
    hasNext,
    hasPrev,
    playTrack,
    toggle,
    next,
    prev,
    seek,
    setVolume,
    openExpanded: () => setExpanded(true),
    closeExpanded: () => setExpanded(false),
  };

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const value = useContext(PlayerContext);
  if (!value) {
    throw new Error("usePlayer должен вызываться внутри PlayerProvider");
  }
  return value;
}
