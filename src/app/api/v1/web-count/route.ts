import { isIP } from "node:net";
import {ageGroups,unitGroups,hosts,pages,sources,devices,osList,browsers,knownActions,publicSections,refDomains,screens,scrollMarks,label,type Step} from "../../../web-measure";

const endpoint = "https://marketing-monkey-cockpit.sunny-ocean-8799.chatgpt.site/collect";
const empty = (status: number) => new Response(null, {status, headers: {"Cache-Control":"no-store"}});
let windowStart = 0, requests = 0;
const allowedPages=Object.values(pages);
const marks=scrollMarks.map(n=>n+" %");
const valid:Record<string,string[]>={
  page:allowedPages, measured:allowedPages, engaged:allowedPages, focusTime:allowedPages, activeTime:allowedPages,
  landing:allowedPages,source:sources,device:devices,screen:screens,browser:browsers,os:osList,visitor:["1"],
  ref:[...refDomains,"Intern","Andere Website","Ohne Verweis"], returning:["Wiederkehrend","Erstmals gemessen"],
  section:Object.values(publicSections),click:knownActions,scroll:marks,
  grid:Array.from({length:80},(_,i)=>String(i)),age:ageGroups,units:unitGroups,
};
const traces=new Set([...knownActions.flatMap(a=>["Kopf","Fuß","Inhalt","Menü"].map(z=>z+" · "+a)),
  ...valid.section.map(s=>"Bereich · "+s),...marks.map(m=>"Tiefe · "+m)]);
