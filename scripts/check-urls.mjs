import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { encodeMediaPath } from "../src/utils/media.js";

// Проверка отдачи медиафайлов через dev/preview-сервер Vite.
// Запуск: node scripts/check-urls.mjs <port> [dev|preview]
//
// Скрипт импортирует encodeMediaPath() прямо из src/utils/media.js,
// поэтому проверяется именно тот код, который использует сайт.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.argv[2] || 5199);
const mode = process.argv[3] || "dev";
const base = `http://localhost:${port}`;
const catalogFile = path.join(root, "src", "data", "discography.json");
const reportFile = path.join(
  process.env.TEMP || process.env.TMP || root,
  `check-urls-report-${mode}-${port}.json`,
);

// Старая (дефектная) реализация — для списка треков, которых касался баг.
function legacyEncodeMediaPath(src) {
  return src
    .split("/")
    .map((segment) => (segment ? encodeURIComponent(segment) : segment))
    .join("/");
}

const catalog = JSON.parse(fs.readFileSync(catalogFile, "utf8"));
const srcs = [];
for (const y of catalog.years) {
  for (const a of y.albums) for (const t of a.tracks) srcs.push(t.src);
  for (const t of y.singles) srcs.push(t.src);
}

// ---------- 1. Статические проверки кодирования ----------
const staticReport = { total: srcs.length, roundTripDecodeURI: 0, roundTripDecodeURIComponent: 0, affectedByLegacy: [], errors: [] };

for (const src of srcs) {
  const fixed = encodeMediaPath(src);
  const legacy = legacyEncodeMediaPath(src);

  if (fixed !== legacy) {
    staticReport.affectedByLegacy.push({ src, legacy, fixed });
  }

  try {
    if (decodeURI(fixed) === src) staticReport.roundTripDecodeURI += 1;
    else staticReport.errors.push({ src, stage: "decodeURI", value: decodeURI(fixed) });
  } catch (err) {
    staticReport.errors.push({ src, stage: "decodeURI", error: String(err.message || err) });
  }

  try {
    if (decodeURIComponent(fixed) === src) staticReport.roundTripDecodeURIComponent += 1;
    else staticReport.errors.push({ src, stage: "decodeURIComponent", value: decodeURIComponent(fixed) });
  } catch (err) {
    staticReport.errors.push({ src, stage: "decodeURIComponent", error: String(err.message || err) });
  }
}

console.log(
  `STATIC total=${staticReport.total} roundTripDecodeURI=${staticReport.roundTripDecodeURI} roundTripDecodeURIComponent=${staticReport.roundTripDecodeURIComponent} affectedByLegacy=${staticReport.affectedByLegacy.length} errors=${staticReport.errors.length}`,
);
for (const e of staticReport.errors) console.log(`STATIC_ERROR ${JSON.stringify(e)}`);
console.log(`AFFECTED_BY_LEGACY ${staticReport.affectedByLegacy.length}`);
for (const a of staticReport.affectedByLegacy) console.log(`AFFECTED ${a.src}`);

// ---------- 2. HTTP-проверка ----------
function classify(res, buf) {
  const ct = res.headers.get("content-type") || "";
  const text = buf.subarray(0, 200).toString("utf8").toLowerCase();
  if (ct.includes("text/html") || text.startsWith("<!doctype") || text.startsWith("<html")) return "HTML";
  if (ct.includes("audio/mpeg") || ct.includes("audio/")) return "AUDIO";
  return `OTHER(${ct || "no-ct"})`;
}

async function probe(url, accept) {
  try {
    const res = await fetch(url, {
      headers: accept ? { accept } : {},
      redirect: "manual",
    });
    const buf = Buffer.from(await res.arrayBuffer());
    return {
      status: res.status,
      type: classify(res, buf),
      contentType: res.headers.get("content-type"),
      bytes: buf.length,
      location: res.headers.get("location"),
    };
  } catch (err) {
    return { status: 0, type: `ERROR:${err.message}`, contentType: null, bytes: 0 };
  }
}

function startVite() {
  const args =
    mode === "preview"
      ? [path.join(root, "node_modules", "vite", "bin", "vite.js"), "preview", "--port", String(port), "--strictPort"]
      : [path.join(root, "node_modules", "vite", "bin", "vite.js"), "--port", String(port), "--strictPort"];
  const child = spawn(process.execPath, args, {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NODE_ENV: mode === "preview" ? "production" : "development" },
  });
  const logs = [];
  child.stdout.on("data", (d) => logs.push(String(d)));
  child.stderr.on("data", (d) => logs.push(String(d)));
  return { child, logs };
}

async function waitReady(timeoutMs = 90000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${base}/`, { redirect: "manual" });
      if (res.status < 500) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

console.log(`\n########## MODE: ${mode} (${base}) ##########`);
const { child, logs } = startVite();
const ready = await waitReady();
if (!ready) {
  console.log("SERVER DID NOT START");
  console.log(logs.join(""));
  child.kill();
  process.exit(1);
}

const problems = [];
const summary = { AUDIO: 0, HTML: 0, OTHER: 0, ERROR: 0 };

// 1) Кодированный URL + Accept: */* (как у <audio>)
for (const src of srcs) {
  const url = `${base}${encodeMediaPath(src)}`;
  const r = await probe(url, "*/*");
  const key = r.type.startsWith("ERROR") ? "ERROR" : r.type === "HTML" ? "HTML" : r.type === "AUDIO" ? "AUDIO" : "OTHER";
  summary[key] += 1;
  if (key !== "AUDIO") problems.push({ mode, variant: "encoded/accept:*/*", src, ...r });
}

// 2) Кодированный URL + Accept: text/html (как при открытии в адресной строке)
for (const src of srcs) {
  const url = `${base}${encodeMediaPath(src)}`;
  const r = await probe(url, "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");
  if (r.type === "HTML" && r.status === 200) {
    problems.push({ mode, variant: "encoded/accept:html", src, ...r });
  }
}

console.log(`SUMMARY ${JSON.stringify(summary)}`);
console.log(`PROBLEMS ${problems.length}`);
for (const p of problems) console.log(JSON.stringify(p));

// 3) Некодированный («сырой») URL — как если бы путь вставили в адресную строку
const rawProblems = [];
for (const src of srcs) {
  const url = `${base}${src}`;
  const r = await probe(url, "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");
  if (r.type !== "AUDIO") rawProblems.push({ mode, variant: "raw/accept:html", src, ...r });
}
console.log(`RAW_URL_NON_AUDIO ${rawProblems.length}`);
for (const p of rawProblems) console.log(JSON.stringify(p));

child.kill();
await new Promise((r) => setTimeout(r, 1500));

fs.writeFileSync(
  reportFile,
  JSON.stringify({ mode, port, base, static: staticReport, summary, problems, rawProblems }, null, 2),
  "utf8",
);
console.log(`REPORT_FILE ${reportFile}`);
console.log("\nDONE");
