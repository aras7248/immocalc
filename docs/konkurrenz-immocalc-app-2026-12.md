# Konkurrenzanalyse: immocalc.app (Develpmnt GmbH)

Stand: 20.12.2026, vierte Fassung: Free-Tarif im Testkonto vollständig durchgegangen. Nur Analyse und Planung, es wurde nichts gebaut.

## Kurzfassung

- Der Wettbewerber ist ein günstiger Rendite-Rechner (3,99 € im Monat, 29,99 € im Jahr, 4 Berechnungen frei) mit geführter Eingabe, Auswertungen in Diagrammen und Bank-PDF.
- Uns fehlen sechs Dinge, die er hat: **Steuern/AfA mit Cashflow nach Steuern (privat oder VV-GmbH)**, **Übersichtsseite über alle Objekte**, **Vergleich von bis zu 3 eigenen Varianten oder Objekten**, **Sensitivitätstabelle**, **persönliche Standardwerte** und eine **Besichtigungs-Checkliste**. Dazu kommt die Abo-Bezahlung, die bei uns noch nicht angebunden ist.
- Wir sind weiter bei Exposé-Import, Rückwärtsrechnung, mehreren Darlehen mit Anschlusszins, DSCR/IRR, Zins- und Fördermittelrecherche, KI-Berater und Bewertungsbericht. Davon zeigt der Wettbewerber öffentlich nichts.
- Empfohlene Reihenfolge: Steuern/AfA, Abo-Bezahlung, Dashboard, Sensitivität, Vergleich.

## Was geprüft wurde und was nicht

| Quelle | Status |
|---|---|
| Startseite (Funktionen, Beispielansichten, Preise, FAQ mit allen 9 Antworten) | zweimal gelesen |
| AGB | gelesen; `robots.txt` erlaubt alle Seiten |
| Blog: alle 17 Beiträge, nur die Stellen, die App-Funktionen beschreiben | gelesen |
| Login- und Registrierungsseite | angesehen, nichts eingegeben |
| Produktvideo (YouTube, 11 Min., Dez. 2024, rund 500 Aufrufe) | **nicht ausgewertet**: Untertitel ließen sich nicht abrufen, ansehen kann ich es nicht |
| App hinter dem Login (Free-Testkonto mit einer Test-Kalkulation aus erfundenen Zahlen) | **Free-Tarif geprüft**: Menü, Dashboard, alle Wizard-Schritte, Cashflow-Auswertung, Checkliste, Einstellungen, Preisseite, Feedback. **Plus-Bereiche:** nicht bedient, nur aus den öffentlich ausgelieferten Beschriftungen abgelesen (Abschnitt 1.0b) |

Folge: Was in Abschnitt 1.0 steht, ist in der App gesehen. Alles andere stammt aus der Selbstdarstellung des Anbieters und ist nicht in der App nachgeprüft. Das Video ist zwei Jahre alt und dürfte den heutigen Stand ohnehin nicht zeigen.

Quellen-Kürzel in den Tabellen: **S** = Startseite, **P** = Preistabelle, **F** = FAQ, **A** = AGB, **B** = Blog, **App** = im Testkonto gesehen.

## 1. Funktionen des Wettbewerbers

### 1.0 Im Testkonto geprüft

**Menü der App** (linke Leiste), mit Sperre laut Plus-Kennzeichnung:

| Bereich | Menüpunkt | Free | Was dort liegt |
|---|---|---|---|
| Berechnung | Auswahlfeld | ja | aktive Kalkulation wählen; Auswertung und Checkliste beziehen sich darauf |
| Übersicht | Dashboard | ja | Liste der Kalkulationen, Knopf „Neue Kalkulation“ |
| Übersicht | Kalkulationen | **Plus** | Portfolio-Übersicht/Vergleich |
| Analyse | Auswertung › Cashflow | ja | einzige freie Auswertung |
| Analyse | Auswertung › Verkaufsszenario | **Plus** | |
| Analyse | Auswertung › Finanzierung | **Plus** | Finanzierungsanalyse |
| Analyse | Auswertung › Bankexport | **Plus** | |
| Analyse | Auswertung › Szenario-Vergleich | **Plus** | |
| Analyse | Auswertung › Sensitivität | **Plus** | |
| Analyse | Besichtigung | ja | Checkliste, nur mit gewählter Kalkulation |
| Konto | Feedback | ja | Vorschläge einreichen und abstimmen |
| Konto | Einstellungen | ja | Standardwerte, Profil, Konto löschen |
| Konto | ImmoCalc+ | – | Preisseite mit Abo-Abschluss |

Ein Klick auf einen Plus-Punkt führt ohne Vorschau direkt zur Preisseite.

**Wizard:** fünf Schritte in dieser Reihenfolge: Stammdaten, Nebenkosten, Finanzierung, Instandhaltung (Hausgeld, Rücklagen, Mietausfall), Auswertung. Einen eigenen Steuer-Schritt gibt es nicht; die Steuerangaben kommen aus den Einstellungen.

Schritt 1 „Stammdaten“, alle Felder Pflicht, „Weiter“ ist bis dahin gesperrt:

