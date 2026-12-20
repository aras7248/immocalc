# Plus-Funktionen (Sensitivität, Steuern, Verkauf, Finanzierung, Vergleich, Portfolio) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ImmoCalc bekommt die Auswertungen, die der Wettbewerber nur im Abo zeigt, auf Basis unserer genaueren Premium-Rechnung.

**Architecture:** Jede Auswertung ist eine reine Funktion in `src/domain/immocalc/`, die `PremiumInvestmentInput` nimmt und `calculatePremiumInvestment` wiederverwendet; keine zweite Formel. Die Oberfläche hängt sich als eigene, kleine Komponente in `PremiumAnalysisPanel.tsx` ein. Gespeicherte Objekte bleiben lesbar, neue Felder sind optional mit Standardwert.

**Tech Stack:** Next.js 16, React 19, TypeScript, `node --test` mit `--experimental-strip-types`, jsPDF, Supabase.

**Spec:** `docs/konkurrenz-immocalc-app-2026-12.md`, Abschnitte 1.0, 1.0b und 3.

## Global Constraints

- Nur Ideen übernehmen: keine Texte, Grafiken, Gestaltung oder Code des Wettbewerbers.
- Tests: `npm test`; Typen: `npm run typecheck`; Lint: `npm run lint`. Importe in Tests mit `.ts`-Endung.
- UI-Arbeit: vorher Skills `ui-ux-pro-max` und `emil-design-eng` laden; `~/ClaudeCode/design-leitfaden.md` Bereich B; vor „fertig“ Checkliste 8.3.
- Vorhandene CSS-Klassen nutzen (`premium-module-card`, `premium-table-wrap`, `premium-table`), Farben nur über vorhandene Tokens.
- Zahlen im UI deutsch formatiert; negative Werte mit Klasse `negative`, positive mit `positive`.
- Steuer-Ansichten tragen den Hinweis „Modellrechnung, keine Steuerberatung“.
- Nicht committen oder pushen, bis Sait es sagt.
- Nur ImmoCalc-Tabellen anfassen; nichts an ImmoCow.

## Review Focus

- Kaufpreis 0 oder Miete 0: alle Tabellen bleiben endlich, keine `NaN`/`Infinity`.
- Leerstand nahe 0 oder 100: Variationen werden auf 0 bis 100 begrenzt, keine doppelten Zeilen mit falscher Abweichung.
- Zins 0 und Tilgung 0: Variation nach unten wird auf 0 begrenzt.
- Prognose kürzer als Zinsbindung: Anschlusszins-Tabelle entfällt statt Nullzeilen zu zeigen.
- Alte gespeicherte Objekte ohne Steuerfelder laden weiter und rechnen mit Standardwerten.

---

### Task 1: Sensitivitätsanalyse (erledigt 20.12.2026, uncommittet)

**Files:**
- Create: `src/domain/immocalc/sensitivity.ts`
- Test: `src/domain/immocalc/sensitivity.test.ts`
- Create: `src/components/immocalc/PremiumSensitivity.tsx`
- Modify: `src/components/immocalc/PremiumAnalysisPanel.tsx` (Modul „scenarios“)
- Modify: `src/app/globals.css` (nur Abweichungs-Zeile in Tabellenzellen)

**Interfaces:**
- Consumes: `calculatePremiumInvestment`, `shiftPremiumLoanRates`, `PremiumInvestmentInput` aus `premium.ts`.
- Produces:

