# ImmoCalc Neugestaltung: Abnahme

Stand: 20.12.2026. Grundlage: Design-Leitfaden 1.1 (`~/ClaudeCode/design-leitfaden.md`), Bereich **B** (eingeloggte App), Checkliste 8.3.
Nichts ist committet, gepusht oder veröffentlicht. Keine Änderung an Supabase oder an Echtdaten.

## So öffnest du die Vorschau

| Vorschau | Adresse | Zweck |
|---|---|---|
| `immocalc-stilprobe` | http://localhost:4011 | Neue Oberfläche ohne Anmeldung (nur lokal, nur Entwicklung) |
| `immocalc` | http://localhost:4001 | Echte App mit Anmeldung. Hier meldest du dich selbst an |
| `immocalc-vorher` | http://localhost:4012 | Alter Stand zum Vergleichen |

Angemeldet geprüft am 20.12.2026 in der Testdatenbank (Sait hat sich selbst angemeldet):

| Was | Ergebnis |
|---|---|
| Gefülltes Portfolio | 6 gespeicherte Objekte werden geladen. Summen von Hand nachgerechnet: Kaufpreise 3.999.000 €, Mieten 143.800 €, Rendite 3,60 % stimmen (`nachher/portfolio-gefuellt-desktop-dunkel.jpg`) |
| Kopieren | „Musterstraße 1“ kopiert: Entwurf „Musterstraße 1 (Kopie)“ mit allen Werten, Meldung „Kopie … angelegt“ |
| Speichern | Kopie gespeichert, Meldung „… ist gespeichert“. Portfolio zeigt 7 Objekte, auch nach Neuladen der Seite |
| Gespeichertes Objekt öffnen | Ein gespeichertes Objekt aus dem Portfolio geöffnet, Werte stehen in der Kalkulation |
| Zehnjahres-Hinweis | Steht als hervorgehobener Kasten über der Verkaufstabelle, alle drei Zeilen „steuerfrei“ (`nachher/zehnjahres-hinweis-desktop-hell.jpg`) |
| Löschen | Testeintrag „Musterstraße 1 (Kopie)“ nach Saits Freigabe gelöscht: Rückfrage erscheint, danach wieder 6 Objekte, auch nach Neuladen. Es erscheint keine Erfolgsmeldung |

## Technische Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npx tsc --noEmit` | sauber |
| `npx eslint src` | sauber |
| `npm test` | 144 von 144 grün (vorher 90) |
| `npm run build` | erfolgreich |

## Was neu ist

- **Design-System:** `src/app/tokens.css` (Graphit-Basis wie ImmoCow, eigener Akzent Kobaltblau, alles in OKLCH, Hell und Dunkel). Erkennungsmerkmal ist die „Messlatte“: jede Kennzahl zeigt Minimum, Ziel und den eigenen Wert.
- **Ansichten:** Kalkulation, Rückwärts-Rechner, Analyse, Portfolio, Anmeldung, alle Dialoge. Am Handy Leiste unten mit vier Punkten.
- **Funktionen:** Steuern und Abschreibung, eigene Ziel- und Mindestrenditen als Ampel, Verkauf nach 10, 15 und 20 Jahren mit Steuer, Finanzierungsverlauf mit „schuldenfrei in“, Variantenvergleich, „Objekt kopieren“, Portfolio-Summen.
- **Bank-PDF:** neue Seite „Steuern, Verkauf, Verlauf“ mit Sensitivität.
- **Nur als Plan:** Abo mit Stripe und die Premium-Tiefenanalyse (`docs/premium-ideen.md`).

## Checkliste 8.3

### Zustände und Grenzfälle

| Punkt | Status | Nachweis |
|---|---|---|
| Leer, Laden, Fehler, Erfolg, fehlende Berechtigung, lange Inhalte | Ja, teilweise | Leeres und gefülltes Portfolio, Laden, Speicher-Erfolg, falsches Passwort und Weiterleitung ohne Anmeldung geprüft. Löschen geprüft. **Offen:** Fehler beim Speichern (z. B. ohne Netz), sehr lange Listen |
| 320 px und 200 % Text | Ja | Messung im Browser bei 320 px, auch mit 200 % Schrift: kein Element ragt über den Rand. Breite Tabellen scrollen in ihrem Bereich |
| Fokus bei festen Leisten, Dialoge geben Fokus zurück | **offen** | Fokusring und Sprunglink vorhanden. Rückgabe des Fokus nach Dialogen nicht einzeln durchgeklickt |

