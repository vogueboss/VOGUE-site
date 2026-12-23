import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const YEARS = [2021, 2022, 2023, 2024, 2025, 2026];
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const musicDir = path.join(root, "public", "music");
const coversDir = path.join(root, "public", "covers");
const outFile = path.join(root, "src", "data", "discography.json");

function compareNames(a, b) {
  return a.localeCompare(b, "ru", { numeric: true, sensitivity: "variant" });
}

function toPosix(relativePath) {
  return relativePath.split(path.sep).join("/");
}

function parseStem(stem) {
  const numbered = stem.match(/^(\d+)(?:\s*[-.]\s*|\s+)(.+)$/u);
  let sortIndex = Number.MAX_SAFE_INTEGER;
  let rest = stem;

  if (numbered) {
    sortIndex = Number.parseInt(numbered[1], 10);
    rest = numbered[2];
  }

  const separator = " - ";
  const separatorIndex = rest.indexOf(separator);
  let artist = null;
  let title = rest;

  if (separatorIndex !== -1) {
    artist = rest.slice(0, separatorIndex);
    title = rest.slice(separatorIndex + separator.length);
  }

  return { sortIndex, displayName: rest, artist, title };
}

function listMp3(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !entry.isDirectory() && entry.name.toLowerCase().endsWith(".mp3"))
    .map((entry) => entry.name);
}

function findAlbumCover(year, albumName) {
  const albumDir = path.join(musicDir, String(year), "albums", albumName);
  const coverName = fs
    .readdirSync(albumDir, { withFileTypes: true })
    .filter((entry) => !entry.isDirectory() && /\.(?:png|jpe?g)$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort(compareNames)[0];

  return coverName
    ? `/${["music", String(year), "albums", albumName, coverName].join("/")}`
    : null;
}

// Длительность считается офлайн через ffprobe и попадает в каталог полем
// duration. Браузер не всегда может определить длительность VBR-MP3 по
// метаданным (NaN/Infinity без Xing-головы), поэтому полагаться только на
// <audio> нельзя. Если ffprobe недоступен — поле просто не записывается,
// и сайт для таких треков использует запасной живой прогон.
function probeDuration(filePath) {
  try {
    const out = execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", filePath],
      { encoding: "utf8", timeout: 60000 },
    ).trim();
    const value = Number.parseFloat(out);
    return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null;
  } catch {
    return null;
  }
}

function buildTrack(year, releaseType, releaseTitle, fileName) {
  const stem = fileName.replace(/\.mp3$/i, "");
  const parsed = parseStem(stem);
  const relative = ["music", String(year), `${releaseType}s`, releaseType === "album" ? releaseTitle : "", fileName]
    .filter((part) => part !== "")
    .join("/");

  const track = {
    id: relative,
    src: `/${relative}`,
    fileName,
    displayName: parsed.displayName,
    title: parsed.title,
    artist: parsed.artist,
    sortIndex: parsed.sortIndex,
    year,
    releaseType,
    releaseTitle,
  };

  const duration = probeDuration(path.join(root, "public", relative));
  if (duration !== null) {
    track.duration = duration;
  }

  return track;
}

function findCover(stem) {
  if (!fs.existsSync(coversDir)) return null;
  const match = fs
    .readdirSync(coversDir)
    .find((name) => path.parse(name).name.toLowerCase() === stem.toLowerCase());
  return match ? `/covers/${match}` : null;
}

function buildCatalog() {
  if (!fs.existsSync(musicDir)) {
    throw new Error(`Папка с музыкой не найдена: ${musicDir}`);
  }

  const years = [];

  for (const year of YEARS) {
    const yearDir = path.join(musicDir, String(year));
    if (!fs.existsSync(yearDir)) continue;

    const albumsDir = path.join(yearDir, "albums");
    const singlesDir = path.join(yearDir, "singles");
    const albums = [];
    const singles = [];

    if (fs.existsSync(albumsDir)) {
      const albumFolders = fs
        .readdirSync(albumsDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort(compareNames);

      for (const albumName of albumFolders) {
        const tracks = listMp3(path.join(albumsDir, albumName))
          .map((fileName) => buildTrack(year, "album", albumName, fileName))
          .sort((a, b) => {
            if (a.sortIndex !== b.sortIndex) return a.sortIndex - b.sortIndex;
            return compareNames(a.fileName, b.fileName);
          })
          .map(({ sortIndex: _sortIndex, ...track }) => track);

        if (tracks.length > 0) {
          const cover = findAlbumCover(year, albumName);
          albums.push({ title: albumName, ...(cover ? { cover } : {}), tracks });
        }
      }
    }

    if (fs.existsSync(singlesDir)) {
      singles.push(
        ...listMp3(singlesDir)
          .sort(compareNames)
          .map((fileName) => {
            const track = buildTrack(year, "single", parseStem(fileName.replace(/\.mp3$/i, "")).displayName, fileName);
            delete track.sortIndex;
            return track;
          }),
      );
    }

    if (albums.length > 0 || singles.length > 0) {
      years.push({ year, albums, singles });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    covers: {
      portrait: findCover("av"),
      artwork: findCover("av2"),
    },
    years,
  };
}

const catalog = buildCatalog();
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");

const trackCount = catalog.years.reduce(
  (sum, year) =>
    sum + year.albums.reduce((albumSum, album) => albumSum + album.tracks.length, 0) + year.singles.length,
  0,
);

console.log(`Каталог записан: ${toPosix(path.relative(root, outFile))}`);
console.log(`Годы: ${catalog.years.map((item) => item.year).join(", ") || "нет"}`);
console.log(`Треков: ${trackCount}`);
console.log(`Портрет: ${catalog.covers.portrait || "не найден"}`);
console.log(`Обложка: ${catalog.covers.artwork || "не найдена"}`);