| Feld | Hinweis |
|---|---|
| Name der Immobilie | freier Text, mit Info-Symbol |
| Kaufpreis | in € |
| Kaufdatum | mit heutigem Datum vorbelegt |
| Wohnfläche | in m² |
| Kaltmiete je m² | in € |
| Mieteinnahmen für Stellplätze o. ä. | in € pro Monat |
| Kaltmiete monatlich | gesperrt, wird berechnet: Miete je m² × Fläche + Stellplatz-Einnahmen |

Unter den Feldern erscheint sofort die Bruttomietrendite, verglichen mit der eigenen Zielrendite aus den Einstellungen und mit dem „Durchschnitt der Plattform“.

Es gibt nur eine Miete je Objekt (über den Quadratmeterpreis), keine Liste einzelner Einheiten, kein Baujahr, keine Adresse.

Schritt 2 „Nebenkosten“:

| Feld | Hinweis |
|---|---|
| Bundesland | Pflicht, aus den Einstellungen vorbelegt; setzt die Grunderwerbsteuer |
| Maklerprovision, Notarkosten | Pflicht, in % |
| Renovierungskosten, Sonstiges | freiwillig, in € |

Darunter: Summe der Nebenkosten mit Balken für die Anteile Notar/Grundbuch, Makler und Grunderwerbsteuer.

Schritt 3 „Finanzierung“:

| Feld | Hinweis |
|---|---|
| Finanzierungsgrad **oder** Kredithöhe | umschaltbar; Regler 0 bis 120 %, bezogen auf den Kaufpreis (90 % von 250.000 € ergab 225.000 €) |
| Anfängliche Tilgung, Zinsen | Pflicht, in %, aus den Einstellungen vorbelegt |

Darunter: monatliche Belastung, Gesamtkosten des Kredits, „schuldenfrei in X Jahren“, Balken Zins gegen Tilgung. Es gibt **kein** Feld für Zinsbindung, Anschlusszins, Sondertilgung oder ein zweites Darlehen.

Schritt 4 „Instandhaltung“ (enthält auch Abschreibung und Steuer):

| Gruppe | Felder |
|---|---|
| Instandhaltung | Kosten je m² und Jahr (Monatswert wird berechnet), Mietausfall in % (vorbelegt 3) |
| Hausgeld | gesamt; davon nicht umlagefähig; davon WEG-Rücklage; Grundsteuer im Monat. Die „davon“-Felder werden erst frei, wenn das übergeordnete Feld gefüllt ist |
| Abschreibung | Schalter für degressive AfA; Gebäudeanteil in % (vorbelegt 75); Abschreibungsbasis (berechnet aus Kaufpreis **plus Nebenkosten** mal Gebäudeanteil); AfA-Satz in % (vorbelegt 2, von Hand änderbar) |
| Steuer | Privat oder VV-GmbH, Einkommensteuersatz, Kirchensteuer; aus den Einstellungen übernommen, je Objekt änderbar |

Darunter die Nettomietrendite, wieder mit Vergleich zu Zielwert und Plattform-Durchschnitt. Der AfA-Satz wird nicht aus einem Baujahr abgeleitet, anders als der Blog es darstellt.

**Cashflow-Auswertung** (die einzige freie Auswertung):

- Vier Kacheln: Nettomietrendite, Cashflow vor Steuern pro Monat, Steuern, Cashflow nach Steuern pro Monat.
- Drei Regler direkt in der Auswertung: Mietsteigerung pro Jahr, Kostensteigerung pro Jahr und das Vergleichsjahr (vorbelegt 3 %, 2 %, Jahr 10).
- Balken „Miete gegen Kosten“ für das 1. Jahr und das Vergleichsjahr, je einmal vor und nach Steuern.
- Steuertabelle für beide Jahre: Warmmiete, Hausgeld inkl. Grundsteuer, Zinsen, Abschreibung, zu versteuernder Betrag, Steuersatz, Steuerlast. Ein Verlust erscheint als negative Steuer, also als Erstattung.
- Säulendiagramm „Cashflow pro Jahr“ über 30 Jahre; nach Ende der Tilgung springt der Wert sichtbar nach oben.
- Negativer Cashflow wird rot mit Minuszeichen gezeigt, ohne Warntext.

Der Verlauf ist also jahresweise, nicht monatsgenau.

**Dashboard mit einer Kalkulation:** Karte „Letzte Berechnungen“ (Kaufpreis, Jahresmiete, Nettorendite, Cashflow, Status „Fertig“) und darunter eine Tabelle aller Berechnungen mit Suche, Sortierung je Spalte und Mehrfachauswahl. Je Zeile: Auswertung, Bearbeiten, Kopieren, Löschen. Summen-Kacheln über alle Objekte, wie die Website sie zeigt, waren im Free-Tarif nicht zu sehen.

**Besichtigungs-Checkliste:** wird je Kalkulation per Knopf angelegt. 23 Punkte zum Abhaken in fünf festen Gruppen (Gebäude und Außen 6, Innenräume 6, Technik 4, Umgebung 4, Dokumente 3), dazu eigene Punkte, ein Notizfeld und eine Fortschrittsanzeige. Keine Fotos, keine Bewertung je Punkt.