### Kontext und Inhalt

| Punkt | Status | Nachweis |
|---|---|---|
| Bereich geklärt | Ja | Bereich B, im Auftrag festgelegt |
| Bestätigte Angaben exakt | Ja | Wortmarke „ImmoCalc von ImmoCow“, keine weiteren Vorgaben |
| Nichts erfunden | Ja | Startwerte sind als Beispiel erkennbar („Musterstraße 1“). Ein unbelegter Satz zum Datenstandort wurde von der Anmeldeseite entfernt |
| Kein Platzhaltertext | Ja | Sichtprüfung aller Ansichten |
| Eine Hauptaktion | Ja | „Speichern“ als einziger gefüllter Knopf je Ansicht |

### Gestaltung

| Punkt | Status | Nachweis |
|---|---|---|
| Nur Tokens, OKLCH | Ja, eine Ausnahme | Suche nach Hex-Werten in `src/app/*.css` und Komponenten: 0 Treffer. Ausnahme siehe unten (Browser-Farbe) |
| Eine Schriftfamilie, nichts unter 12 px | Ja | Nur Inter. Kleinste gemessene Schrift in allen Ansichten: 12 px (56 zu kleine Angaben im Analyse-Bereich angehoben) |
| Abstände und Radien aus den Stufen, Ecken in Ecken | Ja | Abstände `--ic-space-*`, Radien `--ic-radius-*`, innere Radien per `calc()` |
| Rahmen halbtransparent, Schatten aus Stufen | Ja | `--ic-border*` mit Alpha, drei Schattenstufen |
| Dunkelmodus mit eigenen Werten | Ja | `nachher/*-dunkel.jpg`: Seite am dunkelsten, Karten heller, helle Oberkante, kein reines Schwarz |
| Eine Icon-Bibliothek | Ja | Nur Tabler, Strich 1,75, keine Emoji |
| Glas nur an erlaubten Stellen | Ja | Nur Kopfzeile und Handy-Leiste, nie über Zahlen |
| Zehn Design-Details (8.1) | Ja | Siehe Tabelle unten |
| KI-Signale (8.2) | entfällt | Gilt für C und D |

### Bedienung und Barrierefreiheit

| Punkt | Status | Nachweis |
|---|---|---|
| Kontraste Hell und Dunkel | Ja | Im Browser gemessen, 19 Farbpaare je Modus. Niedrigster Wert hell 5,00 : 1, dunkel 4,90 : 1 (heller Hinweistext auf zweiter Fläche) |
| Status nie nur über Farbe | Ja | Ampel immer mit Symbol und Text („Ziel erreicht“, „Unter Minimum“) |
| Tastatur, Fokus sichtbar | Ja | Fokusring 2 px in Akzentfarbe. Scrollbare Tabellen sind per Tastatur erreichbar |
| Touch-Ziele 44 px, Eingaben 16 px | Ja | Gemessen bei 375 px: Felder 44 px hoch, Schrift 16 px. Knöpfe auf Touch mindestens 44 px |
| Beschriftungen | Ja | Symbolknöpfe mit `aria-label` und `title`, Felder mit Label, Fehler mit `role="alert"` |
| Eine `h1`, `lang="de"` | Ja | Je Seite eine `h1`, `lang="de"` im Layout |
| Zoom nicht gesperrt | Ja | Kein `user-scalable`, kein `maximum-scale` |

### Bewegung

| Punkt | Status | Nachweis |
|---|---|---|
| Nur erlaubte Eigenschaften | Ja, eine Abweichung | Kein `transition: all`, kein `ease-in`, kein `scale(0)` (Suche: 0 Treffer). Abweichung siehe unten (Mietbalken) |
| Dauern und Kurven | Ja | Tokens `--ic-fast`, `--ic-slow`, `--ic-ease` |
| Weniger Bewegung | Ja | Eigener Block für `prefers-reduced-motion` in beiden Stildateien |
| Endlose Bewegung | entfällt | Nur Ladekreisel während des Ladens |

### Responsiv und Technik

