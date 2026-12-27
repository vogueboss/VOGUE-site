const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
import { spawn } from "node:child_process";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9222;
const USER_DATA = "C:/Users/kiril/AppData/Local/Temp/vogue-cdp-profile";

async function ensureChrome() { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) return; } catch {} const { mkdirSync } = await import("node:fs"); mkdirSync(USER_DATA, { recursive: true }); const child = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${USER_DATA}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu"], { detached: true, stdio: "ignore" }); child.unref(); for (let i=0;i<50;i++){ await sleep(200); try { const r=await fetch(`http://127.0.0.1:${PORT}/json/version`); if(r.ok) return; } catch{} } throw new Error("Chrome did not start"); }
class CDP { constructor(ws){this.ws=new WebSocket(ws);this.id=0;this.pending=new Map();} async open(){await new Promise((r,j)=>{this.ws.onopen=r;this.ws.onerror=j;});this.ws.onmessage=m=>{const d=JSON.parse(m.data);if(this.pending.has(d.id)){const p=this.pending.get(d.id);this.pending.delete(d.id);d.error?p.reject(new Error(JSON.stringify(d.error))):p.resolve(d.result);} };} send(m,p={}){const id=++this.id;return new Promise((r,j)=>{this.pending.set(id,{resolve:r,reject:j});this.ws.send(JSON.stringify({id,method:m,params:p}));});} close(){this.ws.close();} }
async function evalValue(cdp,expr){const r=await cdp.send("Runtime.evaluate",{expression:expr,returnByValue:true,awaitPromise:true});return r?.result?.value;}

async function main(){
 await ensureChrome();
 const width=390,height=844;
 const url="http://localhost:5173/#/2021";
 const target=await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`,{method:"PUT"})).json();
 const cdp=new CDP(target.webSocketDebuggerUrl); await cdp.open();
 await cdp.send("Page.enable"); await cdp.send("Runtime.enable");
 await cdp.send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:2,mobile:true});
 await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
 await cdp.send("Emulation.setUserAgentOverride",{userAgent:"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"});
 await cdp.send("Emulation.setEmulatedMedia",{media:"",features:[{name:"pointer",value:"coarse"},{name:"hover",value:"none"},{name:"any-pointer",value:"coarse"}]});
 await sleep(500); await cdp.send("Page.navigate",{url}); await sleep(2000);
 const row=await evalValue(cdp,`(()=>{const e=document.querySelector('.vc-row');const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
 await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:row.x,y:row.y,id:1}]}); await sleep(50); await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]}); await sleep(1500);
 const bar=await evalValue(cdp,`(()=>{const e=document.querySelector('.mplayer-bar-main');const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
 await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:bar.x,y:bar.y,id:1}]}); await sleep(50); await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]}); await sleep(1500);
 const seek=await evalValue(cdp,`(()=>{const e=document.querySelector('.mplayer-seek-range');const r=e.getBoundingClientRect();return {left:r.left,width:r.width,top:r.top+ r.height/2};})()`);
 const startX=seek.left+seek.width*0.1;
 const endX=seek.left+seek.width*0.6;
 await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:startX,y:seek.top,id:1}]}); await sleep(100);
 for(let i=1;i<=5;i++){
   const x=startX+(endX-startX)*i/5;
   await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x,y:seek.top,id:1}]}); await sleep(50);
 }
 await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]}); await sleep(500);
 const after=await evalValue(cdp,`(()=>{const i=document.querySelector('.mplayer-seek-range');return {value:Number(i.value),max:Number(i.max)};})()`);
 console.log("DRAG RESULT", JSON.stringify(after));
 try { await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`); } catch {}
 cdp.close();
}
main().catch(e=>{console.error(e);process.exit(1);});
