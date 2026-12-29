import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flattenQueue, getCatalog } from "../data/catalog.js";
import { encodeMediaPath } from "../utils/media.js";
import { markUnresolved, primeDurations } from "../hooks/useDurations.js";

const PlayerContext = createContext(null);

const VOLUME_STORAGE_KEY = "vogue-stem-volume-level";
const DEFAULT_VOLUME_LEVEL = 3;
const MAX_VOLUME_LEVEL = 5;

// STEM volume has six levels (0-5). The saved value is an integer level.
function readStoredVolumeLevel() {
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw === null) return null;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0 || value > MAX_VOLUME_LEVEL) return null;
    return value;
  } catch {
    return null;
  }
}

function getInitialVolumeLevel() {
  const stored = typeof window === "undefined" ? null : readStoredVolumeLevel();
  return stored === null ? DEFAULT_VOLUME_LEVEL : stored;
}

function shuffleIndexes(indexes, firstIndex = null, avoidFirstIndex = null) {
  const shuffled = [...indexes];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  if (firstIndex !== null) {
    const firstPosition = shuffled.indexOf(firstIndex);
    if (firstPosition >= 0) {
      shuffled.splice(firstPosition, 1);
      shuffled.unshift(firstIndex);
    }
  } else if (shuffled.length > 1 && shuffled[0] === avoidFirstIndex) {
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }

  return shuffled;
}