**Einstellungen (Smart Defaults):**

| Gruppe | Felder | Vorbelegung im Testkonto |
|---|---|---|
| Steuerliche Struktur | Auswahl Privat oder vermögensverwaltende GmbH (fester Satz 15,825 %); bei Privat ein Regler für den Einkommensteuersatz und ein Schalter für Kirchensteuer | Privat, 20 % |
| Renditeerwartungen | Mindestwerte für Brutto- und Nettomietrendite, an denen Objekte gemessen werden | 6,5 % und 4,5 % |
| Nebenkosten | Standard-Bundesland, Notar/Grundbuch in %, Maklerprovision in % | Baden-Württemberg |
| Finanzierung | Finanzierungsgrad, Zins, Tilgung | 90 %, 3,5 %, 2 % |
| Konto | Profil (bei Google-Anmeldung nicht änderbar), Konto dauerhaft löschen | |

**Feedback-Modul:** Formular mit Kategorie (Fehler oder Funktionswunsch), Bereich und Text bis 1.000 Zeichen; darunter eine öffentliche Liste mit Abstimmung. Dort stehen 9 Vorschläge von Nutzern. Sie zeigen, was dem Wettbewerber heute fehlt:

- degressive AfA und Sonder-AfA für Neubau (meiste Stimmen)
- mehrere Darlehen je Objekt, etwa KfW plus Bank (bei uns vorhanden)
- Mietbeginn abweichend vom Kaufdatum
- Steuer wird immer mit dem eingegebenen Satz gerechnet, was bei mehreren Objekten nicht stimmt
- Summen über alle Immobilien
- Grunderwerbsteuer auf 0 setzbar
- Auswertung teilen
- Inhalte des Bank-PDF selbst auswählen (zweimal gewünscht)

**Preisseite in der App:** gleiche Preise wie auf der Website; Zahlung laut App mit Kredit-/Debitkarte und PayPal über Stripe; nach einer Kündigung bleiben die Kalkulationen lesbar, neue lassen sich nicht anlegen.

### 1.0b Plus-Bereiche, abgelesen aus den Beschriftungen

Ohne Abo sind diese Seiten nicht bedienbar. Die App liefert ihre Seitenbeschriftungen aber öffentlich aus; daraus ergibt sich, was jede Seite zeigt. Es wurde nichts ausgeführt, kein Abo umgangen und kein Code übernommen. Wie genau gerechnet wird, ist damit nicht belegt.

| Plus-Seite | Regler / Eingaben | Was gezeigt wird |
|---|---|---|
| Verkaufsszenario | Wertsteigerung, Mietsteigerung, Kostensteigerung pro Jahr; Haltedauer in Jahren | Tabelle: Kaufpreis, Wertzuwachs, Restschuld, Eigenkapital, Bruttogewinn, Steuer (bei Privat nach 10 Jahren befreit; sonst Einkommensteuer und Kirchensteuer, bei GmbH Körperschaftsteuer plus Soli), Nettogewinn, Summe der Cashflows nach Steuer, Gesamtgewinn, Gesamtrendite auf Eigenkapital, effektive Eigenkapitalrendite pro Jahr. Diagramme: Objektwert gegen Restschuld, Cashflow und kumulierter Cashflow |
| Finanzierung | keine eigenen (Werte aus dem Wizard) | Kacheln: Finanzierungsgrad, Kredithöhe, Tilgung, Zins, Monatsrate, „schuldenfrei in“. Diagramme: Finanzierungsstruktur (Darlehen gegen Eigenkapital) mit Restschuldverlauf; Zinsen, Tilgung und kumulierte Zinsen im Verlauf. Hinweis, wenn ohne Kredit gekauft wird |
| Bankexport | keine Auswahl der Inhalte | Vorschau und Knopf „Export“. Eine Seite: Objektname, Eckdaten (Kaufpreis, Wohnfläche, Gesamtinvestition, Kaltmiete, Kredithöhe, Zins, Tilgung, Bruttorendite), Kennzahlen (Nettorendite, Cashflow vor und nach Steuer), Balken Miete gegen Kosten, Finanzierungsstruktur. Das PDF ist ein Bild der Bildschirmansicht, kein gesetztes Dokument |
| Szenario-Vergleich | je Spalte änderbar: Kaufpreis, Kaltmiete, Zinssatz, Tilgung, Finanzierungsgrad. Spalte kann auch eine andere gespeicherte Berechnung sein | Spalten Basis, A, B. Tabelle: Brutto- und Nettorendite, Cashflow vor und nach Steuern, Monatsrate, Eigenkapital, Kredithöhe; bester und schlechtester Wert je Zeile markiert |
| Sensitivität | keine | Je Größe eine Tabelle mit fünf Stufen: Kaufpreis und Kaltmiete ±5 % und ±10 %; Zinssatz und Tilgung ±0,5 und ±1 Prozentpunkt; Mietausfall ±1,5 und ±3 Punkte. Spalten: Cashflow vor und nach Steuern, Nettorendite, Monatsrate, jeweils mit Abweichung zur Basis |
| Kalkulationen (Portfolio) | keine | Kacheln: Anzahl Objekte, Kaufpreis gesamt, Cashflow pro Monat, Eigenkapital, Kreditvolumen, Durchschnittsrendite. Diagramme: Cashflow je Objekt, Verteilung nach Bundesland. Tabelle aller Objekte mit Standort und Nettorendite |

