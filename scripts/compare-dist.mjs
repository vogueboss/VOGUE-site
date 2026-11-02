import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Сверка собранного dist/ с исходным public/.
// Запуск: node scripts/compare-dist.mjs

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function relSet(files, prefix) {
  const map = new Map();
  for (const f of files) {
    const rel = path.relative(prefix, f).split(path.sep).join("/");
    map.set(rel, f);
  }
  return map;
}

const distDir = path.join(root, "dist");
const publicDir = path.join(root, "public");

if (!fs.existsSync(distDir)) {
  console.log("NO_DIST");
  process.exit(0);
}

const distFiles = walk(distDir);
const publicFiles = walk(publicDir);
const distByRel = relSet(distFiles, distDir);
const publicByRel = relSet(publicFiles, publicDir);

const onlyDist = [...distByRel.keys()].filter((k) => !publicByRel.has(k)).sort();
const onlyPublic = [...publicByRel.keys()].filter((k) => !distByRel.has(k)).sort();

const sizeMismatch = [];
for (const [rel, distFile] of distByRel) {
  const pubFile = publicByRel.get(rel);
  if (!pubFile) continue;
  const a = fs.statSync(distFile).size;
  const b = fs.statSync(pubFile).size;
  if (a !== b) sizeMismatch.push({ rel, dist: a, public: b });
}

const mp3Dist = [...distByRel.keys()].filter((k) => /^music\/.*\.mp3$/i.test(k));
const mp3Public = [...publicByRel.keys()].filter((k) => /^music\/.*\.mp3$/i.test(k));

console.log(`DIST_TOTAL_FILES ${distByRel.size}`);
console.log(`PUBLIC_TOTAL_FILES ${publicByRel.size}`);
console.log(`DIST_MP3 ${mp3Dist.length}`);
console.log(`PUBLIC_MP3 ${mp3Public.length}`);
console.log(`ONLY_IN_DIST ${onlyDist.length}`);
for (const k of onlyDist) console.log(`  ONLY_DIST ${k}`);
console.log(`ONLY_IN_PUBLIC ${onlyPublic.length}`);
for (const k of onlyPublic) console.log(`  ONLY_PUBLIC ${k}`);
console.log(`SIZE_MISMATCH ${sizeMismatch.length}`);
for (const m of sizeMismatch) console.log(`  SIZE ${m.rel} dist=${m.dist} public=${m.public}`);
console.log(`HAS_INDEX_HTML ${distByRel.has("index.html")}`);
