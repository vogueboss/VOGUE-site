import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const musicDir = path.join(root, "public", "music");
const lyricsOut = path.join(musicDir, "lyrics-index.json");
const bestOut = path.join(musicDir, "best-index.json");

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
  const stem = fileName.replace(/\.(?:txt|mp3)$/i, "");
  const numbered = stem.match(/^(\d+)(?:\s*[-.]\s*|\s+)(.+)$/u);
  const rest = numbered ? numbered[2] : stem;
  const separatorIndex = rest.indexOf(" - ");
  const artist = separatorIndex >= 0 ? rest.slice(0, separatorIndex) : null;
  const title = separatorIndex >= 0 ? rest.slice(separatorIndex + 3) : rest;
  return { title: title.trim(), artist };
}

function toPublicPath(fullPath) {
  const relative = path.relative(path.join(root, "public"), fullPath);
  return `/${relative.split(path.sep).join("/")}`;
}

const lyrics = walk(musicDir)
  .filter((file) => /\.txt$/i.test(file))
  .map((file) => {
    const relative = path.relative(musicDir, file);
    const segments = relative.split(path.sep);
    const yearMatch = segments.find((segment) => /^\d{4}$/.test(segment));
    const year = yearMatch ? Number(yearMatch) : null;
    const albumsIndex = segments.findIndex((segment) => segment.toLowerCase() === "albums");
    const singlesIndex = segments.findIndex((segment) => segment.toLowerCase() === "singles");
    const album = albumsIndex >= 0 ? segments[albumsIndex + 1] : null;
    const parsed = parseTrackName(path.basename(file));

    return {
      id: toPublicPath(file),
      title: parsed.title,
      artist: parsed.artist,
      year,
      album,
      releaseType: album ? "album" : singlesIndex >= 0 ? "single" : "single",
      textPath: toPublicPath(file),
      text: fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""),
    };
  })
  .sort((a, b) => (a.year || 0) - (b.year || 0) || a.title.localeCompare(b.title, "ru"));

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
