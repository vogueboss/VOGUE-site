import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT=9222; const USER_DATA="C:/Users/kiril/AppData/Local/Temp/vogue-cdp-profile";
function sleep(ms){return new Promise(r=>setTimeout(r,ms));}
async function ensureChrome(){try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);if(r.ok)return;}catch{};const c=spawn(CHROME,["--headless=new",`--remote-debugging-port=${PORT}`,`--user-data-dir=${USER_DATA}`,"--no-first-run","--no-default-browser-check","--disable-gpu"],{detached:true,stdio:"ignore"});c.unref();for(let i=0;i<50;i++){await sleep(200);try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);if(r.ok)return;}catch{}}}
class CDP{constructor(u){this.ws=new WebSocket(u);this.id=0;this.p=new Map();this.ev=[];}async open(){await new Promise((res,rej)=>{this.ws.onopen=res;this.ws.onerror=rej;});this.ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&this.p.has(d.id)){const {resolve,reject}=this.p.get(d.id);this.p.delete(d.id);d.error?reject(new Error(JSON.stringify(d.error))):resolve(d.result);}else this.ev.push(d);};}send(m,p={}){const id=++this.id;return new Promise((res,rej)=>{this.p.set(id,{resolve:res,reject:rej});this.ws.send(JSON.stringify({id,method:m,params:p}));});}close(){this.ws.close();}}
async function main(){
 await ensureChrome();
 const url="http://localhost:5173/#/2021";
 const target=await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`,{method:"PUT"})).json().catch(async()=>await (await fetch(`http://127.0.0.1:${PORT}/json/new?${url}`)).json());
 const cdp=new CDP(target.webSocketDebuggerUrl); await cdp.open();
 await cdp.send("Page.enable"); await cdp.send("DOM.enable"); await cdp.send("CSS.enable"); await cdp.send("Runtime.enable");
 await cdp.send("Emulation.setDeviceMetricsOverride",{width:360,height:844,deviceScaleFactor:2,mobile:true});
 await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
 await sleep(2000);
 const doc=await cdp.send("DOM.getDocument");
 const node=await cdp.send("DOM.querySelector",{nodeId:doc.root.nodeId,selector:".site-header"});
 const matched=await cdp.send("CSS.getMatchedStylesForNode",{nodeId:node.nodeId});
 const out={inline:matched.inlineStyle, matched: (matched.matchedCSSRules||[]).map(r=>({selector:r.rule.selectorList.text, style:r.rule.style.cssText}))};
 writeFileSync("C:/vogue/audit/matched.json", JSON.stringify(out,null,2));
 try{await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`);}catch{}
 cdp.close();
 console.log("done");
}
main().catch(e=>{console.error(e);process.exit(1);});
