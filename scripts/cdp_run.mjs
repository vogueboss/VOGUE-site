import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9222;
const USER_DATA = "C:/Users/kiril/AppData/Local/Temp/vogue-cdp-profile";

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function arg(name, fallback = undefined) {
  const i = process.argv.indexOf(name);
  if (i >= 0 && i + 1 < process.argv.length) return process.argv[i + 1];
  return fallback;
}
function flag(name) { return process.argv.includes(name); }

async function ensureChrome() {
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
    if (r.ok) return;
  } catch {}
  mkdirSync(USER_DATA, { recursive: true });
  const child = spawn(CHROME, [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${USER_DATA}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu",
  ], { detached: true, stdio: "ignore" });
  child.unref();
  for (let i = 0; i < 50; i++) {
    await sleep(200);
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return;
    } catch {}
  }
  throw new Error("Chrome did not start");
}

class CDP {
  constructor(wsUrl) { this.ws = new WebSocket(wsUrl); this.id = 0; this.pending = new Map(); this.events = []; }
  async open() {
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id && this.pending.has(data.id)) {
        const { resolve, reject } = this.pending.get(data.id);
        this.pending.delete(data.id);
        if (data.error) reject(new Error(JSON.stringify(data.error)));
        else resolve(data.result);
      } else {
        this.events.push(data);
      }
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { this.ws.close(); }
}

async function main() {
  await ensureChrome();
  const width = Number(arg("--width", "390"));
  const height = Number(arg("--height", "844"));
  const mobile = arg("--mobile", "true") === "true";
  const touch = arg("--touch", "true") === "true";
  const url = arg("--url", "http://localhost:5173/");
  const evalFile = arg("--eval-file");
  const screenshotPath = arg("--screenshot");
  const outPath = arg("--out");
  const waitMs = Number(arg("--wait", "1200"));

  const version = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json().catch(async () => {
    // fallback GET
    return await (await fetch(`http://127.0.0.1:${PORT}/json/new?${url}`)).json();
  });
  if (!target?.webSocketDebuggerUrl) throw new Error("No target: " + JSON.stringify(target));

  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width, height, deviceScaleFactor: 2, mobile,
  });
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: touch, maxTouchPoints: 5 });
  await cdp.send("Emulation.setEmulatedMedia", {
    media: "",
    features: [
      { name: "pointer", value: touch ? "coarse" : "fine" },
      { name: "hover", value: touch ? "none" : "hover" },
      { name: "any-pointer", value: touch ? "coarse" : "fine" },
    ],
  });
  if (mobile || touch) {
    await cdp.send("Emulation.setUserAgentOverride", {
      userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    });
  }
  // wait load
  await sleep(500);
  // navigate explicitly in case target url didn't load
  await cdp.send("Page.navigate", { url });
  await sleep(waitMs);

  let result = null;
  if (evalFile) {
    const code = readFileSync(evalFile, "utf8");
    const res = await cdp.send("Runtime.evaluate", {
      expression: code,
      returnByValue: true,
      awaitPromise: true,
    });
    result = res?.result?.value ?? res;
  }

  if (screenshotPath) {
    const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
    mkdirSync(dirname(screenshotPath), { recursive: true });
    writeFileSync(screenshotPath, Buffer.from(shot.data, "base64"));
  }

  // close target
  try { await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`); } catch {}
  cdp.close();

  const output = { width, height, mobile, touch, url, result };
  if (outPath) {
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, JSON.stringify(output, null, 2));
  }
  console.log(JSON.stringify(output));
}

main().catch((e) => { console.error(e); process.exit(1); });
