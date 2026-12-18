"use client";
import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";
import {hosts,pages,ageGroups,unitGroups,label} from "./web-measure";
import {consentKey,observe,post,forget,choice} from "./observe";
import styles from "./WebChoice.module.css";

const property="G-3XYMKKBX96";
const partnerKey="web-services-v2";
let running="";
type Services=Window & {dataLayer?:unknown[];clarity?:((...args:unknown[])=>void)&{q?:unknown[]}};
function eligible(){
  return ["www.immocow.de","immocow.de"].includes(location.hostname)&&location.pathname==="/"&&
    [...new URLSearchParams(location.search)].every(([k,v])=>/^utm_(source|medium|campaign|content)$/.test(k)&&label(v)===v)&&
    (!location.hash||/^#[a-z-]{1,34}$/.test(location.hash))&&
    (!document.referrer||!document.referrer.slice(document.referrer.indexOf("/",8)+1).match(/[?@=]/));
}
function loadScript(src:string){
  const node=document.createElement("script");node.async=true;node.referrerPolicy="no-referrer";node.src=src;document.head.appendChild(node);
}
function services(flags:string){
  const w=window as Services;
  if(running&&(running!==flags||!eligible())){
    if(running.includes("c"))w.clarity?.("consentv2",{ad_Storage:"denied",analytics_Storage:"denied"});
    Object.assign(w,{["ga-disable-"+property]:true});
    for(const key of document.cookie.split(";").map(x=>x.trim().split("=")[0])){
      if(/^(_ga(_[a-zA-Z0-9]+)?|_clck|_clsk)$/.test(key))
        document.cookie=key+"=; Path=/; Max-Age=0; Secure";
        if(/^(_clck|_clsk)$/.test(key))document.cookie=key+"=; Domain=immocow.de; Path=/; Max-Age=0; Secure";
    }
    location.reload();return;
  }
  if(!flags||running||!eligible())return;
  running=flags;
  // Leave this document for every internal route so no third-party tag follows into the application.
  window.addEventListener("click",e=>{
    const a=e.target instanceof Element?e.target.closest("a"):null;
    if(!a||a.target||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.hasAttribute("download"))return;
    if(a.origin===location.origin&&(a.pathname!==location.pathname||a.search!==location.search)){
      e.preventDefault();location.assign(a.href);
    }
  },true);
  window.addEventListener("popstate",()=>{if(!eligible())location.reload();});
  if(flags.includes("g")){
    w.dataLayer=w.dataLayer||[];
    function gtag(...items:unknown[]){
      // The tag consumes an Arguments object.
      // eslint-disable-next-line prefer-rest-params
      if(items.length)w.dataLayer?.push(arguments);
    }
    gtag("consent","default",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
    gtag("js",new Date());
    gtag("config",property,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
      cookie_domain:"none",cookie_expires:15552000,cookie_update:false});
    gtag("event","page_view",{page_location:location.origin+location.pathname+location.search,page_referrer:document.referrer?new URL(document.referrer).origin:""});
    loadScript("https://www.googletagmanager.com/gtag/js?id="+property);
  }
  if(flags.includes("c")){
    const queue:unknown[]=[];
    const clarity=Object.assign((...args:unknown[])=>{queue.push(args);},{q:queue});
    w.clarity=clarity;
    clarity("consentv2",{ad_Storage:"denied",analytics_Storage:"granted"});
    loadScript("https://www.clarity.ms/tag/zuzdqabyo1");
  }
}
function readFlags(){
  try{
    const [flags,when]=(localStorage.getItem(partnerKey)||"").split("/");
    return Number(when)>Date.now()-180*86400000?flags:"";
  }catch{return "";}
}
export default function WebChoice(){
  const path=usePathname();
  const page=path&&Object.hasOwn(pages,path)?pages[path]:"";
  const [state,setState]=useState<"off"|"yes"|"no"|"ask">("off");
  const [open,setOpen]=useState(false);
  const [ga,setGa]=useState(false),[clarity,setClarity]=useState(false);
  const [own,setOwn]=useState(false);
  const [age,setAge]=useState(""),[units,setUnits]=useState(""),[sent,setSent]=useState("");
  const [diag,setDiag]=useState(false),[code,setCode]=useState("");
  useEffect(()=>{
    if(!hosts.includes(location.hostname)||navigator.webdriver)return;
    function sync(){
      const value=choice();
      setState(value);
      if(!open){
        const flags=readFlags();
        setGa(flags.includes("g"));setClarity(flags.includes("c"));setOwn(value==="yes");
      }
      services(readFlags());
    }
    const timer=window.setTimeout(sync,0);
    function changed(e:StorageEvent){if(!e.key||e.key===consentKey||e.key===partnerKey)sync();}
    window.addEventListener("storage",changed);window.addEventListener("focus",sync);
    return ()=>{clearTimeout(timer);window.removeEventListener("storage",changed);window.removeEventListener("focus",sync);};
  },[open,path]);
  useEffect(()=>{
    if(state!=="yes"||!page)return;
    let stop:(()=>void)|undefined;
    function begin(){if(!document.hidden&&!stop&&choice()==="yes")stop=observe(page);}
    begin();document.addEventListener("visibilitychange",begin);
    return ()=>{document.removeEventListener("visibilitychange",begin);stop?.();};
  },[state,page]);
  function decide(reject:boolean){
    const value=!reject&&own?"yes":"no";
    const flags=reject?"":(ga?"g":"")+(clarity?"c":"");
    try{
      localStorage.setItem(consentKey,value+"/"+Date.now());
      localStorage.setItem(partnerKey,flags+"/"+Date.now());
      if(value==="no")forget();
      setState(value);services(flags);
    }catch{setState("no");}
    setOpen(false);setDiag(false);setCode("");
  }
  async function diagnose(){
    if(!diag||running||code)return;
    setCode("Wird verschlüsselt …");
    const key=crypto.randomUUID().replaceAll("-","");
    setCode(await post({diagnosis:key,consent:"ip-once-15min"})?key:"Übertragung fehlgeschlagen.");
    setDiag(false);
  }
  if(state==="off"||(!page&&state==="ask"))return null;
  if(state!=="ask"&&!open)return <button type="button" className={styles.toggle} data-web-choice="" onClick={()=>setOpen(true)}>Statistik</button>;
  return <section className={styles.box} data-web-choice="" data-clarity-mask="true" aria-label="Freiwillige Statistik">
    <strong>Welche Statistik erlaubst du?</strong>
    <p>Alles ist freiwillig. Deine Auswahl gilt hier 180 Tage. Du kannst sie unten über „Statistik“ ändern oder widerrufen.</p>
    <label><input type="checkbox" checked={own} onChange={e=>setOwn(e.target.checked)}/> Marketing Monkey</label>
    <p>Für die Verbesserung der Website messen wir Herkunft, Kampagnen, ungefähre Stadt, Gerät, Seiten, Klicks, Zeit und Scrollen. Zufällige Besuchskennung im lokalen Speicher, Verläufe für 7 Tage. Keine Eingabewerte.</p>
    {(eligible()||readFlags())&&<>
      <label><input type="checkbox" checked={ga} onChange={e=>setGa(e.target.checked)}/> Google Analytics · Reichweite</label>
      <label><input type="checkbox" checked={clarity} onChange={e=>setClarity(e.target.checked)}/> Microsoft Clarity · Heatmaps und maskierte Sitzungsaufzeichnungen</label>
      <p>Nur auf der Startseite. Die ausgewählten Anbieter erhalten technische Daten einschließlich IP-Adresse und nutzen Cookies. Verarbeitung in den USA möglich.</p>
    </>}
    <a href="https://www.immocow.de/datenschutz" target="_blank" rel="noopener noreferrer">Datenschutzerklärung</a>
    <div><button type="button" onClick={()=>decide(true)}>{state==="yes"||readFlags()?"Widerrufen":"Ablehnen"}</button>
      <button type="button" onClick={()=>decide(false)}>Auswahl speichern</button></div>
    {open&&<>
      <details><summary>Freiwillige Zielgruppenfrage</summary>
        <p>Nur ab 18 Jahren. Mit „Antwort senden“ stimmst du der einmaligen Zählung zur Zielgruppenanalyse zu. Ohne Zuordnung zum Besuch oder Konto. Danach ist die Antwort nicht mehr einzeln löschbar.</p>
        <label>Altersgruppe <select value={age} onChange={e=>setAge(e.target.value)}><option value="">Keine Angabe</option>{ageGroups.map(v=><option key={v}>{v}</option>)}</select></label>
        <label>Wohneinheiten <select value={units} onChange={e=>setUnits(e.target.value)}><option value="">Keine Angabe</option>{unitGroups.map(v=><option key={v}>{v}</option>)}</select></label>
        <button type="button" disabled={(!age&&!units)||!!sent} onClick={async()=>{
          setSent("Wird gesendet …");setSent(await post({events:[["age",age],["units",units]].filter(a=>a[1])})?"Danke für deine Antwort.":"Übertragung fehlgeschlagen.");
        }}>Antwort senden</button><p role="status">{sent}</p>
      </details>
      <details><summary>Einmalige IP-Diagnose für den Support</summary>
        {running?<p>Bitte zuerst externe Dienste abwählen und speichern.</p>:<>
          <p>Nur bei einem technischen Problem. Der Support kann deine verschlüsselte IP mit deinem Code einmal innerhalb von 15 Minuten abrufen. Ohne Code bleibt sie unlesbar.</p>
          <label><input type="checkbox" checked={diag} onChange={e=>setDiag(e.target.checked)}/> Ich willige ausdrücklich in diese einmalige Übermittlung meiner vollständigen IP-Adresse ein.</label>
          <button type="button" disabled={!diag||!!code} onClick={diagnose}>Diagnose starten</button>
          <p role="status">{code}</p>
        </>}
      </details>
      <div><button type="button" onClick={()=>{setOpen(false);setCode("");setDiag(false);}}>Schließen</button></div>
    </>}
  </section>;
}
