import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Инвентаризация музыкальной библиотеки: сверка файлов в public/music
// с записями каталога src/data/discography.json.
// Запуск: node scripts/audit-music.mjs

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const musicDir = path.join(root, "public", "music");
const catalogFile = path.join(root, "src", "data", "discography.json");

function encodeMediaPath(src) {
  return src
    .split("/")
    .map((segment) => (segment ? encodeURIComponent(segment) : segment))
    .join("/");
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (entry.isFile() && /\.mp3$/i.test(entry.name)) out.push(p);
  }
  return out;
}

function rel(p) {
  return path.relative(root, p).split(path.sep).join("/");
}

function readHead(p, bytes = 16) {
  const fd = fs.openSync(p, "r");
  try {
    const buf = Buffer.alloc(bytes);
    const read = fs.readSync(fd, buf, 0, bytes, 0);
    return buf.subarray(0, read);
  } finally {
    fs.closeSync(fd);
  }
}

const report = {
  filesOnDisk: [],
  catalogTracks: [],
  problems: {
    catalogMissingFile: [],
    fileNotInCatalog: [],
    normalizationMismatch: [],
    caseMismatch: [],
    invalidId: [],
    fileNameMismatch: [],
    yearMismatch: [],
    releaseMismatch: [],
    missingDuration: [],
    badDuration: [],
    duplicateSrc: [],
    emptyFile: [],
    notMp3: [],
    htmlContent: [],
    badEncodingRoundTrip: [],
    win32ReservedName: [],
    specialChars: [],
  },
  stats: {},
};

// --- 1. Файлы на диске ---
const absFiles = walk(musicDir);
const diskByRel = new Map();
for (const abs of absFiles) {
  const r = rel(abs); // public/music/...
  diskByRel.set(r, abs);
  report.filesOnDisk.push(r);
}

// --- 2. Каталог ---
const catalog = JSON.parse(fs.readFileSync(catalogFile, "utf8"));
const tracks = [];
for (const yearEntry of catalog.years) {
  for (const album of yearEntry.albums) {
    for (const t of album.tracks) tracks.push({ ...t, groupYear: yearEntry.year, release: album.title });
  }
  for (const t of yearEntry.singles) tracks.push({ ...t, groupYear: yearEntry.year, release: "(singles)" });
}
report.catalogTracks = tracks.map((t) => t.src);

const seen = new Map();
for (const t of tracks) {
  if (seen.has(t.src)) report.problems.duplicateSrc.push({ src: t.src, first: seen.get(t.src) });
  else seen.set(t.src, t.year);
}

// Нормализованные индексы диска для поиска
const nfcIndex = new Map();
const lowerIndex = new Map();
for (const [r] of diskByRel) {
  nfcIndex.set(r.normalize("NFC"), r);
  lowerIndex.set(r.toLowerCase(), r);
}

const catalogSrcSet = new Set();