Auffällig: Anschlusszins und Wertsteigerung sind in der Sensitivität nicht enthalten, obwohl der Blog das so darstellt. Das Bank-PDF ist deutlich schlichter als unsere beiden Berichte.

### 1.1 Eingabe (Wizard)

Die Felder des Free-Tarifs stehen geprüft in 1.0. Die folgende Tabelle zeigt, was Website und Blog zusätzlich behaupten. Anschlusszins, Wertsteigerung und Haltedauer kommen im Wizard nicht vor; sie können nur in den Plus-Auswertungen liegen.

| Eingabe | Was öffentlich dazu steht | Quelle |
|---|---|---|
| Kaufpreis | Grundwert jeder Rechnung | S, B |
| Kaltmiete | pro Monat; in der Übersicht als Jahresnettokaltmiete | S |
| Kaufnebenkosten | Grunderwerbsteuer wird je Bundesland automatisch gesetzt; Notar und Makler als weitere Posten | B |
| Hausgeld / Nebenkosten | getrennt nach umlagefähig und nicht umlagefähig | B |
| Instandhaltung | eigener Wizard-Schritt | B |
| Finanzierungsgrad | Schieberegler von 0 bis 120 % (also auch Mitfinanzierung der Nebenkosten) | B |
| Zins und Tilgung | in Prozent; verschiedene Tilgungssätze durchspielbar | S, B |
| Anschlusszins | fließt in den 30-Jahres-Verlauf ein, stufenweise veränderbar | B |
| Mietsteigerung, Wertsteigerung | Annahmen für Verlauf und Verkauf | S, B |
| Gebäudeanteil und Baujahr | Grundlage der Abschreibung. In der App: Gebäudeanteil und AfA-Satz von Hand, kein Baujahr | B, App |
| Steuersatz | persönlicher Satz, im Beispiel 42 % | S |
| Steuerliche Struktur | privat oder vermögensverwaltende GmbH | S, B |
| Haltedauer | Verkauf nach 10, 15 oder 20 Jahren genannt | B |

Nicht erwähnt werden: Leerstand als eigenes Feld (nur als Kostenart in einem Rechenbeispiel), Sanierungskosten, mehrere Darlehen, tilgungsfreie Zeit, Sondertilgung, Zinsbindungsdauer, Verkaufskosten.

### 1.2 Kennzahlen und Auswertungen

| Kennzahl / Ansicht | Was sie zeigt | Quelle |
|---|---|---|
| Bruttomietrendite | Jahreskaltmiete durch Kaufpreis | B |
| Nettomietrendite | (Jahreskaltmiete minus Bewirtschaftung) durch (Kaufpreis plus Nebenkosten) | S, B |
| Monatliche Rate | Zins plus Tilgung | S |
| Cashflow vor Steuern | Miete minus Rate, Bewirtschaftung und Rücklagen | S, B |
| Steuern | Jahres-Steuerlast oder -erstattung, mit AfA-Aufschlüsselung und absetzbaren Zinsen | S, B |
| Cashflow nach Steuern | Cashflow vor Steuern minus/plus Steuer | S, B |
| Eigenkapitalrendite | (Überschuss plus Tilgung) durch Eigenkapital | B |
| Tilgungsplan und Restschuld | Verlauf der Restschuld | B |
| Cashflow-Analyse | Einnahmen gegen Kosten, monatlich und über 30 Jahre, als Diagramm | S, B |
| Verkaufsszenario | Wertzuwachs, Restschuld, eingesetztes Eigenkapital, Summe der Cashflows, Steuer beim Verkauf (10-Jahres-Frist); Ergebnis: Gesamtrendite auf Eigenkapital und Rendite pro Jahr | S, B |
| Sensitivitätsanalyse | Tabelle mit Stufen −1, −0,5, Basis, +0,5, +1 Prozentpunkt; je Zeile Cashflow und Rendite mit Abweichung zur Basis. Genannt für Zins, Anschlusszins, Miete, Kaufpreis, Wertsteigerung | S, B |
| Szenario-Vergleich | bis zu 3 Spalten nebeneinander (Basis, A, B) mit eigenen Werten für Kaufpreis, Miete, Zins; Vergleich von Nettorendite, Cashflow vor Steuern, Rate. Laut Blog auch für 3 verschiedene Objekte nutzbar | S, B |

Nicht erwähnt werden: Kaufpreisfaktor, DSCR, Beleihungsauslauf, interner Zinsfuß (IRR), Break-even-Miete, maximaler Kaufpreis.

### 1.3 Verwaltung, Export, Konto

