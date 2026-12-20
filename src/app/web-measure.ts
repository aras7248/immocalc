const hosts = ["rechner.immocow.de"];
const pages: Record<string, string> = {
  "/": "ImmoCalc-Rechner",
  "/login": "Rechner-Anmeldung"
};
const actions: Record<string, string> = {
  "standard-tab": "Standard-Rechner",
  "reverse-tab": "Rückwärts-Rechner",
  "premium-tab": "Premium-Analyse"
};
const sections: Record<string, string> = {};
const sources = ["Direkt / unbekannt", "Google", "Instagram", "Facebook", "LinkedIn", "Bing", "YouTube", "TikTok", "Newsletter", "Bezahlte Anzeigen", "ImmoCow", "Andere Websites"];
const devices = ["Mobil", "Tablet", "Desktop"];
export { hosts, pages, actions, sections, sources, devices };
export const ageGroups=["18–24","25–34","35–44","45–54","55–64","65+"];
export const unitGroups=["Noch keine","1–2","3–5","6–10","11–25","26–50","51+"];
export const publicPages=["Startseite","Hilfe","Kontakt","Checkliste","Demo","Impressum","Datenschutz"];
export const extraActions:Record<string,string>={
  "#checkliste-anfordern":"Zur Checkliste", "#faq":"FAQ öffnen","#funktionen":"Funktionen öffnen",
  "#ueber-uns":"Über uns","#bestand":"Importvorlagen","/":"Startseite öffnen",
  "/datenschutz":"Datenschutz öffnen","/impressum":"Impressum öffnen",
};
export const buttons:Record<string,string>={
  'nav[aria-label="Stationen des Rundgangs"] button':"Rundgang · Station",
  'nav[aria-label="Kapitel"] button':"Funktionen · Kapitel",
  'button[aria-label="Weiter"]':"Rundgang · Weiter",
  'button[aria-label="Zurück"]':"Rundgang · Zurück",
  'button[aria-label="Weiter zur Übersicht"]':"Zur Übersicht",
  'button.app-action--object':"Objektinformationen",
  'button.unit-rent-toggle':"Mietrechner",
  'button.expose-link-action':"Import öffnen",
  'button.saved-object__load':"Objekt laden",
  'button[aria-label^="Gespeicherte Objekte anzeigen"]':"Gespeicherte Objekte",
  '.investment-summary__actions button':"Szenario anzeigen",
  'button.app-action--secondary':"Werte zurücksetzen",
  'button.app-signout':"Abmelden",
  'button[aria-describedby$="-tooltip"]':"Hinweis öffnen",
};
export const knownActions=[...Object.values(actions),...Object.values(extraActions),...Object.values(buttons),
  "Monatlicher Tarif","Jährlicher Tarif","FAQ aufklappen","FAQ zuklappen","Formular absenden",
  "Externer Link","Rechner öffnen","Schaltfläche","Interner Link","Abschnitt öffnen","E-Mail-Link","Telefon-Link"];
export const publicSections:Record<string,string>={
  ...sections,"checkliste-anfordern":"Checkliste · Anmeldung","kennstdudas":"Checkliste · Überblick",
  "nach-der-checkliste":"Checkliste · Inhalt","vergleich-titel":"Vergleich","schritte-titel":"Erste Schritte",
  "finale-titel":"Abschluss","produkt-titel":"Produkt","startseite-titel":"Einstieg",
};
export const scrollMarks=[10,25,50,75,90,100];
export const osList=["iOS","Android","macOS","Windows","Linux","ChromeOS","Sonstige"];
export const browsers=["Chrome","Safari","Firefox","Edge","Opera","Samsung Internet","Sonstige"];
export const screens=["bis 479 px","480–767 px","768–1023 px","1024–1439 px","ab 1440 px"];
export function label(value:unknown){
  if(typeof value!=="string")return "";
  const x=value.trim();
  return /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,63}$/u.test(x)&&!/[0-9]{7,}|(?:\d{1,3}\.){3}\d|[a-f0-9]{16,}/i.test(x)?x:"";
}
export const refDomains=["google.com","google.de","google.at","google.ch","bing.com","facebook.com",
  "instagram.com","tiktok.com","linkedin.com","youtube.com","youtu.be","whatsapp.com","wa.me",
  "t.co","x.com","duckduckgo.com","reddit.com","pinterest.de","pinterest.com","chatgpt.com","perplexity.ai",
  "gemini.google.com","claude.ai","immocow.de","immobilienscout24.de","kleinanzeigen.de","designowl.de"];
export type Step={
  sid:string;view:string;seq:number;page:string;ageSeconds:number;active:number;visible:number;
  depth:number;up:number;down:number;changes:number;clicks:number;trail:[number,string][];
  device:string;browser:string;os:string;language:string;windowSize:string;ref:string;channel:string;
  campaign:string;origin:string;medium:string;variant:string;entry:string;returning:string;
};