export function PlayerProvider({ children }) {
  const catalog = getCatalog();
  const catalogQueue = useMemo(() => flattenQueue(catalog), [catalog]);
  const catalogGroupByIndex = useMemo(() => {
    const indexesById = new Map(catalogQueue.map((track, index) => [track.id, index]));
    return catalog.years
      .flatMap((year) => [...year.albums.map((album) => album.tracks), year.singles])
      .map((tracks) => tracks.map((track) => indexesById.get(track.id)).filter((index) => index !== undefined))
      .filter((indexes) => indexes.length > 0)
      .reduce((groups, indexes) => {
        indexes.forEach((index) => { groups[index] = indexes; });
        return groups;
      }, Array(catalogQueue.length));
  }, [catalog, catalogQueue]);
  const groupByQueueId = useCallback(() => catalogGroupByIndex, [catalogGroupByIndex]);
  const [activeQueueId, setActiveQueueId] = useState("catalog");
  const activeQueueIdRef = useRef("catalog");
  // Temporary "best tracks" queue (navigator top chart): the same catalog
  // track objects in the chart order, so next/prev play the chart in order.
  const bestQueueRef = useRef(null);
  const queueById = useCallback((queueId) => {
    if (queueId === "best" && bestQueueRef.current?.length) return bestQueueRef.current;
    return catalogQueue;
  }, [catalogQueue]);
  const queue = catalogQueue;
  const groupByIndex = groupByQueueId(activeQueueId);

  // Длительности из каталога (ffprobe) засасываем в общий store до рендера
  // списков: треки сразу показывают корректное время, живые Audio-пробники
  // больше не запускаются массово и не создают шторм запросов.
  useMemo(() => {
    primeDurations(catalogQueue);
    markUnresolved(catalogQueue);
  }, [catalogQueue]);
  const audioRef = useRef(null);
  const indexRef = useRef(-1);
  const playAtRef = useRef(null);
  const advancePlaybackRef = useRef(null);
  const cancelPendingPlayRef = useRef(null);
  const pendingResumeRef = useRef(false);
  // Намерение пользователя: true — играть, false — пауза. Автоматические
  // запуски (ожидание loadeddata, таймер, повтор после ошибки) сверяются с ним,
  // чтобы пауза никогда не была отменена без действия пользователя.
  const playIntentRef = useRef(false);
  const lastErrorSrcRef = useRef(null);
  const retriedSrcRef = useRef(null);
  const shuffleEnabledRef = useRef(false);
  const repeatOneRef = useRef(false);
  const repeatAllRef = useRef(false);
  const playbackRateRef = useRef(1);
  const shuffleOrderRef = useRef([]);
  const shuffleGroupRef = useRef(null);
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [repeatOne, setRepeatOne] = useState(false);
  const [repeatMode, setRepeatMode] = useState("off");
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volumeLevel, setVolumeLevelState] = useState(getInitialVolumeLevel);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const audio = new Audio();
    // preload=auto: метаданные (в т.ч. duration) начинают грузиться сразу,
    // без этого при первом клике play() может бросить NotAllowedError/AbortError,
    // а в панели плеера показывается 0:00 до начала загрузки.
    audio.preload = "auto";
    // Restore the saved STEM volume level without writing it back.
    audio.volume = getInitialVolumeLevel() / MAX_VOLUME_LEVEL;
    audio.playbackRate = 1;
    audio.preservesPitch = false;
    audio.webkitPreservesPitch = false;
    audio.mozPreservesPitch = false;
    audioRef.current = audio;

    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      if (repeatOneRef.current) {
        const trackIndex = indexRef.current;
        try {
          audio.currentTime = 0;
          setCurrentTime(0);
          setError(null);
          pendingResumeRef.current = false;
          const restart = audio.play();
          restart?.catch((err) => {
            if (err?.name === "AbortError" || indexRef.current !== trackIndex) return;
            if (err?.name === "NotAllowedError") {
              pendingResumeRef.current = true;
              setError("Воспроизведение заблокировано браузером. Нажмите Play ещё раз.");
            } else {
              setError("Не удалось запустить повтор трека.");
            }
            setIsPlaying(false);
          });
        } catch {
          setError("Не удалось запустить повтор трека.");
          setIsPlaying(false);
        }
      } else {
        if (advancePlaybackRef.current?.() === false) setIsPlaying(false);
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
          if (!playIntentRef.current) return;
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
    (index, targetQueue = queue, targetQueueId = activeQueueId, autoplay = true) => {
      const audio = audioRef.current;
      const track = targetQueue[index];
      if (!audio || !track) return;

      activeQueueIdRef.current = targetQueueId;
      setActiveQueueId(targetQueueId);
      indexRef.current = index;
      setCurrentIndex(index);
      setError(null);
      setCurrentTime(0);
      pendingResumeRef.current = false;
      playIntentRef.current = autoplay;
      if (cancelPendingPlayRef.current) {
        cancelPendingPlayRef.current();
        cancelPendingPlayRef.current = null;
      }

      const nextSrc = encodeMediaPath(track.src);
      const absolute = new URL(nextSrc, window.location.origin).href;
      if (audio.src !== absolute) {
        audio.src = nextSrc;
      } else {
        audio.currentTime = 0;
      }
      audio.playbackRate = playbackRateRef.current;
      audio.preservesPitch = false;
      audio.webkitPreservesPitch = false;
      audio.mozPreservesPitch = false;

      if (shuffleEnabledRef.current && targetQueueId !== "best") {
        const group = groupByQueueId(targetQueueId)[index];
        const order = shuffleOrderRef.current;
        if (group && (shuffleGroupRef.current !== group || !order.includes(index))) {
          shuffleGroupRef.current = group;
          shuffleOrderRef.current = shuffleIndexes(group, index);
        }
      }

      // Не запускаем play() до готовности метаданных: вызов на пустом буфере
      // прерывается (AbortError) или блокируется политикой браузера и даёт
      // ложное «Воспроизведение заблокировано браузером». Ждём loadeddata
      // (короткий таймаут — на случай медленной сети), затем играем.
      let cancelled = false;
      let waitTimer = null;
      function cleanupPending() {
        audio.removeEventListener("loadeddata", onReady);
        if (waitTimer !== null) {
          window.clearTimeout(waitTimer);
          waitTimer = null;
        }
      }
      function startPlayback() {
        cleanupPending();
        // Пауза пользователя или смена трека отменяют отложенный запуск.
        if (cancelled || !playIntentRef.current || !audio.paused) return;
        const promise = audio.play();
        if (promise) {
          promise.catch((err) => {
            if (cancelled || err?.name === "AbortError") return;
            if (err?.name === "NotAllowedError") {
              // Браузер заблокировал автоплей. Запоминаем намерение:
              // следующее нажатие Play (жест пользователя) продолжит трек
              // с начала без повторной загрузки.
              playIntentRef.current = false;
              pendingResumeRef.current = true;
              audio.currentTime = 0;
              setError("Воспроизведение заблокировано браузером. Нажмите Play ещё раз.");
            } else if (err?.name !== "NotSupportedError") {
              // Ошибки загрузки/декодирования ловит обработчик события error.
              setError("Не удалось запустить воспроизведение. Нажмите Play ещё раз.");
            }
          });
        }
      }

      function onReady() {
        startPlayback();
      }

      if (!autoplay) {
        // Track switching while paused loads the new track without starting it,
        // and switches the light logic back to the paused display.
        audio.pause();
      } else if (audio.readyState >= 2) {
        startPlayback();
      } else {
        audio.addEventListener("loadeddata", onReady);
        waitTimer = window.setTimeout(() => {
          cleanupPending();
          if (!cancelled && playIntentRef.current && audio.paused) startPlayback();
        }, 15000);
      }

      // Отменяем предыдущую ожидающую запуска попытку, если трек сменился.
      const prevCancel = cancelPendingPlayRef.current;
      cancelPendingPlayRef.current = () => {
        cancelled = true;
        cleanupPending();
        if (prevCancel) prevCancel();
      };
    },
    [activeQueueId, groupByQueueId, queue],
  );

  useEffect(() => {
    playAtRef.current = playAt;
  }, [playAt]);

  const toggleShuffle = useCallback(() => {
    const enabled = !shuffleEnabledRef.current;
    shuffleEnabledRef.current = enabled;
    setShuffleEnabled(enabled);
    shuffleOrderRef.current = [];
    shuffleGroupRef.current = null;
    if (enabled && indexRef.current >= 0) {
      const group = groupByIndex[indexRef.current];
      if (group) {
        shuffleGroupRef.current = group;
        shuffleOrderRef.current = shuffleIndexes(group, indexRef.current);
      }
    }
  }, [groupByIndex]);

  const toggleRepeatOne = useCallback(() => {
    const enabled = !repeatOneRef.current;
    repeatOneRef.current = enabled;
    repeatAllRef.current = false;
    setRepeatOne(enabled);
    setRepeatMode(enabled ? "one" : "off");
  }, []);

  const cycleRepeat = useCallback(() => {
    const current = repeatOneRef.current ? "one" : repeatAllRef.current ? "all" : "off";
    const nextMode = current === "off" ? "all" : current === "all" ? "one" : "off";
    repeatOneRef.current = nextMode === "one";
    repeatAllRef.current = nextMode === "all";
    setRepeatOne(nextMode === "one");
    setRepeatMode(nextMode);
  }, []);

  const playTrack = useCallback(
    (id, queueId = "catalog") => {
      const targetQueue = queueById(queueId);
      const index = targetQueue.findIndex((track) => track.id === id);
      if (index === -1) {
        setError("Трек не найден в каталоге.");
        return;
      }
      if (queueId === activeQueueIdRef.current && index === indexRef.current && audioRef.current) {
        if (audioRef.current.paused) {
          // Если предыдущая попытка была заблокирована автоплеем или сорвана
          // ошибкой загрузки, это нажатие — жест пользователя: возобновляем
          // без смены src. При повторной ошибке сработает обработчик события
          // error и запустит одну автоматическую перезагрузку файла.
          pendingResumeRef.current = false;
          playIntentRef.current = true;
          setError(null);
          audioRef.current.play().catch(() => {});
        } else {
          playIntentRef.current = false;
          if (cancelPendingPlayRef.current) {
            cancelPendingPlayRef.current();
            cancelPendingPlayRef.current = null;
          }
          audioRef.current.pause();
        }
        return;
      }
      playAt(index, targetQueue, queueId);
    },
    [playAt, queueById],
  );

  // Plays a track from an arbitrary list (used by the navigator top chart).
  // A click on the current track toggles pause/resume like playTrack does.
  const playFromQueue = useCallback(
    (tracks, startIndex = 0, queueId = "best") => {
      const list = Array.isArray(tracks) ? tracks.filter(Boolean) : [];
      if (list.length === 0) return;
      if (queueId === "best") bestQueueRef.current = list;
      const audio = audioRef.current;
      const index = Math.min(Math.max(startIndex, 0), list.length - 1);
      if (queueId === activeQueueIdRef.current && index === indexRef.current && audio) {
        if (audio.paused) {
          pendingResumeRef.current = false;
          playIntentRef.current = true;
          setError(null);
          audio.play().catch(() => {});
        } else {
          playIntentRef.current = false;
          if (cancelPendingPlayRef.current) {
            cancelPendingPlayRef.current();
            cancelPendingPlayRef.current = null;
          }
          audio.pause();
        }
        return;
      }
      playAt(index, list, queueId);
    },
    [playAt],
  );

  // Plays a catalog track and jumps to a given second (lyrics search results).
  // Clicking the track that is already loaded seeks it instead of toggling.
  const playTrackAt = useCallback(
    (id, seconds = 0, queueId = "catalog") => {
      const targetQueue = queueById(queueId);
      const index = targetQueue.findIndex((track) => track.id === id);
      if (index === -1) return;
      const audio = audioRef.current;
      const startAt = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
      if (queueId === activeQueueIdRef.current && index === indexRef.current && audio) {
        pendingResumeRef.current = false;
        playIntentRef.current = true;
        setError(null);
        const max = Number.isFinite(audio.duration) ? audio.duration : startAt;
        audio.currentTime = Math.min(startAt, max);
        setCurrentTime(audio.currentTime);
        if (audio.paused) audio.play().catch(() => {});
        return;
      }
      playAt(index, targetQueue, queueId);
      const target = audioRef.current;
      if (!target) return;
      const applySeek = () => {
        try {
          target.currentTime = startAt;
          setCurrentTime(startAt);
        } catch {
          // The media element is not ready yet; metadata will apply the seek.
        }
      };
      applySeek();
      if (target.readyState < 1) target.addEventListener("loadedmetadata", applySeek, { once: true });
    },
    [playAt, queueById],
  );

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    const queueId = activeQueueIdRef.current;
    const activeQueue = queueById(queueId);
    if (!audio) return;
    if (indexRef.current < 0) {
      if (activeQueue[0]) playAt(0, activeQueue, queueId);
      return;
    }
    if (audio.paused) {
      pendingResumeRef.current = false;
      playIntentRef.current = true;
      setError(null);
      audio.play().catch(() => {});
    } else {
      playIntentRef.current = false;
      if (cancelPendingPlayRef.current) {
        cancelPendingPlayRef.current();
        cancelPendingPlayRef.current = null;
      }
      audio.pause();
    }
  }, [playAt, queueById]);

  const next = useCallback((autoplay = true) => {
    const current = indexRef.current;
    const queueId = activeQueueIdRef.current;
    const activeQueue = queueById(queueId);
    const activeGroupByIndex = groupByQueueId(queueId);
    if (!shuffleEnabledRef.current || queueId === "best") {
      const upcoming = current + 1;
      if (upcoming < activeQueue.length) {
        playAt(upcoming, activeQueue, queueId, autoplay);
        return true;
      }
      if (activeQueue.length > 0) {
        playAt(0, activeQueue, queueId, autoplay);
        return true;
      }
      return false;
    }

    const group = activeGroupByIndex[current];
    if (!group) {
      if (current < 0 && activeQueue[0]) {
        playAt(0, activeQueue, queueId, autoplay);
        return true;
      }
      return false;
    }

    let order = shuffleOrderRef.current;
    if (shuffleGroupRef.current !== group || !order.includes(current)) {
      order = shuffleIndexes(group, current);
      shuffleGroupRef.current = group;
      shuffleOrderRef.current = order;
    }
    const cursor = order.indexOf(current);
    if (cursor >= 0 && cursor < order.length - 1) {
      playAt(order[cursor + 1], activeQueue, queueId, autoplay);
      return true;
    }

    order = shuffleIndexes(group, null, current);
    shuffleGroupRef.current = group;
    shuffleOrderRef.current = order;
    playAt(order[0], activeQueue, queueId, autoplay);
    return true;
  }, [groupByQueueId, playAt, queueById]);

  const prev = useCallback((autoplay = true) => {
    const audio = audioRef.current;
    const queueId = activeQueueIdRef.current;
    const activeQueue = queueById(queueId);
    const activeGroupByIndex = groupByQueueId(queueId);
    const shuffleOn = shuffleEnabledRef.current && queueId !== "best";
    if (!shuffleOn && audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (shuffleOn) {
      const current = indexRef.current;
      const group = activeGroupByIndex[current];
      if (!group) return;
      let order = shuffleOrderRef.current;
      if (shuffleGroupRef.current !== group || !order.includes(current)) {
        order = shuffleIndexes(group, current);
        shuffleGroupRef.current = group;
        shuffleOrderRef.current = order;
      }
      const cursor = order.indexOf(current);
      if (cursor > 0) {
        playAt(order[cursor - 1], activeQueue, queueId, autoplay);
      }
      return;
    }
    const previous = indexRef.current - 1;
    if (previous >= 0) {
      playAt(previous, activeQueue, queueId, autoplay);
    } else if (indexRef.current >= 0 && activeQueue.length > 0) {
      playAt(activeQueue.length - 1, activeQueue, queueId, autoplay);
    }
  }, [groupByQueueId, playAt, queueById]);

  useEffect(() => {
    // A finished track always starts the next one.
    advancePlaybackRef.current = () => next(true);
  }, [next]);

  const seek = useCallback((time) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(time)) return;
    audio.currentTime = Math.min(Math.max(time, 0), audio.duration || time);
    setCurrentTime(audio.currentTime);
  }, []);

  const setVolumeLevel = useCallback((value) => {
    const nextLevel = Math.min(Math.max(Math.round(Number(value) || 0), 0), MAX_VOLUME_LEVEL);
    setVolumeLevelState(nextLevel);
    if (audioRef.current) audioRef.current.volume = nextLevel / MAX_VOLUME_LEVEL;
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(nextLevel));
    } catch {
      // localStorage can be unavailable (private mode, quota); keep working without it.
    }
  }, []);
  const setPlaybackRate = useCallback((value) => {
    const nextRate = Number(value);
    if (!Number.isFinite(nextRate) || nextRate <= 0) return;
    playbackRateRef.current = nextRate;
    setPlaybackRateState(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
      audioRef.current.preservesPitch = false;
      audioRef.current.webkitPreservesPitch = false;
      audioRef.current.mozPreservesPitch = false;
    }
  }, []);
  const openExpanded = useCallback(() => setExpanded(true), []);
  const closeExpanded = useCallback(() => setExpanded(false), []);

  const activeQueue = queueById(activeQueueId);
  const currentTrack = currentIndex >= 0 ? activeQueue[currentIndex] : null;
  const currentShuffleGroup = shuffleEnabled ? groupByIndex[currentIndex] : null;
  const currentShuffleCursor = shuffleEnabled && shuffleGroupRef.current === currentShuffleGroup
    ? shuffleOrderRef.current.indexOf(currentIndex)
    : -1;
  const nextTrackIndex = shuffleEnabled
    ? (currentShuffleCursor >= 0
      ? shuffleOrderRef.current[currentShuffleCursor + 1] ?? null
      : (currentShuffleGroup?.[1] ?? null))
    : (currentIndex >= 0 ? currentIndex + 1 : 0);
  const nextTrack = nextTrackIndex !== null && nextTrackIndex >= 0
    ? activeQueue[nextTrackIndex]
    : null;
  const hasNext = shuffleEnabled
    ? currentIndex >= 0 && Boolean(currentShuffleGroup?.length)
    : currentIndex >= 0 && currentIndex < activeQueue.length - 1;
  const hasPrev = shuffleEnabled
    ? currentShuffleCursor > 0
    : currentIndex > 0 || (currentTrack && currentTime > 0);

  const value = {
    queue,
    covers: catalog.covers,
    currentTrack,
    nextTrack,
    currentIndex,
    isPlaying,
    currentTime,
    duration,
    volumeLevel,
    playbackRate,
    expanded,
    error,
    shuffleEnabled,
    repeatOne,
    repeatMode,
    hasNext,
    hasPrev,
    playTrack,
    playFromQueue,
    playTrackAt,
    toggle,
    next,
    prev,
    toggleShuffle,
    toggleRepeatOne,
    cycleRepeat,
    seek,
    setVolumeLevel,
    setPlaybackRate,
    openExpanded,
    closeExpanded,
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
