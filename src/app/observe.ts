import {actions,buttons,devices,extraActions,hosts,publicPages,publicSections,refDomains,screens,scrollMarks,sources,label,type Step} from "./web-measure";

export const consentKey="web-choice-v2";
const lastKey="web-last-v2", sessionKey="web-visit-v2", previousKey="web-previous-v2";
const expiry=180*86400000;
export function choice(): "yes"|"no"|"ask"{
  try {
    const [answer, when]=(localStorage.getItem(consentKey)||"").split("/");
    if (Number(when)>Date.now()-expiry&&(answer==="yes"||answer==="no"))return answer;
    if(localStorage.getItem("web-choice-v1")?.startsWith("no/")&&Number(localStorage.getItem("web-choice-v1")?.split("/")[1])>Date.now()-expiry)return "no";
    return "ask";
  }catch{return "no";}
}
export function post(data:unknown){
  return fetch("/api/v1/web-count",{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",
    redirect:"error",keepalive:true,headers:{"Content-Type":"application/json","X-Measure":"consented-v2"},
    body:JSON.stringify(data)}).then(r=>r.ok).catch(()=>false);
}
export function forget(){
  const sid=localStorage.getItem(sessionKey);
  for(const key of [lastKey,sessionKey,previousKey,"web-last-v1","web-choice-v1"])localStorage.removeItem(key);
  if(sid)void post({forget:sid});
}
const uid=()=>crypto.randomUUID().replaceAll("-","");
const sessionLimit=1800000;
const day=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin"});
function dimensions(){
  const params=new URLSearchParams(location.search);
  const [origin,medium,campaign,variant]=["source","medium","campaign","content"].map(k=>label(params.get("utm_"+k)));
  let host="";
  try{host=new URL(document.referrer).hostname.toLowerCase();}catch{}
  const ref=host===location.hostname?"Intern":refDomains.find(v=>host===v||host.endsWith("."+v))||(host?"Andere Website":"Ohne Verweis");
  const paid=["cpc","ppc","paid","paid_social","display","cpm"].includes(medium.toLowerCase())||params.has("gclid");
  const key=(origin||ref).toLowerCase().split(".")[0];
  const channel=paid?"Bezahlte Anzeigen":/^(email|newsletter)$/i.test(medium)?"Newsletter":
    sources.find(v=>v.toLowerCase()===key)||(/^(google|gemini)$/.test(key)?"Google":hosts.includes(host)?"ImmoCow":
      origin||host&&ref!=="Intern"?"Andere Websites":"Direkt / unbekannt");
  const ua=navigator.userAgent;
  const os=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1?"iOS":
    /Android/.test(ua)?"Android":/Windows/.test(ua)?"Windows":/Mac OS/.test(ua)?"macOS":/CrOS/.test(ua)?"ChromeOS":/Linux/.test(ua)?"Linux":"Sonstige";
  const browser=/Edg/.test(ua)?"Edge":/OPR\//.test(ua)?"Opera":/SamsungBrowser/.test(ua)?"Samsung Internet":
    /Firefox|FxiOS/.test(ua)?"Firefox":/Chrome|CriOS/.test(ua)?"Chrome":/Safari/.test(ua)?"Safari":"Sonstige";
  return {origin,medium,campaign,variant,channel,ref,os,browser,language:navigator.language?.slice(0,2).toLowerCase()||"xx",
    device:devices[innerWidth<700?0:innerWidth<1024?1:2],windowSize:screens[[480,768,1024,1440].filter(w=>innerWidth>=w).length]};
}
function actionName(target:Element,page:string){
  const key=target.id;
  if(Object.hasOwn(actions,key))return actions[key];
  if(target.matches("a")){
    const a=target as HTMLAnchorElement;
    if(a.protocol==="mailto:")return "E-Mail-Link";
    if(a.protocol==="tel:")return "Telefon-Link";
    if(a.hostname==="rechner.immocow.de")return "Rechner öffnen";
    if(!hosts.includes(a.hostname))return "Externer Link";
    for(const k of [a.hash,a.pathname]){
      if(Object.hasOwn(actions,k))return actions[k];
      if(Object.hasOwn(extraActions,k))return extraActions[k];
    }
    return "Interner Link";
  }
  if(target.matches("summary"))return target.closest("details")?.open?"FAQ zuklappen":"FAQ aufklappen";
  if(target.matches('button[type="submit"]')&&page==="Checkliste")return "Formular absenden";
  if(target.matches('[aria-label="Abrechnungszeitraum"] button'))return target.previousElementSibling?"Jährlicher Tarif":"Monatlicher Tarif";
  return Object.entries(buttons).find(([s])=>target.matches(s))?.[1]||"Schaltfläche";
}
export function observe(page:string){
  const start=Date.now();
  const isPublic=publicPages.includes(page);
  const prior=Number(localStorage.getItem(lastKey))||0;
  const old=localStorage.getItem(sessionKey);
  const first=!old||start-prior>=sessionLimit||!prior;
  const sid=first?uid():old;
  const previous=first?"":localStorage.getItem(previousKey)||"";
  const step:Step={sid,view:uid(),seq:0,page,ageSeconds:0,active:0,visible:0,depth:0,up:0,down:0,changes:0,clicks:0,trail:[],
    ...dimensions(),entry:first?"Einstieg":"Folgeseite",returning:prior?"Wiederkehrend":"Erstmals gemessen"};
  localStorage.setItem(sessionKey,sid);localStorage.setItem(previousKey,page);localStorage.setItem(lastKey,String(start));
  let batch:(string|number)[][]=[],timer=0,stopped=false,visible=0,active=0,focusAt=start,lastAction=start,lastSaved=start;
  let shown=!document.hidden,focused=document.hasFocus(),lastY=window.scrollY,dir=0,engaged=false;
  const seconds=()=>Math.min(86400,Math.floor((Date.now()-start)/1000));
  const trace=(v:string)=>{if(step.trail.length<48)step.trail.push([seconds(),v]);};
  function tick(){
    const now=Date.now();
    if(shown){
      visible+=Math.max(0,now-focusAt);
      if(focused)active+=Math.max(0,Math.min(now,lastAction+60000)-focusAt);
    }
    focusAt=now;
  }
  function flush(){
    clearTimeout(timer);timer=0;
    if(stopped||choice()!=="yes"||localStorage.getItem(sessionKey)!==sid)return;
    tick();
    const before=step.visible,was=step.active;
    step.ageSeconds=seconds();step.visible=Math.min(step.ageSeconds,Math.floor(visible/1000));step.active=Math.min(step.visible,Math.floor(active/1000));
    if(step.visible>before)batch.push(["focusTime",page,step.visible-before]);
    if(step.active>was)batch.push(["activeTime",page,step.active-was]);
    if(!engaged&&step.active>=10){batch.push(["engaged",page]);engaged=true;}
    if(!batch.length&&step.seq>0&&!changed)return;
    changed=false;step.seq++;
    void post({events:batch,step});batch=[];
  }
  let changed=true;
  function count(kind:string,v:string){
    if(stopped||!v)return;
    if(batch.length>=25)flush();
    batch.push([kind,v]);
    if(!timer)timer=window.setTimeout(flush,900);
  }
  function touch(){
    tick();
    if(Date.now()-lastAction>sessionLimit){restart();return false;}
    if(Date.now()-lastSaved>1000&&choice()==="yes"&&localStorage.getItem(sessionKey)===sid){lastSaved=Date.now();localStorage.setItem(lastKey,String(lastSaved));}
    lastAction=Date.now();return true;
  }
  let nextStop:(()=>void)|undefined;
  function restart(){
    if(stopped)return;
    cleanup();
    if(choice()==="yes"&&!document.hidden)nextStop=observe(page);
  }
  function click(e:MouseEvent){
    if(!e.isTrusted||!(e.target instanceof Element)||e.target.closest("[data-web-choice],input,textarea,select,[contenteditable]"))return;
    if(!touch())return;
    const target=e.target.closest('button,a,summary,[role="button"],[role="tab"]');
    if(target&&(!target.closest("form")||page==="Checkliste")){
      const name=actionName(target,page);
      const zone=target.closest("header")?"Kopf":target.closest("footer")?"Fuß":target.closest("nav")?"Menü":"Inhalt";
      step.clicks++;count("click",name);trace(zone+" · "+name);
    }
    if(isPublic&&e.detail>0&&!e.target.closest("form")){
      const x=Math.floor(e.pageX*8/document.documentElement.scrollWidth),y=Math.floor(e.pageY*10/document.documentElement.scrollHeight);
      if(x>=0&&x<8&&y>=0&&y<10){
        const cell=String(y*8+x);
        count("heat",page+" · "+cell);
        if(page==="Startseite")count("grid",cell);
      }
    }
  }
  function depth(){
    const height=document.documentElement.scrollHeight;
    if(!height)return;
    const current=Math.min(100,Math.floor(100*(window.scrollY+innerHeight+2)/height));
    for(const mark of scrollMarks)if(step.depth<mark&&current>=mark){
      count("depth",page+" · "+mark+" %");trace("Tiefe · "+mark+" %");
      if(page==="Startseite"&&[25,50,75,100].includes(mark))count("scroll",mark+" %");
    }
    step.depth=Math.max(step.depth,current);
  }
  function scroll(){
    const diff=Math.round(window.scrollY-lastY);
    if(!diff||!touch())return;
    lastY=window.scrollY;
    if(diff>0)step.down=Math.min(100000000,step.down+diff);else step.up=Math.min(100000000,step.up-diff);
    if(Math.abs(diff)>3){if(dir&&dir!==Math.sign(diff))step.changes=Math.min(86400,step.changes+1);dir=Math.sign(diff);}
    changed=true;depth();
  }
  function visibility(){
    tick();shown=!document.hidden;focused=document.hasFocus();
    if(!shown)flush();else touch();
  }
  function focus(){tick();focused=document.hasFocus();if(focused)touch();}
  function interaction(){if(!document.hidden)touch();}
  if(!prior||!Number.isFinite(prior)||day.format(start)!==day.format(prior))count("visitor","1");
  if(first){
    for(const [k,v] of Object.entries({source:step.channel,device:step.device,browser:step.browser,os:step.os,language:step.language,
      screen:step.windowSize,ref:step.ref,landing:page,returning:step.returning,campaign:step.campaign,origin:step.origin,
      medium:step.medium,variant:step.variant}))count(k,v);
  }
  if(previous)count("path",previous+" → "+page);
  count("page",page);count("measured",page);
  let observer:IntersectionObserver|undefined;
  if(isPublic&&"IntersectionObserver" in window){
    observer=new IntersectionObserver(items=>{
      for(const item of items)if(item.isIntersecting){
        const name=publicSections[item.target.id];if(!name)continue;
        count("section",name);trace("Bereich · "+name);observer?.unobserve(item.target);
      }
    },{rootMargin:"0px 0px -15% 0px"});
    for(const id of Object.keys(publicSections)){const node=document.getElementById(id);if(node)observer.observe(node);}
  }
  depth();
  document.addEventListener("click",click,true);
  window.addEventListener("scroll",scroll,{passive:true});
  window.addEventListener("focus",focus);window.addEventListener("blur",focus);
  window.addEventListener("pointerdown",interaction,{passive:true});
  window.addEventListener("keydown",interaction);
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("pagehide",flush);
  const heartbeat=window.setInterval(()=>{if(shown&&Date.now()-lastAction<sessionLimit)flush();},20000);
  function cleanup(){
    if(stopped)return;
    observer?.disconnect();clearInterval(heartbeat);
    document.removeEventListener("click",click,true);window.removeEventListener("scroll",scroll);
    window.removeEventListener("focus",focus);window.removeEventListener("blur",focus);
    window.removeEventListener("pointerdown",interaction);window.removeEventListener("keydown",interaction);
    document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",flush);
    flush();stopped=true;
  }
  return ()=>{cleanup();nextStop?.();};
}
