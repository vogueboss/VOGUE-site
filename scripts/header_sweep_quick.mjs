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
const widths = [320,360,390,768,1000,1199];
const heights = [844];

async function main() {
  await ensureChrome();
  const url = "http://localhost:5173/#/2021";
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json().catch(async () => await (await fetch(`http://127.0.0.1:${PORT}/json/new?${url}`)).json());
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send("Page.enable"); await cdp.send("Runtime.enable"); await cdp.send("Network.enable");
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await cdp.send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36" });

  const measureExpr = `(() => { const R=(el)=>{if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,top:r.top,right:r.right,bottom:r.bottom,left:r.left};}; const header=document.querySelector('.site-header'); const nav=document.querySelector('.site-nav'); const cross=document.querySelector('.site-nav-cross'); const years=Array.from(document.querySelectorAll('.site-nav a')); const hr=R(header); const contains=(p,c)=>!!p&&!!c&&c.left>=p.left-0.5&&c.right<=p.right+0.5&&c.top>=p.top-0.5&&c.bottom<=p.bottom+0.5; const overlap=(a,b)=>{if(!a||!b)return 0;const x=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left));const y=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));return Math.round(x*y);}; const cr=R(cross); const yr=years.map(y=>({text:(y.textContent||'').trim(),rect:R(y)})); return {header:hr,cross:cr,years:yr,allYearsInside:yr.every(y=>contains(hr,y.rect)),crossInside:contains(hr,cr),crossYearOverlapPx:yr.reduce((m,y)=>Math.max(m,overlap(cr,y.rect)),0),headerHeight:header?header.getBoundingClientRect().height:0,navClientWidth:nav?nav.clientWidth:0,navScrollWidth:nav?nav.scrollWidth:0}; })()`;

  const results=[];
  for (const h of heights) for (const w of widths) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width:w, height:h, deviceScaleFactor:2, mobile:true });
    await sleep(250);
    const res = await cdp.send("Runtime.evaluate", { expression: measureExpr, returnByValue:true, awaitPromise:true });
    results.push({width:w,height:h,...res.result.value});
  }
  try { await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`); } catch {}
  cdp.close();
  mkdirSync("C:/Users/kiril/Desktop/музыка/VOGUE-site/audit", { recursive:true });
  writeFileSync("C:/Users/kiril/Desktop/музыка/VOGUE-site/audit/header-quick.json".replace('μ','м'), JSON.stringify(results,null,2));
  console.log("done", results.length);
}
main().catch(e=>{console.error(e);process.exit(1);});
