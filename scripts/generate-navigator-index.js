import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const musicDir = path.join(root, "public", "music");
const lyricsOut = path.join(musicDir, "lyrics-index.json");
const bestOut = path.join(musicDir, "best-index.json");

// Supported lyric text formats in priority order: LRC first, then TXT.
const LYRIC_FORMATS = [".lrc", ".txt"];

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(fullPath, files);
    else files.push(fullPath);
  }
  return files;
}

function parseTrackName(fileName) {
  const stem = fileName.replace(/\.[^.]+$/i, "");
  const numbered = stem.match(/^(\d+)(?:\s*[-.]\s*|\s+)(.+)$/u);
  const rest = numbered ? numbered[2] : stem;
  const separatorIndex = rest.indexOf(" - ");
  const artist = separatorIndex >= 0 ? rest.slice(0, separatorIndex) : null;
  const title = (separatorIndex >= 0 ? rest.slice(separatorIndex + 3) : rest)
    .trim()
    .replace(/\s*\((?:Стандарт|Standard)\)\s*$/iu, "");
  return { title, artist };
}

function toPublicPath(fullPath) {
  const relative = path.relative(path.join(root, "public"), fullPath);
  return `/${relative.split(path.sep).join("/")}`;
}

// Lyric files for one track share a folder and the leading track number. When
// there is no number, the whole file name is the key. A suffix such as
// " (Стандарт)" does not change the track key.
function trackKey(fileName) {
  const stem = fileName.replace(/\.[^.]+$/i, "");
  const numbered = stem.match(/^(\d+)(?:\s*[-.]\s*|\s+)/u);
  return numbered ? `#${Number(numbered[1])}` : stem.trim().toLowerCase();
}

function formatRank(fileName) {
  const rank = LYRIC_FORMATS.indexOf(path.extname(fileName).toLowerCase());
  return rank === -1 ? LYRIC_FORMATS.length : rank;
}

function collectLyrics() {
  const filesByDir = new Map();
  for (const file of walk(musicDir)) {
    if (!LYRIC_FORMATS.includes(path.extname(file).toLowerCase())) continue;
    const dir = path.dirname(file);
    if (!filesByDir.has(dir)) filesByDir.set(dir, []);
    filesByDir.get(dir).push(file);
  }

  const entries = [];
  for (const [dir, files] of filesByDir) {
    const audioByKey = new Map();
    for (const name of fs.readdirSync(dir)) {
      if (/\.mp3$/i.test(name)) audioByKey.set(trackKey(name), path.join(dir, name));
    }

    const filesByKey = new Map();
    for (const file of files) {
      const key = trackKey(path.basename(file));
      if (!filesByKey.has(key)) filesByKey.set(key, []);
      filesByKey.get(key).push(file);
    }

    for (const [key, candidates] of filesByKey) {
      // One lyric file per track: LRC wins over TXT, the others are ignored.
      candidates.sort((a, b) => formatRank(a) - formatRank(b) || a.localeCompare(b, "ru"));
      const file = candidates[0];
      const audio = audioByKey.get(key) || null;
      const relative = path.relative(musicDir, file);
      const segments = relative.split(path.sep);
      const yearMatch = segments.find((segment) => /^\d{4}$/.test(segment));
      const year = yearMatch ? Number(yearMatch) : null;
      const albumsIndex = segments.findIndex((segment) => segment.toLowerCase() === "albums");
      const singlesIndex = segments.findIndex((segment) => segment.toLowerCase() === "singles");
      const album = albumsIndex >= 0 ? segments[albumsIndex + 1] : null;
      const parsed = parseTrackName(path.basename(audio || file));

      entries.push({
        id: toPublicPath(file),
        title: parsed.title,
        artist: parsed.artist,
        year,
        album,
        releaseType: album ? "album" : singlesIndex >= 0 ? "single" : "single",
        textPath: toPublicPath(file),
        trackSrc: audio ? toPublicPath(audio) : null,
        format: path.extname(file).slice(1).toLowerCase(),
        text: fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""),
      });
    }
  }

  return entries.sort((a, b) => (a.year || 0) - (b.year || 0) || a.title.localeCompare(b.title, "ru"));
}

const lyrics = collectLyrics();

const bestDir = path.join(musicDir, "best");
const best = walk(bestDir)
  .filter((file) => /\.mp3$/i.test(file))
  .map((file, index) => {
    const parsed = parseTrackName(path.basename(file));
    return {
      id: `navigator-best-${index + 1}`,
      title: parsed.title,
      artist: parsed.artist,
      src: toPublicPath(file),
    };
  })
  .sort((a, b) => path.basename(a.src).localeCompare(path.basename(b.src), "ru", { numeric: true }));

fs.writeFileSync(lyricsOut, `${JSON.stringify(lyrics, null, 2)}\n`, "utf8");
fs.writeFileSync(bestOut, `${JSON.stringify(best, null, 2)}\n`, "utf8");
console.log(`Lyrics indexed: ${lyrics.length}`);
console.log(`Best tracks indexed: ${best.length}`);
