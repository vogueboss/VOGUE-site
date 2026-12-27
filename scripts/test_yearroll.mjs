import { spawn } from "node:child_process";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9222;
const USER_DATA = "C:/Users/kiril/AppData/Local/Temp/vogue-cdp-profile";
async function ensureChrome() { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) return; } catch {} const { mkdirSync } = await import("node:fs"); mkdirSync(USER_DATA, { recursive: true }); const child = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${USER_DATA}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu"], { detached: true, stdio: "ignore" }); child.unref(); for (let i=0;i<50;i++){ await sleep(200); try { const r=await fetch(`http://127.0.0.1:${PORT}/json/version`); if(r.ok) return; } catch{} } throw new Error("chrome"); }
class CDP { constructor(ws){this.ws=new WebSocket(ws);this.id=0;this.pending=new Map();this.events=[];} async open(){await new Promise((r,j)=>{this.ws.onopen=r;this.ws.onerror=j;});this.ws.onmessage=m=>{const d=JSON.parse(m.data); if(d.id&&this.pending.has(d.id)){const p=this.pending.get(d.id);this.pending.delete(d.id); d.error?p.reject(new Error(JSON.stringify(d.error))):p.resolve(d.result);} else this.events.push(d);};} send(m,p={}){const id=++this.id;return new Promise((r,j)=>{this.pending.set(id,{resolve:r,reject:j});this.ws.send(JSON.stringify({id,method:m,params:p}));});} close(){this.ws.close();} }
const sampleExpr = "(() => Array.from(document.querySelectorAll('.site-nav a')).map(a => ({ year: a.textContent.trim().slice(0,4), transform: getComputedStyle(a.querySelector('.year-roll__track')).transform, cls: a.className })))()";
async function main(){
  await ensureChrome();
  const url = "http://localhost:5173/#/2025";
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method:"PUT" })).json();
  const cdp = new CDP(target.webSocketDebuggerUrl); await cdp.open();
  await cdp.send("Page.enable"); await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
  await cdp.send("Emulation.setUserAgentOverride",{userAgent:"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"});
  await cdp.send("Emulation.setEmulatedMedia",{media:"",features:[{name:"pointer",value:"coarse"},{name:"hover",value:"none"},{name:"any-pointer",value:"coarse"}]});
  await cdp.send("Page.navigate",{url}); await sleep(2500);
  const before = await cdp.send("Runtime.evaluate",{expression:sampleExpr,returnByValue:true});
  console.log("BEFORE:", JSON.stringify(before.result.value));
  const pos = await cdp.send("Runtime.evaluate",{expression:"(() => { const a = Array.from(document.querySelectorAll('.site-nav a')).find(x=>x.textContent.trim().startsWith('2023')); const r=a.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; })()", returnByValue:true});
  const {x,y} = pos.result.value;
  await cdp.send("Input.synthesizeTapGesture",{x,y});
  await sleep(150);
  const s1 = await cdp.send("Runtime.evaluate",{expression:sampleExpr,returnByValue:true});
  console.log("T+150:", JSON.stringify(s1.result.value));
  await sleep(350);
  const s2 = await cdp.send("Runtime.evaluate",{expression:sampleExpr,returnByValue:true});
  console.log("T+500:", JSON.stringify(s2.result.value));
  await sleep(300);
  const s3 = await cdp.send("Runtime.evaluate",{expression:sampleExpr,returnByValue:true});
  console.log("T+800:", JSON.stringify(s3.result.value));
  try { await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`); } catch {}
  cdp.close();
}
main().catch(e=>{console.error(e);process.exit(1);});