| Funktion | Was sie tut | Frei / Abo | Wo in der App | Quelle |
|---|---|---|---|---|
| Dashboard | Karten je Kalkulation mit Kaufpreis, Jahresmiete, Nettorendite, Cashflow; Status Entwurf oder Fertig; vier Summen: Portfolio-Wert, Durchschnittsrendite, Cashflow gesamt pro Monat, Anzahl | frei | Startseite der App | S |
| Letzte Aktivitäten | Verlauf: berechnet, Finanzierung geändert, Export erstellt | frei | Dashboard | S |
| Entwurf fortsetzen | angefangene Kalkulation später weiterbearbeiten | frei | Dashboard-Karte | S |
| Portfolio-Vergleich | alle Objekte mit Cashflow, Rendite, Standort in einer Übersicht | unklar | Bereich „Kalkulationen“ | S, B |
| Bankexport | PDF mit Finanzierungsstruktur, Cashflow und Rendite fürs Bankgespräch | **Abo** | aus der Auswertung | S, P, B |
| Verkaufsszenario | siehe 1.2 | **Abo** | Auswertung | P |
| Besichtigungs-Checkliste | 23 Punkte in 6 Gruppen (sichtbar: Gebäude/Außen, Technik), Fortschritt je Objekt | unklar | je Objekt | S, B |
| Smart Defaults | eigene Standardwerte: Struktur, Steuersatz, Finanzierungsgrad, Zins, Tilgung | unklar | Einstellungen | S, B |
| Anmeldung | E-Mail/Passwort oder Google, Passwort-Reset | frei | Login | S |
| Abo, Rechnungen | Stripe; Kündigung im Konto zum Periodenende; Rechnungen zum Herunterladen | – | Bereich „Abonnement“ | F, A |
| Feedback-Modul | Rückmeldung aus der App heraus | frei | in der App | F |
| Mobil | keine eigene App, Web ist fürs Handy ausgelegt | frei | – | F |
| Ratgeber | 17 Artikel, fast jeder endet mit einem Verweis auf die passende App-Funktion | frei | Website | B |

Nicht vorhanden laut öffentlichen Seiten: Objekte mit anderen teilen, Exposé-Import, Rückwärtsrechnung, KI, Standort- oder Marktdaten, Fördermittel, Excel/CSV-Export, Team-Konten.

### 1.4 Abo-Stufen

| | Free | Monat 3,99 € | Jahr 29,99 € | Quelle |
|---|---|---|---|---|
| Berechnungen | 4 | unbegrenzt | unbegrenzt | P |
| Wizard, Dashboard | ja | ja | ja | App |
| Cashflow-Auswertung | ja | ja | ja | P, App |
| Besichtigungs-Checkliste | ja | ja | ja | App |
| Einstellungen / Standardwerte, Steuerstruktur | ja | ja | ja | App |
| Verkaufsszenario | nein | ja | ja | P, App |
| Bankexport (PDF) | nein | ja | ja | P, App |
| Finanzierungsanalyse | nein | ja | ja | App |
| Szenario-Vergleich | nein | ja | ja | App |
| Sensitivität | nein | ja | ja | App |
| Bereich „Kalkulationen“ (Portfolio) | nein | ja | ja | App |

- Monats- und Jahres-Abo haben denselben Umfang; der Unterschied ist nur der Preis. Das Jahr kostet umgerechnet 2,50 € im Monat.
- Die App sperrt mehr, als die Preistabelle sagt: Finanzierungsanalyse, Szenario-Vergleich, Sensitivität und Portfolio-Übersicht sind ebenfalls nur im Abo. Frei bleibt im Kern: 4 Objekte eingeben und den Cashflow sehen.
- Preise inkl. MwSt. Keine Pause-Funktion, kein Partnerprogramm (F).

### 1.5 Widersprüche und Randfälle beim Wettbewerber

- **Zahlungsarten:** FAQ nennt Kreditkarte, SOFORT und PayPal; die AGB nennen Kreditkarte und SEPA-Lastschrift; die App nennt Karte und PayPal.
- **AGB passen nicht zum Angebot:** Sie beschreiben die Nutzung als kostenpflichtig mit monatlichem Einzug, obwohl es einen Free-Tarif und ein Jahres-Abo gibt.
- **„4 Monate gratis“** beim Jahres-Abo: rechnerisch sind es etwa 4,5 Monate.
- **Szenario-Vergleich** wird mal als 3 Varianten eines Objekts, mal als 3 verschiedene Objekte beschrieben; zusätzlich ist von einer „Kalkulationsvergleichs-Funktion“ die Rede. Ob das eine oder zwei Funktionen sind, ist offen.
- **Geklärt im Testkonto:**
  - Nach einer Kündigung bleiben Kalkulationen lesbar, neue sind gesperrt.
  - Negativer Cashflow und Steuererstattung: siehe 1.0.
  - Die Abschreibung rechnet die Kaufnebenkosten in die Basis ein und zieht in der Steuertabelle keine Instandhaltung ab. Das ist eine Vereinfachung.
  - Der Vergleich mit dem „Durchschnitt der Plattform“ nutzt offenbar die Eingaben anderer Nutzer.
