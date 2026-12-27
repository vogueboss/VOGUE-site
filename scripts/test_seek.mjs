const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
import { spawn } from "node:child_process";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9222;
const USER_DATA = "C:/Users/kiril/AppData/Local/Temp/vogue-cdp-profile";

async function ensureChrome() {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) return; } catch {}
  const { mkdirSync } = await import("node:fs");
  mkdirSync(USER_DATA, { recursive: true });
  const child = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${USER_DATA}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu"], { detached: true, stdio: "ignore" });
  child.unref();
  for (let i=0;i<50;i++){ await sleep(200); try { const r=await fetch(`http://127.0.0.1:${PORT}/json/version`); if(r.ok) return; } catch{} }
  throw new Error("Chrome did not start");
}

class CDP {
  constructor(wsUrl){ this.ws=new WebSocket(wsUrl); this.id=0; this.pending=new Map(); this.events=[]; }
  async open(){ await new Promise((res,rej)=>{this.ws.onopen=res;this.ws.onerror=rej;}); this.ws.onmessage=m=>{const d=JSON.parse(m.data); if(this.pending.has(d.id)){const p=this.pending.get(d.id);this.pending.delete(d.id); d.error?p.reject(new Error(JSON.stringify(d.error))):p.resolve(d.result);} else this.events.push(d);};}
  send(m,p={}){const id=++this.id; return new Promise((res,rej)=>{this.pending.set(id,{resolve:res,reject:rej}); this.ws.send(JSON.stringify({id,method:m,params:p}));});}
  close(){this.ws.close();}
}

async function tap(cdp, x, y) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
  await sleep(50);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function evalValue(cdp, expression) {
  const res = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (res?.exceptionDetails) console.error("EVAL ERROR", JSON.stringify(res.exceptionDetails));
  return res?.result?.value;
}

async function main() {
  await ensureChrome();
  const width = Number(process.argv[2] || 390);
  const height = Number(process.argv[3] || 844);
  const url = "http://localhost:5173/#/2021";
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json().catch(async () => await (await fetch(`http://127.0.0.1:${PORT}/json/new?${url}`)).json());
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send("Page.enable"); await cdp.send("Runtime.enable"); await cdp.send("Network.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: true });
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await cdp.send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36" });
  await cdp.send("Emulation.setEmulatedMedia", { media: "", features: [{ name: "pointer", value: "coarse" }, { name: "hover", value: "none" }, { name: "any-pointer", value: "coarse" }] });
  await sleep(500);
  await cdp.send("Page.navigate", { url });
  await sleep(2000);

  // play first track
  const rowCenter = await evalValue(cdp, `(() => { const el=document.querySelector('.vc-row'); const r=el.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; })()`);
  await tap(cdp, rowCenter.x, rowCenter.y);
  await sleep(1500);

  // open fullscreen
  const barCenter = await evalValue(cdp, `(() => { const el=document.querySelector('.mplayer-bar-main'); const r=el.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; })()`);
  await tap(cdp, barCenter.x, barCenter.y);
  await sleep(1500);

  const before = await evalValue(cdp, `(() => { const input=document.querySelector('.mplayer-seek-range'); return { value: Number(input.value), duration: Number(input.max), disabled: input.disabled, currentTime: document.querySelector('audio')?.currentTime ?? null }; })()`);
  console.log("BEFORE", JSON.stringify(before));

  // computed styles
  const styles = await evalValue(cdp, `(() => {
    const wrap=document.querySelector('.mplayer-seek-wrap');
    const input=document.querySelector('.mplayer-seek-range');
    const track=document.querySelector('.mplayer-seek-track');
    const fill=document.querySelector('.mplayer-seek-fill');
    const wcs=getComputedStyle(wrap); const ics=getComputedStyle(input);
    const tcs=track?getComputedStyle(track):null;
    const fcs=fill?getComputedStyle(fill):null;
    const wr=wrap.getBoundingClientRect(); const ir=input.getBoundingClientRect();
    const tr=track?track.getBoundingClientRect():null;
    return {
      wrap: { height: wcs.height, position: wcs.position },
      input: { height: ics.height, background: ics.background, appearance: ics.appearance, position: ics.position },
      track: track ? { height: tcs.height, background: tcs.backgroundColor } : null,
      fill: fill ? { height: fcs.height, width: fcs.width, background: fcs.backgroundColor } : null,
      wrapRect: { width: wr.width, height: wr.height },
      inputRect: { width: ir.width, height: ir.height, top: ir.top, left: ir.left },
      trackRect: tr ? { width: tr.width, height: tr.height, top: tr.top, left: tr.left } : null,
    };
  })()`);
  console.log("STYLES", JSON.stringify(styles, null, 2));

  // tap in middle of seek bar
  const seekCenter = await evalValue(cdp, `(() => { const el=document.querySelector('.mplayer-seek-range'); const r=el.getBoundingClientRect(); return {x: r.left + r.width*0.3, y: r.top + r.height/2}; })()`);
  await tap(cdp, seekCenter.x, seekCenter.y);
  await sleep(500);
  const after = await evalValue(cdp, `(() => { const input=document.querySelector('.mplayer-seek-range'); return { value: Number(input.value), currentTime: document.querySelector('audio')?.currentTime ?? null }; })()`);
  console.log("AFTER TAP 30%", JSON.stringify(after));

  // screenshot
  const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
  const { writeFileSync, mkdirSync } = await import("node:fs");
  const { dirname } = await import("node:path");
  const out = `audit/seek-${width}x${height}.png`;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(shot.data, "base64"));
  console.log("SCREENSHOT", out);

  try { await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`); } catch {}
  cdp.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
