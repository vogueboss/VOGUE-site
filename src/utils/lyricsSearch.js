// Parsing and search helpers for the navigator "Поиск по тексту" section.

export const MIN_QUERY_LENGTH = 2;

export function normalizeLyricsText(value) {
  return String(value || "")
    .toLocaleLowerCase("ru")
    .replace(/ё/g, "е");
}

function toSeconds(first, second, third) {
  if (third !== undefined) return Number(first) * 3600 + Number(second) * 60 + Number(third);
  return Number(first) * 60 + Number(second);
}

// Timecode tokens: [01:13.00], (0:02 - 0:24), 00:01:13, 01:13, 1:13.50 ...
const LEADING_TIME =
  /^\s*(?:\[|\()?(\d{1,2}):(\d{2})(?::(\d{2}))?(?:[.,]\d{1,2})?(?:\]|\))?\s*(?:[—–-]\s*|:\s*)?/;
const INLINE_TIME =
  /\[\s*(\d{1,2}):(\d{2})(?::(\d{2}))?(?:[.,]\d{1,2})?\s*\]|\(\s*(\d{1,2}):(\d{2})(?::(\d{2}))?(?:[.,]\d{1,2})?\s*(?:[-–—]\s*\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,2})?\s*)?\)|\b(\d{1,2}):(\d{2})(?::(\d{2}))?(?:[.,]\d{1,2})?\b/g;
const FILE_NAME = /\.(?:mp3|txt|lrc|wav|m4a|flac|ogg)$/i;
const LABEL_LINE = /^[\p{L}\p{N} .&,'`()#-]{1,32}:\s*$/u;
// LRC metadata tags: [ar:...], [ti:...], [offset:...]
const LRC_META = /^\[[a-z][a-z0-9_-]*:[^\]]*\]$/i;
// Standard LRC time tag at the start of a line: [mm:ss.xx], [mm:ss.xxx], [mm:ss]
const LRC_TIME_TAG = /^\s*\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/;

function cleanLine(line) {
  return line
    .replace(/\s+/g, " ")
    .replace(/^[\s—–\-:;,.]+/, "")
    .replace(/[\s—–\-:;,]+$/, "")
    .trim();
}

// Converts a raw lyrics file into display lines. Timecodes are taken out of
// the text; a leading timecode becomes the line start time in seconds.
export function parseLyricsLines(text) {
  const result = [];
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line) continue;
    if (FILE_NAME.test(line)) continue;
    if (LRC_META.test(line)) continue;
    if (/^спикер(?:\s*\d+)?\s*[:?]?\s*$/iu.test(line)) continue;
    if (LABEL_LINE.test(line) && !/[.!?…]/.test(line)) continue;

    // LRC lines can carry one or more time tags before the text. Keep every
    // tag as a separate timed line and never show the tags as lyric text.
    let lrcRest = line;
    const lrcTimes = [];
    let lrcMatch = lrcRest.match(LRC_TIME_TAG);
    while (lrcMatch) {
      const fraction = lrcMatch[3] ? Number(`0.${lrcMatch[3]}`) : 0;
      lrcTimes.push(Number(lrcMatch[1]) * 60 + Number(lrcMatch[2]) + fraction);
      lrcRest = lrcRest.slice(lrcMatch[0].length);
      lrcMatch = lrcRest.match(LRC_TIME_TAG);
    }
    if (lrcTimes.length > 0) {
      const lrcText = cleanLine(lrcRest);
      if (!lrcText || !/\p{L}/u.test(lrcText)) continue;
      for (const lrcTime of lrcTimes) result.push({ time: lrcTime, text: lrcText });
      continue;
    }

    let time = null;
    const leading = line.match(LEADING_TIME);
    if (leading) {
      time = toSeconds(leading[1], leading[2], leading[3]);
      line = line.slice(leading[0].length);
    }

    let inlineTime = null;
    line = line.replace(INLINE_TIME, (...args) => {
      const groups = args.slice(1, 10);
      if (inlineTime === null) {
        if (groups[0] !== undefined) inlineTime = toSeconds(groups[0], groups[1], groups[2]);
        else if (groups[3] !== undefined) inlineTime = toSeconds(groups[3], groups[4], groups[5]);
        else if (groups[6] !== undefined) inlineTime = toSeconds(groups[6], groups[7], groups[8]);
      }
      return " ";
    });
    if (time === null && inlineTime !== null) time = inlineTime;

    line = cleanLine(line);
    if (!line || !/\p{L}/u.test(line)) continue;
    result.push({ time, text: line });
  }
  return result;
}

