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
export type Counter = [string, string];

export function validCounter(pair: unknown): pair is Counter {
  if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[1] !== "string") return false;
  const [kind, label] = pair;
  switch (kind) {
    case "visitor": return label === "1";
    case "source": return sources.includes(label);
    case "device": return devices.includes(label);
    case "page": return Object.values(pages).includes(label);
    case "click": return Object.values(actions).includes(label);
    case "section": return Object.values(sections).includes(label);
    case "scroll": return !!sections.preise && ["25 %", "50 %", "75 %", "100 %"].includes(label);
    case "grid": return !!sections.preise && /^(?:[0-9]|[1-7][0-9])$/.test(label);
    default: return false;
  }
}