function ensure(ok:unknown):asserts ok {if(!ok)throw new Error("invalid");}
function allowed(k:string,v:string){
  if(typeof v!=="string"||!v)return false;
  if(["origin","campaign","medium","variant"].includes(k))return v===label(v);
  if(k==="language")return /^[a-z]{2}$/.test(v);
  if(k==="path"||k==="depth"||k==="heat"){
    const [page,x,other]=v.split(k==="path"?" → ":" · ");
    return other===undefined&&allowedPages.includes(page)&&(k==="depth"?marks:k==="heat"?valid.grid:allowedPages).includes(x);
  }
  return Object.hasOwn(valid,k)&&valid[k].includes(v);
}
const id=(v:unknown)=>typeof v==="string"&&/^[a-f0-9]{32}$/.test(v);
function detail(s:Step){
  ensure(id(s.sid)&&id(s.view)&&Number.isSafeInteger(s.seq)&&s.seq>0);
  const {sid,view,seq,page,ageSeconds,active,visible,depth,up,down,changes,clicks,device,browser,os,language,windowSize,ref,channel,campaign,origin,medium,variant,entry,returning}=s;
  for(const [k,v] of Object.entries({page,device,browser,os,language,screen:windowSize,ref,source:channel,returning}))ensure(allowed(k,v));
  for(const x of [campaign,origin,medium,variant])ensure(x===label(x));
  ensure(entry==="Einstieg"||entry==="Folgeseite");
  ensure([active,visible,ageSeconds,changes,clicks,depth].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=86400));
  ensure([up,down].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=100000000));
  ensure(depth<=100&&active<=visible&&visible<=ageSeconds);
  ensure(Array.isArray(s.trail)&&s.trail.length<=48);
  const trail=s.trail.map(([t,l])=>{ensure(Number.isSafeInteger(t)&&t>=0&&t<=ageSeconds&&traces.has(l));return [t,l];});
  return {sid,view,seq,page,ageSeconds,active,visible,depth,up,down,changes,clicks,device,browser,os,language,windowSize,ref,channel,campaign,origin,medium,variant,entry,returning,trail};
}
const states:Record<string,string>={BW:"Baden-Württemberg",BY:"Bayern",BE:"Berlin",BB:"Brandenburg",HB:"Bremen",HH:"Hamburg",HE:"Hessen",MV:"Mecklenburg-Vorpommern",NI:"Niedersachsen",NW:"Nordrhein-Westfalen",RP:"Rheinland-Pfalz",SL:"Saarland",SN:"Sachsen",ST:"Sachsen-Anhalt",SH:"Schleswig-Holstein",TH:"Thüringen"};
function geo(h:Headers){
  let city="";
  try{city=decodeURIComponent(h.get("x-vercel-ip-city")||"").replaceAll("+"," ");}catch{}
  const cc=h.get("x-vercel-ip-country")||"",r=h.get("x-vercel-ip-country-region")||"";
  const country=/^[A-Z]{2}$/.test(cc)?cc:"XX";
  const region=/^[A-Z0-9]{1,4}$/.test(r)?(country==="DE"&&states[r]||country+"-"+r):"Unbekannt";
  return {country,region,city:/^[\p{L} .'\x2d]{1,60}$/u.test(city)?city:"Unbekannt"};
}
const hex=(input:ArrayBuffer)=>Array.from(new Uint8Array(input),b=>b.toString(16).padStart(2,"0")).join("");
async function diagnostic(h:Headers,code:string){
  const ip=h.get("x-real-ip");
  ensure(id(code)&&ip&&isIP(ip));
  const bytes=new TextEncoder().encode(code);
  const key=await crypto.subtle.importKey("raw",bytes,"AES-GCM",false,["encrypt"]);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(ip));
  return {key:hex(await crypto.subtle.digest("SHA-256",bytes)),cipher:hex(iv.buffer)+hex(encrypted)};
}
async function payload(request:Request){
  ensure(Number(request.headers.get("content-length"))<=11000);
  const raw=await request.text();
  ensure(raw.length<=10000);
  const data=JSON.parse(raw);
  if(data.forget){ensure(id(data.forget));return {forget:data.forget};}
  if(data.diagnosis){ensure(data.consent==="ip-once-15min");return {diagnosis:await diagnostic(request.headers,data.diagnosis)};}
  ensure(Array.isArray(data.events)&&data.events.length<=32);
  const step=data.step?{...detail(data.step),...geo(request.headers)}:undefined;
  const events:(string|number)[][]=[];
  for(const pair of data.events){
    ensure(Array.isArray(pair));
    const [k,v,n]=pair;
    ensure(typeof k==="string"&&allowed(k,v)&&!!step!==["age","units"].includes(k));
    if(k==="activeTime"||k==="focusTime"){
      ensure(pair.length===3&&Number.isInteger(n)&&n>0&&n<=86400);
      events.push([k,v,n]);
    }else{ensure(pair.length===2);events.push([k,v]);}
  }
  ensure(step||(events.length&&events.length<=2));
  if(step&&events.some(([k])=>k==="source")){
    const now=new Date(),timeZone="Europe/Berlin";
    const hour=now.toLocaleString("de-DE",{timeZone,hour:"2-digit",hourCycle:"h23"}).slice(0,2);
    const weekday=now.toLocaleString("de-DE",{timeZone,weekday:"long"});
    for(const [k,v] of Object.entries({...geo(request.headers),hour,weekday}))events.push([k,v]);
  }
  return {events,step};
}
async function relay(request: Request, probe: boolean) {
  const host = new URL(request.url).hostname;
  if (!hosts.includes(host)) return empty(404);
  const token = process.env.MARKETING_MONKEY_SITE_TOKEN;
  if (!token) return empty(503);
  if (Date.now() - windowStart >= 60000) { windowStart = Date.now(); requests = 0; }
  if (++requests > 300) return empty(429);
  if (!probe&&(request.headers.get("origin") !== "https://" + host ||
        request.headers.get("content-type") !== "application/json" ||
        request.headers.get("x-measure") !== "consented-v2")) return empty(403);
  let body;
  try {body=JSON.stringify({host,...(probe?{probe:true}:await payload(request))});}
  catch{return empty(400);}
  try {
    const response = await fetch(endpoint, {
      method:"POST", cache:"no-store", redirect:"error", signal:AbortSignal.timeout(4500),
      headers:{"Content-Type":"application/json","OAI-Sites-Authorization":"Bearer " + token},body
    });
    if (!response.ok) return empty(502);
    const result = await response.json();
    return empty((probe ? result.ready === host&&result.version===2 : result.ok === true) ? 204 : 502);
  } catch { return empty(503); }
}
export function POST(request: Request) { return relay(request,false); }
export async function GET(request: Request) {
  const result = await relay(request,true);
  return Response.json({ready: result.ok,version:2},{status:result.ok ? 200 : result.status,headers:{"Cache-Control":"no-store"}});
}