for (const t of tracks) {
  const src = t.src;
  catalogSrcSet.add(src);

  // путь на диске
  const diskRel = `public${src}`; // /music/... -> public/music/...
  const exists = fs.existsSync(path.join(root, diskRel)) && diskByRel.has(diskRel);

  if (!exists) {
    // попытка найти через нормализацию / регистр
    const nfcHit = nfcIndex.get(diskRel.normalize("NFC"));
    const lowerHit = lowerIndex.get(diskRel.toLowerCase());
    if (nfcHit && nfcHit !== diskRel) {
      report.problems.normalizationMismatch.push({ src, disk: nfcHit });
    } else if (lowerHit && lowerHit !== diskRel) {
      report.problems.caseMismatch.push({ src, disk: lowerHit });
    } else {
      report.problems.catalogMissingFile.push({ src, year: t.year, release: t.release });
    }
    continue;
  }

  const abs = path.join(root, diskRel);
  const stat = fs.statSync(abs);
  if (stat.size === 0) report.problems.emptyFile.push({ src, size: 0 });

  // содержимое
  try {
    const head = readHead(abs, 16);
    const asText = head.toString("utf8", 0, Math.min(head.length, 15)).toLowerCase();
    if (asText.startsWith("<!doctype") || asText.startsWith("<html") || asText.startsWith("<?xml")) {
      report.problems.htmlContent.push({ src, head: head.toString("utf8", 0, 15) });
    } else {
      const isId3 = head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33;
      const isFrame = head[0] === 0xff && (head[1] & 0xe0) === 0xe0;
      if (!isId3 && !isFrame) report.problems.notMp3.push({ src, headHex: head.toString("hex") });
    }
  } catch (err) {
    report.problems.notMp3.push({ src, error: String(err.message || err) });
  }

  // id / fileName / year / release
  if (t.id !== src.replace(/^\//, "")) report.problems.invalidId.push({ src, id: t.id });
  const base = src.split("/").pop();
  if (t.fileName !== base) report.problems.fileNameMismatch.push({ src, fileName: t.fileName });

  const parts = src.split("/"); // "", "music", year, type, ...
  const pathYear = Number(parts[2]);
  if (Number(t.year) !== pathYear || Number(t.groupYear) !== pathYear) {
    report.problems.yearMismatch.push({ src, year: t.year, groupYear: t.groupYear, pathYear });
  }
  const pathType = parts[3] === "albums" ? "album" : parts[3] === "singles" ? "single" : null;
  if (pathType && t.releaseType !== pathType) {
    report.problems.releaseMismatch.push({ src, releaseType: t.releaseType, pathType });
  }
  if (pathType === "album") {
    const albumName = parts[4];
    if (t.releaseTitle !== albumName) {
      report.problems.releaseMismatch.push({ src, releaseTitle: t.releaseTitle, albumName });
    }
  }

  // длительность
  if (!("duration" in t)) report.problems.missingDuration.push({ src });
  else if (!(typeof t.duration === "number" && Number.isFinite(t.duration) && t.duration > 0)) {
    report.problems.badDuration.push({ src, duration: t.duration });
  }

  // кодирование URL
  try {
    const enc = encodeMediaPath(src);
    const dec = decodeURIComponent(enc);
    if (dec !== src) report.problems.badEncodingRoundTrip.push({ src, enc, dec });
    // new URL должен сохранять закодированный путь
    const url = new URL(enc, "http://localhost:5173");
    if (decodeURIComponent(url.pathname) !== src) {
      report.problems.badEncodingRoundTrip.push({ src, urlPath: url.pathname });
    }
  } catch (err) {
    report.problems.badEncodingRoundTrip.push({ src, error: String(err.message || err) });
  }

  // win32-специфика и спецсимволы
  if (/[ .]+$/.test(base)) report.problems.win32ReservedName.push({ src, reason: "trailing dot/space" });
  const special = base.match(/[?#%&+;'`~{}\[\]^|"<>\\]/g);
  if (special) report.problems.specialChars.push({ src, chars: [...new Set(special)].join("") });
}

// --- 3. Файлы, которых нет в каталоге ---
for (const [diskRel] of diskByRel) {
  const src = diskRel.replace(/^public/, "");
  if (!catalogSrcSet.has(src)) {
    const nfcHit = [...catalogSrcSet].find((s) => s.normalize("NFC") === src.normalize("NFC"));
    const lowerHit = [...catalogSrcSet].find((s) => s.toLowerCase() === src.toLowerCase());
    if (nfcHit) report.problems.normalizationMismatch.push({ disk: diskRel, src: nfcHit, side: "catalog" });
    else if (lowerHit) report.problems.caseMismatch.push({ disk: diskRel, src: lowerHit, side: "catalog" });
    else report.problems.fileNotInCatalog.push({ disk: diskRel });
  }
}

// --- Итоги ---
const counts = {};
for (const [k, v] of Object.entries(report.problems)) counts[k] = v.length;

report.stats = {
  mp3OnDisk: report.filesOnDisk.length,
  catalogTracks: report.catalogTracks.length,
  withDuration: tracks.filter((t) => typeof t.duration === "number" && Number.isFinite(t.duration) && t.duration > 0).length,
  problemCounts: counts,
  totalProblems: Object.values(counts).reduce((a, b) => a + b, 0),
};

console.log("=== STATS ===");
console.log(JSON.stringify(report.stats, null, 2));

console.log("\n=== PROBLEMS ===");
for (const [k, v] of Object.entries(report.problems)) {
  if (v.length === 0) continue;
  console.log(`\n-- ${k} (${v.length}) --`);
  for (const item of v) console.log(JSON.stringify(item, null, 2));
}

// Полный список для перекрёстной проверки
console.log("\n=== FILES_ON_DISK ===");
for (const f of report.filesOnDisk.sort()) console.log(f);
console.log("\n=== CATALOG_SRCS ===");
for (const s of report.catalogTracks.slice().sort()) console.log(s);
