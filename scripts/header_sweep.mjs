import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9222;
const USER_DATA = "C:/Users/kiril/AppData/Local/Temp/vogue-cdp-profile";

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
async function ensureChrome() {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) return; } catch {}
  mkdirSync(USER_DATA, { recursive: true });
  const child = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${USER_DATA}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu"], { detached: true, stdio: "ignore" });
  child.unref();
  for (let i = 0; i < 50; i++) { await sleep(200); try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) return; } catch {} }
  throw new Error("Chrome did not start");
}

class CDP {
  constructor(wsUrl) { this.ws = new WebSocket(wsUrl); this.id = 0; this.pending = new Map(); this.events = []; }
  async open() { await new Promise((resolve, reject) => { this.ws.onopen = resolve; this.ws.onerror = reject; }); this.ws.onmessage = (msg) => { const data = JSON.parse(msg.data); if (data.id && this.pending.has(data.id)) { const { resolve, reject } = this.pending.get(data.id); this.pending.delete(data.id); if (data.error) reject(new Error(JSON.stringify(data.error))); else resolve(data.result); } else this.events.push(data); }; }
  send(method, params = {}) { const id = ++this.id; return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  close() { this.ws.close(); }
}

const widths = [320,328,336,344,352,360,368,376,384,392,400,408,416,424,432,440,448,456,464,472,480,488,496,504,512,520,528,536,544,552,560,568,576,584,592,600,608,616,624,632,640,648,656,664,672,680,688,696,704,712,720,728,736,744,752,760,768,776,784,792,800,808,816,824,832,840,844,852,860,868,876,884,892,900,908,916,924,932,940,948,956,964,972,980,988,996,1000,1004,1012,1020,1024,1032,1040,1048,1056,1064,1072,1080,1088,1096,1104,1112,1120,1128,1136,1144,1152,1160,1168,1176,1184,1192,1199];
const heights = [360,667,844,1024,1366];
const controls = [[360,800],[375,667],[390,844],[412,915],[430,932],[600,900],[768,1024],[820,1180],[1000,1300],[1024,1366],[1180,820],[667,375],[844,390]];

async function main() {
  await ensureChrome();
  const url = "http://localhost:5173/#/2021";
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json().catch(async () => await (await fetch(`http://127.0.0.1:${PORT}/json/new?${url}`)).json());
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send("Page.enable"); await cdp.send("Runtime.enable"); await cdp.send("Network.enable");
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await cdp.send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36" });

  const measure = async () => {
    const res = await cdp.send("Runtime.evaluate", { expression: `
      (() => {
        const R = (el) => { if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height,top:r.top,right:r.right,bottom:r.bottom,left:r.left}; };
        const header = document.querySelector('.site-header');
        const brand = document.querySelector('.site-brand');
        const brandA = document.querySelector('.site-brand a');
        const nav = document.querySelector('.site-nav');
        const cross = document.querySelector('.site-nav-cross');
        const years = Array.from(document.querySelectorAll('.site-nav a'));
        const hr = R(header);
        const contains = (parent, child) => !!parent && !!child && child.left >= parent.left-0.5 && child.right <= parent.right+0.5 && child.top >= parent.top-0.5 && child.bottom <= parent.bottom+0.5;
        const overlapPx = (a,b) => { if(!a||!b) return 0; const x=Math.max(0, Math.min(a.right,b.right)-Math.max(a.left,b.left)); const y=Math.max(0, Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)); return Math.round(x*y); };
        const cr = R(cross);
        const yr = years.map((y,i)=>({i,text:(y.textContent||'').trim(), rect:R(y)}));
        const crossOverlapsAny = yr.some(y=>overlapPx(cr,y.rect)>0);
        const allYearsInside = yr.every(y=>contains(hr,y.rect));
        const crossInside = contains(hr,cr);
        // content below header first element
        const main = document.querySelector('main');
        const first = main ? main.firstElementChild : null;
        const firstRect = R(first);
        const headerBottom = hr ? hr.bottom : 0;
        const headerContentOverlap = firstRect ? Math.max(0, headerBottom - firstRect.top) : 0;
        return {
          header: hr, brand: R(brand), brandA: R(brandA), nav: R(nav), cross: cr,
          years: yr, allYearsInside, crossInside, crossOverlapsAny,
          crossYearOverlapPx: yr.reduce((m,y)=>Math.max(m,overlapPx(cr,y.rect)),0),
          headerContentOverlap, firstChildTag: first?first.tagName:null,
          headerHeight: header?header.getBoundingClientRect().height:0,
          navClientWidth: nav?nav.clientWidth:0, navScrollWidth: nav?nav.scrollWidth:0
        };
      })()
    ` });
    return res?.result?.value;
  };

  const results = [];
  const runOne = async (w,h) => {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width:w, height:h, deviceScaleFactor:2, mobile:true });
    await sleep(250);
    const m = await measure();
    results.push({ width:w, height:h, ...m });
  };

  // controls first
  for (const [w,h] of controls) await runOne(w,h);
  // full sweep for heights
  for (const h of heights) {
    for (const w of widths) await runOne(w,h);
  }

  try { await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`); } catch {}
  cdp.close();
  mkdirSync("C:/Users/kiril/Desktop/музыка/VOGUE-site/audit", { recursive: true });
  writeFileSync("C:/Users/kiril/Desktop/музыка/VOGUE-site/audit/header-sweep.json", JSON.stringify(results, null, 2));
  console.log("done", results.length);
}

main().catch((e)=>{ console.error(e); process.exit(1); });
