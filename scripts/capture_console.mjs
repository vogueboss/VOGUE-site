const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
import { spawn } from "node:child_process";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9222;
const USER_DATA = "C:/Users/kiril/AppData/Local/Temp/vogue-cdp-profile";

async function ensureChrome() { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) return; } catch {} const { mkdirSync } = await import("node:fs"); mkdirSync(USER_DATA, { recursive: true }); const child = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${USER_DATA}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu"], { detached: true, stdio: "ignore" }); child.unref(); for (let i=0;i<50;i++){ await sleep(200); try { const r=await fetch(`http://127.0.0.1:${PORT}/json/version`); if(r.ok) return; } catch{} } throw new Error("Chrome did not start"); }

class CDP {
  constructor(ws){this.ws=new WebSocket(ws);this.id=0;this.pending=new Map();this.events=[];}
  async open(){await new Promise((r,j)=>{this.ws.onopen=r;this.ws.onerror=j;});this.ws.onmessage=m=>{const d=JSON.parse(m.data); if(d.id&&this.pending.has(d.id)){const p=this.pending.get(d.id);this.pending.delete(d.id); d.error?p.reject(new Error(JSON.stringify(d.error))):p.resolve(d.result);} else this.events.push(d);};}
  send(m,p={}){const id=++this.id;return new Promise((r,j)=>{this.pending.set(id,{resolve:r,reject:j});this.ws.send(JSON.stringify({id,method:m,params:p}));});}
  close(){this.ws.close();}
}

async function main(){
  await ensureChrome();
  const width=Number(process.argv[2]||1280);
  const height=Number(process.argv[3]||800);
  const mobile=process.argv[4]==="mobile";
  const touch=mobile;
  const url=process.argv[5]||"http://localhost:5173/#/2021";
  const target=await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`,{method:"PUT"})).json();
  const cdp=new CDP(target.webSocketDebuggerUrl); await cdp.open();
  await cdp.send("Page.enable"); await cdp.send("Runtime.enable"); await cdp.send("Log.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor: mobile?2:1,mobile});
  await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:touch,maxTouchPoints:5});
  if(mobile) await cdp.send("Emulation.setUserAgentOverride",{userAgent:"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"});
  await cdp.send("Emulation.setEmulatedMedia",{media:"",features:[{name:"pointer",value:touch?"coarse":"fine"},{name:"hover",value:touch?"none":"hover"},{name:"any-pointer",value:touch?"coarse":"fine"}]});
  await sleep(300);
  await cdp.send("Page.navigate",{url});
  await sleep(3000);
  const errors = cdp.events.filter(e => e.method==="Runtime.exceptionThrown" || (e.method==="Log.entryAdded" && e.params?.entry?.level==="error")).map(e => e.method==="Runtime.exceptionThrown" ? {type:"exception",text:e.params?.exceptionDetails?.text} : {type:"log",text:e.params.entry.text});
  console.log(JSON.stringify({width,height,mobile,errors},null,2));
  try { await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`); } catch {}
  cdp.close();
}
main().catch(e=>{console.error(e);process.exit(1);});
