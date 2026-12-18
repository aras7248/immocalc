"use client";

import {useEffect, useState} from "react";
import {usePathname} from "next/navigation";
import {actions, devices, hosts, pages, sections, sources, type Counter} from "./web-measure";
import styles from "./WebChoice.module.css";

const consentKey = "web-choice-v1", lastKey = "web-last-v1";
const expiry = 180 * 86400000;
function choice(): "yes"|"no"|"ask" {
  try {
    const [answer, when] = (localStorage.getItem(consentKey) || "").split("/");
    if (Number(when) > Date.now() - expiry && (answer === "yes" || answer === "no")) return answer;
    localStorage.removeItem(lastKey);
    return "ask";
  } catch { return "no"; }
}

function channel() {
  const params = new URLSearchParams(location.search);
  const medium = params.get("utm_medium")?.toLowerCase();
  if (medium && ["cpc","ppc","paid","paid_social","display"].includes(medium)) return sources[9];
  if (medium === "email" || medium === "newsletter") return sources[8];
  const tag = params.get("utm_source")?.toLowerCase();
  let domain = "";
  try { domain = new URL(document.referrer).hostname; } catch { /* Direktaufruf */ }
  for (const name of sources.slice(1,9)) {
    const key = name.toLowerCase();
    if (tag === key || (!tag && domain.split(".").includes(key))) return name;
  }
  if (domain === location.hostname) return sources[0];
  if (hosts.includes(domain) || domain.endsWith(".immocow.de")) return sources[10];
  return tag || domain ? sources[11] : sources[0];
}

function observe(page: string) {
  const day = new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin"});
  let batch: Counter[] = [], timer = 0, active = true;
  function flush() {
    clearTimeout(timer);
    timer = 0;
    const counters = batch;
    batch = [];
    if (!counters.length || choice() !== "yes") return;
    void fetch("/api/v1/web-count", {
      method:"POST", credentials:"omit", referrerPolicy:"no-referrer", redirect:"error", keepalive:true,
      headers:{"Content-Type":"application/json","X-Measure":"consented-v1"},
      body:JSON.stringify(counters)
    }).catch(()=>{ /* Die Seite bleibt auch bei Ausfall der Messung bedienbar. */ });
  }
  function count(kind: string, value: string) {
    if (!active || choice() !== "yes") return;
    if (batch.length > 11) flush();
    const now = Date.now();
    try {
      const prev = Number(localStorage.getItem(lastKey)) || 0;
      localStorage.setItem(lastKey,String(now));
      if (!prev || day.format(prev) !== day.format(now)) batch.push(["visitor","1"]);
      if (now-prev >= 1800000 || !prev) {
        batch.push(["source",channel()],["device",devices[innerWidth<700?0:innerWidth<1024?1:2]]);
      }
    } catch { return; }
    batch.push([kind,value]);
    if (!timer) timer = window.setTimeout(()=>{timer=0;flush();},700);
  }
  const home = page === "Startseite";
  function click(event: MouseEvent) {
    if (!(event.target instanceof Element) || !event.isTrusted ||
        event.target.closest("[data-web-choice],input,textarea,select,form,[contenteditable]")) return;
    const target = event.target.closest("a,button");
    const link = target instanceof HTMLAnchorElement ? target : null;
    const key = link ? (hosts.includes(link.hostname) ? link.hash || link.pathname : "") : target?.id;
    if (key && Object.hasOwn(actions,key)) count("click",actions[key]);
    if (home && event.detail > 0) {
      const column = Math.floor(event.pageX * 8 / document.documentElement.scrollWidth);
      const row = Math.floor(event.pageY * 10 / document.documentElement.scrollHeight);
      if (column>=0 && column<8 && row>=0 && row<10) count("grid",String(row*8+column));
    }
  }
  let depth = 0;
  function scroll() {
    const total = document.documentElement.scrollHeight;
    while (depth < 100 && (scrollY+innerHeight+2)*100 >= total*(depth+25)) {
      depth += 25;
      count("scroll",depth+" %");
    }
  }
  function hidden() { if (document.hidden) flush(); }
  let observer: IntersectionObserver | undefined;
  count("page",page);
  if (home) {
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(entries=>{
        for (const e of entries) if(e.isIntersecting) {
          count("section",sections[e.target.id]);
          observer?.unobserve(e.target);
        }
      },{rootMargin:"0px 0px -15% 0px"});
      for (const id of Object.keys(sections)) {
        const node = document.getElementById(id);
        if (node) observer.observe(node);
      }
    }
    scroll();
    window.addEventListener("scroll",scroll,{passive:true});
  }
  document.addEventListener("click",click,true);
  document.addEventListener("visibilitychange",hidden);
  window.addEventListener("pagehide",flush);
  return ()=>{
    active=false;
    observer?.disconnect();
    document.removeEventListener("click",click,true);
    window.removeEventListener("scroll",scroll);
    window.removeEventListener("pagehide",flush);
    document.removeEventListener("visibilitychange",hidden);
    flush();
  };
}