```ts
export type PremiumSensitivityParameter =
  | "purchasePrice" | "monthlyRent" | "interest" | "followUpInterest" | "repayment" | "vacancy";
export interface PremiumSensitivityRow {
  delta: number;            // -10, -5, 0, 5, 10 (Prozent) bzw. Prozentpunkte
  value: number;            // tatsächlicher Wert des Parameters in dieser Zeile
  isBase: boolean;
  monthlyCashFlow: number;  monthlyCashFlowDelta: number;
  monthlyRate: number;      monthlyRateDelta: number;
  netRentalYieldPercent: number; netRentalYieldDelta: number;
  irrPercent: number;       irrDelta: number;
}
export interface PremiumSensitivityTable {
  parameter: PremiumSensitivityParameter;
  label: string;
  deltaUnit: "percent" | "points";
  valueUnit: "currency" | "percent";
  rows: PremiumSensitivityRow[];
}
export function calculatePremiumSensitivity(input: PremiumInvestmentInput): PremiumSensitivityTable[];
```

Stufen: Kaufpreis und Miete −10, −5, 0, +5, +10 %; Zins, Anschlusszins, Tilgung −1, −0,5, 0, +0,5, +1 Punkt; Leerstand −3, −1,5, 0, +1,5, +3 Punkte. Zins-Variationen gelten für alle Darlehen. Werte unter 0 (Leerstand über 100) werden begrenzt; Zeilen, die dadurch denselben Wert wie eine andere ergeben, entfallen. `followUpInterest` nur, wenn `forecastYears > fixedInterestYears`. `monthlyRate` = Schuldendienst im ersten Jahr / 12.

- [ ] Step 1: Tests schreiben: sechs Tabellen beim Paderborn-Beispiel (Prognose 12 Jahre), Basiszeile hat alle Abweichungen 0, Miete +10 % erhöht Cashflow um genau 10 % der effektiven Monatsmiete, Zins +1 erhöht die Rate, Leerstand 1 % ergibt keine negativen Werte und keine doppelten Zeilen, Prognose ≤ Zinsbindung liefert keine Anschlusszins-Tabelle, Kaufpreis 0 bleibt endlich.
- [ ] Step 2: `npm test` → neue Tests schlagen fehl.
- [ ] Step 3: `calculatePremiumSensitivity` umsetzen.
- [ ] Step 4: `npm test` → alles grün.
- [ ] Step 5: `PremiumSensitivity` (Props: `tables: PremiumSensitivityTable[]`) bauen: je Parameter eine Tabelle mit `<caption>`, Basiszeile hervorgehoben, Abweichung klein unter dem Wert; im Modul „scenarios“ unter dem Szenariovergleich einhängen.
- [ ] Step 6: `npm run typecheck && npm run lint`, Ansicht im Browser hell/dunkel/mobil prüfen.

### Task 2: Steuern und AfA (erledigt 20.12.2026, uncommittet)

Umgesetzt abweichend vom Entwurf unten: statt `calculateAnnualTax` gibt es `depreciationForYear`, `effectiveTaxRatePercent`, `corporateTaxPercent` und `normalizePremiumTax` in `tax.ts`; die Jahresrechnung samt Verlustvortrag der GmbH sitzt in `calculatePremiumModel`. Zusätzlich: degressive AfA, Solidaritätszuschlag wählbar, sinkender GmbH-Satz ab 2028. Oberfläche: `PremiumTaxSection.tsx`, Felder ausgelagert nach `PremiumFields.tsx`. Noch offen aus diesem Task: Steuer im PDF (`premiumAssessmentReport.ts`).

**Files:**
- Create: `src/domain/immocalc/tax.ts`, `src/domain/immocalc/tax.test.ts`
- Modify: `src/domain/immocalc/premium.ts`, `src/app/page.tsx` (Laden alter Objekte), `PremiumAnalysisPanel.tsx`, `src/lib/premiumAssessmentReport.ts`

**Interfaces:**
- Produces:

```ts
export type TaxStructure = "private" | "company";
export interface PremiumTaxInput {
  structure: TaxStructure;
  incomeTaxPercent: number;      // persönlicher Grenzsteuersatz, nur "private"
  churchTaxPercent: number;      // 0, 8 oder 9
  buildingSharePercent: number;  // Gebäudeanteil am Kaufpreis
  yearBuilt: number;             // bestimmt den linearen AfA-Satz
  depreciationPercent?: number;  // überschreibt den Satz aus dem Baujahr
}
export function linearDepreciationPercent(yearBuilt: number): number;
export function calculateAnnualTax(args: {
  tax: PremiumTaxInput; rent: number; deductibleCosts: number; interest: number; depreciationBase: number;
}): { depreciation: number; taxableResult: number; tax: number };
```