- **Offen:** Was bei der 5. Berechnung im Free-Tarif passiert (nicht ausprobiert, das würde drei weitere Test-Objekte brauchen).
- **Offen, nur mit Abo zu klären:** Verkaufsszenario unter 10 Jahren Haltedauer, Inhalt und Logo des Bank-PDF, Stufen der Sensitivität, Finanzierungsanalyse, Portfolio-Übersicht.

## 2. Abgleich mit unserem ImmoCalc

### 2.1 Was wir haben

| Bereich | Bei uns | Datei |
|---|---|---|
| Standard-Rechner | 25 Felder, u. a. Wohneinheiten, Baujahr, Eigenkapital, mehrere Mieten, Mietpotenziale (Leerstand, Stellplätze, Solar, Sonstiges), nicht umlagefähiges Hausgeld | `CalcState` in `src/app/page.tsx` |
| Kennzahlen Standard | Kaufnebenkosten je Bundesland, Brutto-/Nettorendite, Kaufpreisfaktor, NOI, Cashflow, Cash-on-Cash, Finanzierungsquote, €/m², Mietdeckung als Diagramm, Miet-Szenario | `calculateStandard` in `src/lib/calculations.ts` |
| Rückwärts-Rechner | maximaler Kaufpreis aus Zielmiete, nötige Miete beim Angebotspreis, Ziel-Cashflow und Ziel-Marge | `calculateReverse`, `calculateCashFlowTarget`, `calculateCashFlowMarginTarget` |
| Premium-Analyse | Leerstand, Mietausfall, Sanierung, Kostenpuffer, bis zu 10 Zusatzdarlehen, Zinsbindung, tilgungsfreie Jahre, Anschlusszins, Sondertilgung, Miet-/Kosten-/Wertwachstum, Verkaufskosten, Prognose 1 bis 50 Jahre | `src/domain/immocalc/premium.ts` |
| Kennzahlen Premium | DSCR, Beleihung, Break-even-Miete je m², maximal tragbarer Leerstand, Verkaufserlös netto, Gesamtgewinn, Eigenkapital-Vielfaches, IRR, vier feste Szenarien (konservativ, realistisch, optimistisch, Stress) | `calculatePremiumInvestment` |
| Exposé-Import | Link, PDF, Word, Foto mit Texterkennung, Ordner, Browser-Erweiterung, Prüfmaske | `src/lib/expose*.ts`, `browser-extension/` |
| Finanzierungsrecherche | Zins-Vergleichswert der Bundesbank, Förderprogramme, drei Bank-Anfragewege | `src/lib/financingResearch.ts`, `src/app/api/financing-research/route.ts` |
| KI | geführte Analyse in 6 Schritten und Berater-Chat | `src/lib/premiumAnalysis.ts`, `src/lib/premiumChat.ts`, `src/app/api/premium-chat/route.ts` |
| PDF | zweiseitiger Investitionsbericht für Bank und Makler; ausführlicher Bewertungsbericht | `src/lib/investmentReport.ts`, `src/lib/premiumAssessmentReport.ts` |
| Speichern | Objekte im Konto, je Person geschützt; alles in einem JSON-Feld `calc_data` | Tabelle `immocalc_saved_objects` |
| Tarif-Logik | free / investor (3 Projekte) / professional (unbegrenzt) | `premium.ts`, `PremiumAccessPanel.tsx` |

### 2.2 Was uns fehlt

| Funktion des Wettbewerbers | Stand bei uns |
|---|---|
| Steuern, AfA, Cashflow nach Steuern | fehlt ganz. Die Premium-Ansicht weist ausdrücklich „vor Steuern“ aus. Das Baujahr erfassen wir schon, den Gebäudeanteil nicht |
| Privat oder VV-GmbH | fehlt |
| Steuer beim Verkauf (10-Jahres-Frist) | fehlt; unser Verkaufsergebnis kennt nur Verkaufskosten |
| Dashboard mit Summen | fehlt. Gespeicherte Objekte stehen nur in einem Ausklappfeld der Hauptseite |
| Status Entwurf/Fertig, Aktivitätenliste | fehlt |
| Eigene Varianten nebeneinander | teilweise. Vier feste Szenarien ja, frei wählbare Varianten nein |
| Sensitivitätstabelle | fehlt als Ansicht. Die Rechenbasis ist da (`shiftPremiumLoanRates`) |
| Vergleich mehrerer Objekte | fehlt |
| Besichtigungs-Checkliste | fehlt. Wir haben nur eine Unterlagen-Liste vor dem Kauf |
| Persönliche Standardwerte | fehlt; Startwerte sind fest im Code (`initialCalcState`) |
| Abo-Bezahlung, Rechnungen, Kündigung | fehlt. Die Tarifwahl ist bisher nur Oberfläche ohne Zahlung; geplant in `docs/immocore-konzept.md` |
| Google-Anmeldung, Selbst-Registrierung | Anmeldung nur mit E-Mail/Passwort (`src/app/login/page.tsx`) |
| Geführter Wizard | teilweise. Drei Reiter und eine lange Seite, keine Schritt-Führung |
| Finanzierungsgrad als Regler | fehlt; wir fragen das Eigenkapital als Betrag ab |
| Monatsgenauer Verlauf | fehlt; unsere Prognose rechnet jahresweise |
| Ratgeber für Google | fehlt |