| Punkt | Status | Nachweis |
|---|---|---|
| 390, 768, 1024, 1440 px | Ja | Gemessen bei 320, 375, 768, 1024 und 1440 px, kein seitlicher Überlauf. Bilder: `nachher/kalkulation-tablet-hell.jpg`, `*-handy-*.jpg` |
| `dvh`, sichere Ränder | Ja | `100vh` immer mit `100dvh` dahinter, Handy-Leiste mit `safe-area-inset-bottom` |
| Bilder | entfällt | Keine Fotos, Logo ist eine eingebettete Vektorgrafik |
| LCP, CLS, TBT | **offen** | Nicht gemessen. Sinnvoll erst auf der veröffentlichten Seite |
| Sichtprüfung Desktop und Handy | Ja, mit Einschränkung | Alle Ansichten in der Vorschau geprüft. Kein echtes Handy, siehe unten |

## Die zehn Design-Details (8.1)

| Nr. | Detail | Status |
|---|---|---|
| 1 | Ecken in Ecken | Ja |
| 2 | Rahmen halbtransparent | Ja |
| 3 | Farben in OKLCH, Kontrast ab 4,5 : 1 | Ja |
| 4 | Verläufe in OKLCH | Ja |
| 5 | Icon-Strich passend, eine Bibliothek | Ja |
| 6 | Weiche Kante an Scroll-Bereichen, nur wo noch Inhalt kommt | Ja (`ScrollFade` für alle breiten Tabellen) |
| 7 | Icon-Wechsel mit Unschärfe | Ja (Hell/Dunkel-Schalter) |
| 8 | Dunkelmodus mit Tiefe | Ja |
| 9 | Höhe nie nur `100vh` | Ja |
| 10 | Produktfotos | entfällt |

## Bewusste Abweichungen und offene Punkte

| Was | Wo | Warum | Ersatz oder nächster Schritt |
|---|---|---|---|
| Zwei feste Farbwerte | `src/app/layout.tsx` (`themeColor`) | Browser verstehen dort kein OKLCH | Werte entsprechen den Tokens für den Seitenhintergrund |
| Mietbalken animiert die Breite | `.ic-rentbar__segment` | Anteile ändern sich beim Tippen, eine Verschiebung wäre irreführend | Bei „weniger Bewegung“ abgeschaltet |
| Vorschau ohne Anmeldung | `src/context/AuthContext.tsx` | Damit die Oberfläche ohne Passwort sichtbar ist | Wirkt nur lokal im Entwicklungsmodus mit gesetztem Schalter. Auf Wunsch wieder entfernen |
| Neue Startwerte | `src/app/page.tsx` | Beim Öffnen steht sofort ein Ergebnis da | Miete 2.200 €, Instandhaltung 1 €/m², Verwaltung 30 €, Rücklage 50 € |
| Zehnjahresfrist beim Verkauf | `src/domain/immocalc/tax.ts` | **Entschieden von Sait am 20.12.2026:** Verkauf nach 10 vollen Jahren gilt als steuerfrei | Gut sichtbarer Hinweis im Verkaufsszenario und wortgleich im Bank-PDF (Notarverträge maßgeblich, Beurkundung nach Fristablauf, § 23 Abs. 1 Nr. 1 EStG). Eigener Test schreibt „genau 10 Jahre = steuerfrei“ fest |
| Rechtsquellen | §§ 7 und 23 EStG | Nur über eine Zusammenfassung geprüft, nicht im Wortlaut | Vor Veröffentlichung im Wortlaut gegenlesen oder Steuerberater fragen |
| Varianten werden nicht gespeichert | Analyse, „Eigene Varianten“ | Speichern hätte eine Datenbank-Änderung gebraucht | Später mit dem Abo |
| Handy-Leiste | Unten, vier Punkte | Nur in der Vorschau bei 375 px gesehen | Auf einem echten Handy prüfen |
| Bank-PDF im alten Look | `src/lib/premiumAssessmentReport.ts` | Auftrag war die inhaltliche Erweiterung | Eigener Schritt: PDF an das neue Design anpassen (Logo, Farben) |
| Analyse-Bereich | `src/app/globals.css` | Nutzt noch die alten Klassen, über die Token-Brücke neu eingefärbt | Später auf die neuen Bausteine umziehen |
| Steuer in KI-Chat, IRR und Sensitivität | `src/lib/premiumChat.ts`, Analyse | Diese Werte rechnen weiter vor Steuern | Steht so in App und PDF. Eigener Schritt |

## Bilder

- Vorher: `docs/screenshots/vorher/` (Kalkulation, Desktop und Handy, hell und dunkel)
- Nachher: `docs/screenshots/nachher/` (Kalkulation, Rückwärts, Analyse, Finanzierungsverlauf, Verkaufsszenarien, Varianten, Portfolio, Dialog, Anmeldung, Tablet, Bank-PDF)