export default function WebChoice(){
  const path = usePathname();
  const page = path && Object.hasOwn(pages,path) ? pages[path] : "";
  const [state,setState] = useState<"off"|"yes"|"no"|"ask">("off");
  const [open,setOpen] = useState(false);
  useEffect(()=>{
    if (!hosts.includes(location.hostname) || navigator.webdriver) return;
    function sync() { setState(choice()); }
    const timer = window.setTimeout(sync,0);
    function changed(e: StorageEvent) { if (!e.key || e.key === consentKey) sync(); }
    window.addEventListener("storage",changed);
    window.addEventListener("focus",sync);
    return ()=>{clearTimeout(timer);window.removeEventListener("storage",changed);window.removeEventListener("focus",sync);};
  },[]);
  useEffect(()=>{
    if(state !== "yes" || !page) return;
    let stop: (()=>void) | undefined;
    function begin(){ if(!document.hidden && !stop) stop=observe(page); }
    begin();
    document.addEventListener("visibilitychange",begin);
    return ()=>{document.removeEventListener("visibilitychange",begin);stop?.();};
  },[state,page]);
  function decide(value: "yes"|"no"){
    try {
      localStorage.setItem(consentKey,value+"/"+Date.now());
      if(value==="no") localStorage.removeItem(lastKey);
      setState(value);
    } catch { setState("no"); }
    setOpen(false);
  }
  if(state==="off" || (!page && state==="ask")) return null;
  if(!open && state!=="ask") return <button type="button" className={styles.toggle} data-web-choice onClick={()=>setOpen(true)}>Statistik</button>;
  return <section aria-label="Freiwillige Webanalyse" className={styles.box} data-web-choice>
    <strong>Statistik erlauben?</strong>
    <p>Wir möchten verstehen, welche Bereiche hilfreich sind. Mit deiner Zustimmung zählen wir Besuche, Seitenaufrufe und die Wahl des Rechnermodus sowie Herkunftskanal, Land und Geräteklasse. Eingaben bleiben privat.</p>
    <details><summary>Datenschutz und Widerruf</summary>
      <p>Die Auswahl gilt 180 Tage auf dieser Domain. Nur bei Zustimmung speichern wir auch den letzten Aktivitätszeitpunkt im Browser. Nach 30 Minuten Pause beginnt ein neuer Besuch. Die Auswahl kannst du unten über „Statistik“ jederzeit ändern.</p>
      <p>Der Website-Server bei Vercel verarbeitet die Anfrage und bestimmt das Land. Im privaten Marketing-Monkey-Cockpit auf ChatGPT Sites (Cloudflare) speichern wir zusammengefasste Tageswerte ohne IP-Adresse, Konto-ID oder Sitzungsaufnahme. Es gibt keine Werbe-Cookies für diese Messung.</p>
      <a href="https://www.immocow.de/datenschutz" target="_blank" rel="noopener noreferrer">Datenschutzerklärung</a>
    </details>
    <div><button type="button" onClick={()=>decide("no")}>{state==="yes"?"Widerrufen":"Ablehnen"}</button>
    <button type="button" onClick={()=>decide("yes")}>Erlauben</button></div>
  </section>;
}
