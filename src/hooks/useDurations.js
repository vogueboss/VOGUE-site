import { useEffect, useSyncExternalStore } from "react";
import { encodeMediaPath } from "../utils/media.js";

// Длительность определяется офлайн-скриптом scripts/generate-catalog.js
// (ffprobe) и хранится в discography.json как поле track.duration.
// Это единственный надёжный способ: браузерные <audio> при preload="metadata"
// часто не могут посчитать длительность VBR-MP3 без точных Xing-голов
// (получают NaN/Infinity или вовсе не дожидаются loadedmetadata), а при
// слабых соединениях запросы метаданных отваливаются по таймауту.
// Живой прогон через Audio остаётся только как запасной путь для треков,
// у которых duration не записан в каталоге.

const durations = new Map();
const listeners = new Set();
const queued = [];
const queuedSet = new Set();
let version = 0;
let busy = false;
let probe = null;

function emit() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function finishCurrent() {
  if (probe) {
    probe.removeAttribute("src");
    probe.load();
  }
  busy = false;
  pump();
}

function pump() {
  if (busy) return;

  while (queued.length > 0) {
    const src = queued.shift();
    queuedSet.delete(src);
    if (!durations.has(src)) {
      loadDuration(src);
      return;
    }
  }
}

const PROBE_TIMEOUT_MS = 20000;

function isValidDuration(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function loadDuration(src) {
  busy = true;
  if (!probe) {
    probe = new Audio();
    probe.preload = "metadata";
  }

  let settled = false;
  let timeoutId = null;

  const finish = (value) => {
    if (settled) return;
    settled = true;
    if (timeoutId !== null) window.clearTimeout(timeoutId);
    cleanup();
    // Отключаем проигрывание/загрузку, чтобы освободить соединение.
    probe.pause();
    probe.removeAttribute("src");
    probe.load();
    durations.set(src, value);
    emit();
    finishCurrent();
  };

  const onMeta = () => {
    // У некоторых MP3 duration приходит как NaN/Infinity на loadedmetadata —
    // ждём durationchange, но не дольше таймаута.
    if (isValidDuration(probe.duration)) {
      finish(probe.duration);
    }
  };

  const onDurationChange = () => {
    if (isValidDuration(probe.duration)) {
      finish(probe.duration);
    }
  };

  const onError = () => finish(null);

  const cleanup = () => {
    probe.removeEventListener("loadedmetadata", onMeta);
    probe.removeEventListener("durationchange", onDurationChange);
    probe.removeEventListener("error", onError);
  };

  probe.addEventListener("loadedmetadata", onMeta);
  probe.addEventListener("durationchange", onDurationChange);
  probe.addEventListener("error", onError);
  timeoutId = window.setTimeout(() => finish(null), PROBE_TIMEOUT_MS);
  probe.src = encodeMediaPath(src);
}

export function requestDuration(src) {
  if (!src || durations.has(src) || queuedSet.has(src)) return;
  queuedSet.add(src);
  queued.push(src);
  pump();
}

export function primeDurations(tracks) {
  let changed = false;
  for (const track of tracks ?? []) {
    if (!track?.src) continue;
    if (isValidDuration(track.duration) && !durations.has(track.src)) {
      durations.set(track.src, track.duration);
      changed = true;
    }
  }
  if (changed) emit();
}

// Отмечаем треки без записанной длительности как «не определена» сразу:
// иначе UI показывал бы «–:––» бесконечно и очередь живых пробников
// тянулась бы по всему сайту. Повторный прогон через Audio не делается.
export function markUnresolved(tracks) {
  let changed = false;
  for (const track of tracks ?? []) {
    if (!track?.src) continue;
    if (!isValidDuration(track.duration) && !durations.has(track.src)) {
      durations.set(track.src, null);
      changed = true;
    }
  }
  if (changed) emit();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return version;
}

export function useDuration(src) {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    // Длительность берётся из каталога (поле duration, посчитанное ffprobe).
    // Живой Audio-прогон запускаем только если записи нет вообще —
    // так не создаётся шторм из 106 параллельных запросов метаданных,
    // который при слабых соединениях давал «нет длительности» и ошибки.
    if (src && !durations.has(src)) requestDuration(src);
  }, [src]);

  if (!src || !durations.has(src)) return undefined;
  return durations.get(src);
}