- `PremiumInvestmentInput` erhält optional `tax?: PremiumTaxInput`; `PremiumProjectionYear` erhält `depreciation`, `taxableResult`, `tax`, `cashFlowAfterTax`; Ergebnis erhält `monthlyCashFlowAfterTax`.
- Vor dem Bau die Sätze (§ 7 Abs. 4 EStG, Solidaritätszuschlag, Körperschaftsteuer) an der amtlichen Quelle prüfen und die Quelle im Modul nennen.
- Abschreibungsbasis: Gebäudeanteil × (Kaufpreis + anteilige Erwerbsnebenkosten); Instandhaltung, Verwaltung und nicht umlagefähiges Hausgeld sind abziehbar, Rücklagen-Zuführung nicht.
- Tests: Satz je Baujahr-Grenze, Verlust ergibt negative Steuer, `tax` fehlt → Ergebnis wie bisher (alle bestehenden Tests bleiben grün).

### Task 3: Verkaufsszenario mit Steuer

- Modify: `tax.ts`, `premium.ts`, `PremiumAnalysisPanel.tsx` (Modul „forecast“).
- Produces: `calculateSaleTax(args: { tax; holdYears; salePrice; saleCosts; acquisitionCost; accumulatedDepreciation }): number` (privat ab 10 Jahren 0) und im Ergebnis `saleTax`, `netSaleProceedsAfterTax`, `totalProfitAfterTax`, `equityReturnPerYearPercent`.
- Tests: 9 gegen 10 Jahre Haltedauer, Verkauf mit Verlust ergibt keine Steuer.

### Task 4: Finanzierungsanalyse

- Create: `src/domain/immocalc/financingSummary.ts` (+ Test), `src/components/immocalc/PremiumFinancingChart.tsx`.
- Produces: `summarizeFinancing(result: PremiumInvestmentResult): { debtFreeYear: number | null; cumulativeInterest: number[]; equitySharePercent: number; loanSharePercent: number }`.
- Anzeige im Modul „financing“: Struktur Darlehen/Eigenkapital, Restschuldverlauf, Zins/Tilgung/kumulierte Zinsen je Jahr (SVG ohne neue Bibliothek).

### Task 5: Eigene Szenarien nebeneinander

- Create: `src/domain/immocalc/customScenarios.ts` (+ Test), `src/components/immocalc/PremiumScenarioCompare.tsx`; Modify `page.tsx` (`SavedPremiumState.variants`).
- Produces: `type PremiumVariant = Partial<Pick<PremiumInvestmentInput, "purchasePrice" | "monthlyRent" | "interestPercent" | "repaymentPercent" | "equityAmount">>` und `compareVariants(base, variants: PremiumVariant[]): PremiumVariantResult[]` (höchstens 2 Varianten, bester/schlechtester Wert je Kennzahl markiert).

### Task 6: Portfolio-Übersicht

- Create: `src/lib/savedObjects.ts` (Parsen aus `page.tsx` herausziehen), `src/domain/immocalc/portfolio.ts` (+ Test), `src/app/dashboard/page.tsx`.
- Produces: `summarizePortfolio(objects): { count; purchasePriceTotal; monthlyCashFlowTotal; equityTotal; loanTotal; averageNetYieldPercent; byFederalState: Record<string, number> }`.

### Task 7: Bank-PDF ergänzen

- Modify: `src/lib/premiumAssessmentReport.ts`: Sensitivitätstabellen, Cashflow nach Steuern und Finanzierungsverlauf aufnehmen; Auswahl der Abschnitte per Häkchen in `PremiumAssessmentReportButton.tsx`.