// Builds a regex source for the whole query as one phrase with word
// boundaries. "не" matches only the standalone word, not the letters inside
// "мне", "небо" or "конец". Cyrillic е/ё are treated as equal.
export function getPhrasePattern(query) {
  const chars = Array.from(String(query || "").trim().replace(/\s+/g, " "));
  if (chars.length === 0) return null;
  const parts = [];
  for (const ch of chars) {
    if (ch === " ") {
      parts.push("\\s+");
      continue;
    }
    const lower = ch.toLowerCase().replace(/ё/g, "е");
    parts.push(lower === "е" ? "[её]" : ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  }
  return `(?<![\\p{L}\\p{N}])${parts.join("")}(?![\\p{L}\\p{N}])`;
}

// Keeps the matched phrase inside a short window of its line, so long lines
// never hide the highlight behind truncation.
function windowAroundMatch(line, matchStart, matchEnd, maxLength, before) {
  if (line.length <= maxLength) return line;
  let start = Math.max(0, matchStart - before);
  let end = Math.max(matchEnd, start + maxLength);
  if (end > line.length) {
    end = line.length;
    start = Math.max(0, end - maxLength);
    if (start > matchStart) start = matchStart;
  }
  if (start > 0) {
    const space = line.indexOf(" ", start);
    if (space !== -1 && space < matchStart) start = space + 1;
  }
  if (end < line.length) {
    const space = line.lastIndexOf(" ", end);
    if (space > matchEnd) end = space;
  }
  let text = line.slice(start, end).trim();
  if (start > 0) text = `…${text}`;
  if (end < line.length) text = `${text}…`;
  return text;
}

// Returns null when the query is too short. Otherwise returns one result per
// matching release: the exact line with the phrase and the line right after it.
export function searchLyrics(index, query) {
  const raw = String(query || "").trim().replace(/\s+/g, " ");
  if (normalizeLyricsText(raw).length < MIN_QUERY_LENGTH) return null;
  const source = getPhrasePattern(raw);
  if (!source) return null;
  const pattern = new RegExp(source, "iu");
  const results = [];

  for (const entry of index) {
    const lines = parseLyricsLines(entry.text || "");
    if (lines.length === 0) continue;
    const matchIndex = lines.findIndex((line) => pattern.test(line.text));
    if (matchIndex === -1) continue;
    const matchedLine = lines[matchIndex];
    const match = pattern.exec(matchedLine.text);
    const snippet = [matchedLine];
    if (match) {
      const matchStart = match.index;
      const matchEnd = matchStart + match[0].length;
      snippet[0] = {
        ...matchedLine,
        text: windowAroundMatch(matchedLine.text, matchStart, matchEnd, 96, 32),
      };
    }
    const nextLine = lines[matchIndex + 1];
    if (nextLine) {
      snippet.push({
        ...nextLine,
        text: nextLine.text.length > 96 ? `${nextLine.text.slice(0, 96).trim()}…` : nextLine.text,
      });
    }
    let time = matchedLine.time;
    if (time === null) {
      for (let index = matchIndex - 1; index >= 0; index -= 1) {
        if (lines[index].time !== null) {
          time = lines[index].time;
          break;
        }
      }
    }
    results.push({
      entry,
      time,
      snippet,
    });
  }
  return results;
}

export function formatTimecode(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
