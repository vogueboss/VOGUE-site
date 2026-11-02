import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flattenQueue, getCatalog } from "../data/catalog.js";
import { encodeMediaPath } from "../utils/media.js";
import { markUnresolved, primeDurations } from "../hooks/useDurations.js";

const PlayerContext = createContext(null);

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
  const queue = useMemo(() => flattenQueue(catalog), [catalog]);
  const queueGroups = useMemo(() => {
    const indexesById = new Map(queue.map((track, index) => [track.id, index]));
    return catalog.years
      .flatMap((year) => [...year.albums.map((album) => album.tracks), year.singles])
      .map((tracks) => tracks.map((track) => indexesById.get(track.id)).filter((index) => index !== undefined))
      .filter((indexes) => indexes.length > 0);
  }, [catalog, queue]);
  const groupByIndex = useMemo(() => {
    const groups = Array(queue.length);
    for (const group of queueGroups) {
      for (const index of group) groups[index] = group;
    }
    return groups;
  }, [queueGroups, queue.length]);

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
  const advancePlaybackRef = useRef(null);
  const cancelPendingPlayRef = useRef(null);
  const pendingResumeRef = useRef(false);
  const lastErrorSrcRef = useRef(null);
  const retriedSrcRef = useRef(null);
  const shuffleEnabledRef = useRef(false);
  const repeatOneRef = useRef(false);
  const shuffleOrderRef = useRef([]);
  const shuffleGroupRef = useRef(null);
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [repeatOne, setRepeatOne] = useState(false);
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
      } else {
        audio.currentTime = 0;
      }

      if (shuffleEnabledRef.current) {
        const group = groupByIndex[index];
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
    [groupByIndex, queue],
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
    setRepeatOne(enabled);
  }, []);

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
    const current = indexRef.current;
    if (!shuffleEnabledRef.current) {
      const upcoming = current + 1;
      if (upcoming < queue.length) {
        playAt(upcoming);
        return true;
      }
      return false;
    }

    const group = groupByIndex[current];
    if (!group) {
      if (current < 0 && queue[0]) {
        playAt(0);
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
      playAt(order[cursor + 1]);
      return true;
    }

    order = shuffleIndexes(group, null, current);
    shuffleGroupRef.current = group;
    shuffleOrderRef.current = order;
    playAt(order[0]);
    return true;
  }, [groupByIndex, playAt, queue]);

  const prev = useCallback(() => {
    const audio = audioRef.current;
    if (!shuffleEnabledRef.current && audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    if (shuffleEnabledRef.current) {
      const current = indexRef.current;
      const group = groupByIndex[current];
      if (!group) return;
      let order = shuffleOrderRef.current;
      if (shuffleGroupRef.current !== group || !order.includes(current)) {
        order = shuffleIndexes(group, current);
        shuffleGroupRef.current = group;
        shuffleOrderRef.current = order;
      }
      const cursor = order.indexOf(current);
      if (cursor > 0) {
        playAt(order[cursor - 1]);
      }
      return;
    }
    const previous = indexRef.current - 1;
    if (previous >= 0) playAt(previous);
  }, [groupByIndex, playAt]);

  useEffect(() => {
    advancePlaybackRef.current = next;
  }, [next]);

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
  const openExpanded = useCallback(() => setExpanded(true), []);
  const closeExpanded = useCallback(() => setExpanded(false), []);

  const currentTrack = currentIndex >= 0 ? queue[currentIndex] : null;
  const currentShuffleGroup = shuffleEnabled ? groupByIndex[currentIndex] : null;
  const currentShuffleCursor = shuffleEnabled && shuffleGroupRef.current === currentShuffleGroup
    ? shuffleOrderRef.current.indexOf(currentIndex)
    : -1;
  const hasNext = shuffleEnabled
    ? currentIndex >= 0 && Boolean(currentShuffleGroup?.length)
    : currentIndex >= 0 && currentIndex < queue.length - 1;
  const hasPrev = shuffleEnabled
    ? currentShuffleCursor > 0
    : currentIndex > 0 || (currentTrack && currentTime > 0);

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
    shuffleEnabled,
    repeatOne,
    hasNext,
    hasPrev,
    playTrack,
    toggle,
    next,
    prev,
    toggleShuffle,
    toggleRepeatOne,
    seek,
    setVolume,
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