### 2.3 Was wir anders machen

- **Ausrichtung:** Der Wettbewerber beantwortet „Rechnet sich das?“. Wir zielen auf „Ist der Preis fair, und wie verhandle ich?“ mit Import, Recherche und KI.
- **Finanzierung:** Bei uns genauer (mehrere Darlehen, Anschlusszins, tilgungsfreie Zeit). Beim Wettbewerber einfacher, dafür mit Regler. Mehrere Darlehen wünschen sich seine Nutzer im Feedback-Modul ausdrücklich.
- **Miete:** Er rechnet mit einem Quadratmeterpreis für das ganze Objekt; wir erfassen mehrere Einzelmieten und Mietpotenziale.
- **Messlatte:** Er lässt Nutzer eigene Mindestrenditen hinterlegen und zeigt schon während der Eingabe, ob das Objekt darüber oder darunter liegt. Das haben wir nicht; es ließe sich mit den Standardwerten (Punkt 6) zusammen bauen.
- **Sofort-Rückmeldung:** Jeder Wizard-Schritt zeigt unten ein Zwischenergebnis (Rendite, Nebenkosten-Aufteilung, Rate). Bei uns steht das Ergebnis getrennt von der Eingabe.
- **Steuer:** Seine Steuerrechnung ist einfach gehalten (ein Satz, AfA von Hand). Wenn wir Punkt 1 sauber bauen (AfA-Satz aus Baujahr, Instandhaltung als Abzug, Nebenkosten korrekt aufgeteilt), sind wir an dieser Stelle genauer als er.
- **Prognose:** Wir bis 50 Jahre frei wählbar, er fest 30 Jahre. Er nach Steuern, wir vor Steuern. Für Kapitalanleger ist „nach Steuern“ die Zahl, die zählt.
- **Risiko:** Wir zeigen feste Stress-Szenarien mit DSCR und IRR; er zeigt eine einfache Stufentabelle. Seine Darstellung ist für Einsteiger leichter zu lesen.
- **Free-Grenze:** Unser Konzept sieht 1 Objekt vor, er erlaubt 4.
- **Code-Aufbau:** Unsere Hauptseite `src/app/page.tsx` hat 3.234 Zeilen. Dashboard, Wizard und Vergleich lassen sich erst sauber bauen, wenn sie in Komponenten und Routen zerlegt ist.

### 2.4 Zuordnung zu unseren 3 Detailgraden

Annahme: Grad 1 = Standard- und Rückwärts-Rechner (Einsteiger), Grad 2 = Premium „Investor“, Grad 3 = Premium „Professional“ mit KI und Berichten. Bitte korrigieren, falls anders gemeint.

| Fehlende Funktion | Grad 1 | Grad 2 | Grad 3 |
|---|---|---|---|
| Dashboard mit Summen | x | x | x |
| Zielrendite als Messlatte, Zwischenergebnis je Schritt | x | x | |
| Objekt kopieren, Suche und Sortierung in der Liste | x | x | x |
| Geführter Wizard | x | | |
| Persönliche Standardwerte | x | x | x |
| Finanzierungsgrad-Regler | x | x | |
| Besichtigungs-Checkliste | x | x | |
| Steuern/AfA, Cashflow nach Steuern | | x | x |
| Sensitivitätstabelle | | x | x |
| Eigene Varianten nebeneinander | | x | x |
| Objekt-Vergleich | | x | x |
| Privat oder VV-GmbH | | | x |
| Verkauf mit Steuer | | | x |

## 3. Empfehlung

Sortiert nach Nutzen für zahlende Kunden, bei gleichem Nutzen zuerst der kleinere Aufwand. S = bis 2 Tage, M = etwa 1 Woche, L = mehrere Wochen.

| # | Funktion | Nutzen | Aufwand |
|---|---|---|---|
| 1 | Steuern und AfA | sehr hoch | M |
| 2 | Abo-Bezahlung mit Stripe | sehr hoch | L |
| 3 | Dashboard als Startseite | hoch | M |
| 4 | Sensitivitätstabelle | hoch | S |
| 5 | Eigene Varianten nebeneinander | hoch | M |
| 6 | Persönliche Standardwerte | mittel | S |
| 7 | Objekt-Vergleich | mittel | S |
| 8 | VV-GmbH und Verkauf mit Steuer | mittel (Profi) | M |
| 9 | Geführter Einsteiger-Wizard | mittel | M |
| 10 | Besichtigungs-Checkliste | niedrig bis mittel | S |

### Umsetzung je Punkt

