// Символы, которые безопасно оставлять в URL-пути без процентного кодирования:
// это под-делитимы RFC 3986, разрешённые в path, и одновременно те, которые
// decodeURI() НЕ декодирует из %XX-последовательностей (ECMA-262: uriReserved
// плюс "#"). Vite dev/preview разбирает путь запроса через decodeURI(): если
// закодировать такой символ, сервер увидит literal "%2C"/"%26" и не найдёт
// файл на диске — вместо MP3 отдастся index.html (SPA fallback, HTTP 200,
// text/html). Оставляем их сырыми: так их одинаково понимают и decodeURI() в
// dev-сервере, и обычные статические хосты в проде (nginx, GitHub Pages),
// которые пропускают разрешённые символы пути как есть.
//
// "?" и "#" из набора decodeURI() намеренно НЕ оставляем сырыми: браузер
// трактует их как начало query/fragment и обрывает путь, поэтому рабочего
// URL-представления для них не существует в принципе. Их кодируем — так хотя
// бы работает прод-хостинг. В библиотеке имён с "?" и "#" нет.
const PATH_SAFE_RAW = new Set(["&", "=", "+", ",", ";", ":", "@", "$"]);

function encodeSegment(segment) {
  let out = "";
  // Перебор по кодовым точкам: encodeURIComponent() на одиночном символе
  // корректно кодирует и суррогатные пары (эмодзи и т.п.).
  for (const char of segment) {
    out += PATH_SAFE_RAW.has(char) ? char : encodeURIComponent(char);
  }
  return out;
}

export function encodeMediaPath(src) {
  return src
    .split("/")
    .map((segment) => (segment ? encodeSegment(segment) : segment))
    .join("/");
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "–:––";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function padIndex(index) {
  return String(index).padStart(2, "0");
}

export const PLAYBACK_SPEEDS = [1, 1.2, 1.4];

export function formatSpeed(rate) {
  return `${rate}x`;
}