1. **Steuern und AfA.** Neues Modul `src/domain/immocalc/tax.ts` mit Tests daneben.
   - Neue Eingaben in `PremiumInvestmentInput`: Gebäudeanteil in Prozent, Baujahr (aus `CalcState.baujahr` übernehmen), persönlicher Steuersatz.
   - `PremiumProjectionYear` bekommt Abschreibung, zu versteuerndes Ergebnis, Steuer und Cashflow nach Steuern; die Schleife in `calculatePremiumModel` ruft das Steuermodul je Jahr auf.
   - Anzeige in `PremiumAnalysisPanel.tsx` (Abschnitt „Investition und Entwicklung“), Ausgabe in `premiumAssessmentReport.ts`.
   - `PREMIUM_CALCULATION_VERSION` erhöhen und `PREMIUM_NUMERIC_FIELDS` in `page.tsx` so erweitern, dass alte gespeicherte Objekte weiter laden.
   - Steuerregeln (AfA-Sätze nach Baujahr, Sonderabschreibungen) vor dem Bau gegen die aktuelle Rechtslage prüfen und den Hinweis „keine Steuerberatung“ zeigen.
2. **Abo-Bezahlung.** Nach `docs/immocore-konzept.md`, Phase 3.
   - Stripe Checkout und Kundenportal über neue Routen unter `src/app/api/billing/`.
   - Ein Webhook schreibt den Tarif in `core.app_entitlements`; die App fragt nur `core.current_plan('immocalc')` ab.
   - `PremiumAccessPanel.tsx` startet den Checkout statt der bisherigen reinen Auswahl; `getPremiumProjectLimit` in `premium.ts` liest die Grenze aus dem Tarif.
3. **Dashboard.** Neue Route `src/app/dashboard/page.tsx`.
   - Vorarbeit: Laden und Parsen der Objekte (`parseSavedObjectRow` und Umfeld) aus `page.tsx` in ein eigenes Modul `src/lib/savedObjects.ts` ziehen.
   - Summen je Objekt mit `calculateStandard` bilden; Status als neues Feld in `calc_data`.
4. **Sensitivitätstabelle.** Neue Funktion `calculatePremiumSensitivity` in `premium.ts`, die `calculatePremiumModel` mit verschobenem Zins (`shiftPremiumLoanRates`), verschobener Miete und verschobenem Kaufpreis aufruft. Tabelle neben dem „Szenariovergleich“ in `PremiumAnalysisPanel.tsx` und im Bewertungs-PDF.
5. **Eigene Varianten.** `SavedPremiumState` in `page.tsx` um bis zu zwei Varianten erweitern, die nur die abweichenden Felder speichern; `PREMIUM_ANALYSIS_SCHEMA_VERSION` erhöhen. Spaltenansicht als neue Komponente `src/components/immocalc/ScenarioCompare.tsx`.
6. **Standardwerte.** Neue Tabelle `immocalc_user_defaults` mit Schutz je Person (Migration nach dem Muster in `supabase/migrations/`). `initialCalcState` und der Premium-Startwert werden daraus gefüllt.
7. **Objekt-Vergleich.** Baut auf Nr. 3 auf: 2 bis 4 Objekte im Dashboard anwählen, Kennzahlen aus `calculateStandard` bzw. `calculatePremiumInvestment` in einer Tabelle.
8. **VV-GmbH und Verkauf mit Steuer.** Zweiter Modus in `tax.ts` und Steuer auf den Verkaufsgewinn bei `netSaleProceeds`. Vor Veröffentlichung von einem Steuerberater gegenlesen lassen.
9. **Wizard.** Die Standard-Eingaben aus `page.tsx` in 4 bis 5 Schritt-Komponenten teilen, mit Erklärung je Feld; gleiche Rechenlogik, keine zweite Formel.
10. **Checkliste.** Eigene Prüfpunkte als Daten-Datei `src/domain/immocalc/viewingChecklist.ts`, Haken je Objekt in `calc_data`, optional im Bericht. Inhalte selbst schreiben, nicht übernehmen.

Nicht empfohlen: den Preis des Wettbewerbers zu unterbieten. Unser Unterschied sind Import, Recherche und KI.

## 4. Offene Punkte für Sait

1. **Plus-Bereiche:** Der Free-Tarif ist geprüft. Verkaufsszenario, Finanzierungsanalyse, Bank-PDF, Szenario-Vergleich, Sensitivität und Portfolio sind nur mit Abo sichtbar (3,99 € für einen Monat, kündbar). Ob sich das lohnt, entscheidet und bezahlt Sait selbst. Im Testkonto liegt jetzt „Testobjekt Musterweg 1“ samt Checkliste; beides kann gelöscht werden.
2. **Free-Grenze:** 1 Objekt (Konzept) oder mehr, weil der Wettbewerber 4 erlaubt?
3. **Detailgrade:** Stimmt die Annahme aus 2.4?
4. **Preis:** Der Wettbewerber liegt bei 3,99 € im Monat. Unser Preis sollte sich über KI und Recherche begründen, nicht über den Rechner allein.

## Rechtlicher Hinweis

Übernommen werden nur Funktionsideen. Texte, Grafiken, Gestaltung und Code des Wettbewerbers wurden nicht kopiert; die Angaben oben sind kurze Stichworte aus öffentlich sichtbaren Seiten.
