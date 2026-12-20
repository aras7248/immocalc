/**
 * Vereinfachte Steuerrechnung für vermietete Wohnimmobilien.
 * Modellrechnung, keine Steuerberatung.
 *
 * Sätze geprüft am 20.12.2026 auf gesetze-im-internet.de:
 * - § 7 Abs. 4 Satz 1 Nr. 2 EStG: lineare AfA 3 % (fertiggestellt ab 2023),
 *   2 % (1925 bis 2022), 2,5 % (vor 1925)
 * - § 7 Abs. 5a EStG: degressive AfA 5 % vom Restwert für neue Wohngebäude
 *   (Baubeginn oder Kaufvertrag 1.10.2023 bis 30.9.2029)
 * - § 23 Abs. 1 KStG: 15 % bis 2027, danach jährlich ein Punkt weniger bis 10 % ab 2032
 * - § 4 SolZG: 5,5 % auf die Steuer
 * - § 23 Abs. 1 Satz 1 Nr. 1 EStG: privater Verkauf eines Grundstücks ist steuerpflichtig,
 *   wenn zwischen Anschaffung und Veräußerung "nicht mehr als zehn Jahre" liegen
 * - § 23 Abs. 3 Satz 1 und 4 EStG: Gewinn = Veräußerungspreis − Anschaffungs-/Herstellungskosten
 *   − Werbungskosten; die Anschaffungskosten mindern sich um die abgezogene AfA
 * - § 23 Abs. 3 Satz 5 EStG: Freigrenze, Gewinne unter 1.000 € im Kalenderjahr bleiben steuerfrei
 *   (alle drei am 20.12.2026 abgerufen: gesetze-im-internet.de/estg/__23.html und __7.html)
 *
 * Bewusste Vereinfachungen:
 * - Privat: Verluste mindern sofort die Steuer auf andere Einkünfte (negative Steuer).
 * - GmbH: Verluste werden vorgetragen und mit späteren Gewinnen verrechnet;
 *   keine Gewerbesteuer (erweiterte Kürzung unterstellt), keine Ausschüttung.
 * - Die kalkulatorische Instandhaltung gilt als tatsächlich ausgegeben.
 * - Zuführungen zur Rücklage sind nicht abziehbar.
 * - Verkauf privat: Das Modell verkauft nach Ablauf voller Haltejahre. Nach 10 vollen Jahren
 *   gilt die Frist als abgelaufen (Verkauf am Tag danach); maßgeblich sind in der Praxis die
 *   Daten der beiden notariellen Kaufverträge. Der Gewinn wird mit dem Grenzsteuersatz
 *   besteuert (keine Progressionswirkung), Eigennutzung wird nicht betrachtet.
 * - Verkauf GmbH: immer steuerpflichtig mit Körperschaftsteuer + Soli des Verkaufsjahres,
 *   ein noch offener Verlustvortrag wird vorher abgezogen; keine Gewerbesteuer, keine § 6b-Rücklage.
 */

export type TaxStructure = "private" | "company";
export type DepreciationMethod = "linear" | "degressive";

export interface PremiumTaxInput {
  structure: TaxStructure;
  /** Persönlicher Grenzsteuersatz in Prozent, nur bei "private". */
  incomeTaxPercent: number;
  /** Kirchensteuer in Prozent der Einkommensteuer (0, 8 oder 9), nur bei "private". */
  churchTaxPercent: number;
  /** Solidaritätszuschlag bei "private" mitrechnen; bei "company" immer enthalten. */
  includeSolidarity?: boolean;
  /** Anteil des Gebäudes am Kaufpreis in Prozent (Rest ist Grund und Boden). */
  buildingSharePercent: number;
  /** Baujahr, bestimmt den linearen AfA-Satz; 0 = unbekannt. */
  yearBuilt: number;
  /** Überschreibt den linearen Satz, z. B. bei kürzerer Restnutzungsdauer. */
  depreciationPercent?: number;
  depreciationMethod?: DepreciationMethod;
  /** Kalenderjahr des ersten Prognosejahres; nötig für den sinkenden GmbH-Satz. */
  firstTaxYear?: number;
}

export const SOLIDARITY_SURCHARGE_PERCENT = 5.5;
export const DEGRESSIVE_DEPRECIATION_PERCENT = 5;
export const DEFAULT_BUILDING_SHARE_PERCENT = 80;

function clamp(value: unknown, minimum: number, maximum: number, fallback = minimum): number {
  const number = typeof value === "number" ? value : Number.NaN;
  if (!Number.isFinite(number)) return fallback;
  return Math.min(Math.max(number, minimum), maximum);
}

export function linearDepreciationPercent(yearBuilt: number): number {
  if (!Number.isFinite(yearBuilt) || yearBuilt <= 0) return 2;
  if (yearBuilt < 1925) return 2.5;
  return yearBuilt >= 2023 ? 3 : 2;
}

export function corporateTaxPercent(calendarYear?: number): number {
  if (calendarYear === undefined || !Number.isFinite(calendarYear) || calendarYear <= 2027) return 15;
  return Math.max(10, 15 - (Math.floor(calendarYear) - 2027));
}

/** Liest gespeicherte Steuerangaben; alles Unbrauchbare ergibt "keine Steuerrechnung". */
export function normalizePremiumTax(value: unknown): PremiumTaxInput | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Partial<PremiumTaxInput>;
  if (raw.structure !== "private" && raw.structure !== "company") return undefined;
  const override = clamp(raw.depreciationPercent, 0, 20, 0);
  const firstTaxYear = clamp(raw.firstTaxYear, 2000, 2200, 0);
  return {
    structure: raw.structure,
    incomeTaxPercent: clamp(raw.incomeTaxPercent, 0, 45),
    churchTaxPercent: clamp(raw.churchTaxPercent, 0, 9),
    includeSolidarity: raw.includeSolidarity === true,
    buildingSharePercent: clamp(raw.buildingSharePercent, 0, 100, DEFAULT_BUILDING_SHARE_PERCENT),
    yearBuilt: Math.round(clamp(raw.yearBuilt, 0, 2200)),
    depreciationPercent: override > 0 ? override : undefined,
    depreciationMethod: raw.depreciationMethod === "degressive" ? "degressive" : "linear",
    firstTaxYear: firstTaxYear > 0 ? Math.round(firstTaxYear) : undefined,
  };
}

/** Gesamtbelastung auf einen zusätzlichen Euro Gewinn, in Prozent. */
export function effectiveTaxRatePercent(tax: PremiumTaxInput, calendarYear?: number): number {
  if (tax.structure === "company") {
    return corporateTaxPercent(calendarYear) * (1 + SOLIDARITY_SURCHARGE_PERCENT / 100);
  }
  const surcharge = (tax.includeSolidarity ? SOLIDARITY_SURCHARGE_PERCENT : 0) + tax.churchTaxPercent;
  return tax.incomeTaxPercent * (1 + surcharge / 100);
}

export function depreciationRatePercent(tax: PremiumTaxInput): number {
  if (tax.depreciationMethod === "degressive") return DEGRESSIVE_DEPRECIATION_PERCENT;
  return tax.depreciationPercent ?? linearDepreciationPercent(tax.yearBuilt);
}

/** Abschreibung eines Jahres; nie mehr als der noch nicht abgeschriebene Restwert. */
export function depreciationForYear(
  tax: PremiumTaxInput,
  depreciationBase: number,
  bookValue: number,
): number {
  if (!(bookValue > 0) || !(depreciationBase > 0)) return 0;
  const rate = depreciationRatePercent(tax) / 100;
  const amount = tax.depreciationMethod === "degressive" ? bookValue * rate : depreciationBase * rate;
  return Math.min(amount, bookValue);
}

/** Haltedauer in vollen Jahren, ab der ein privater Verkauf im Modell steuerfrei ist. */
export const PRIVATE_SALE_TAX_FREE_AFTER_YEARS = 10;
/** Freigrenze nach § 23 Abs. 3 Satz 5 EStG: Gewinne darunter bleiben steuerfrei. */
export const PRIVATE_SALE_EXEMPTION_LIMIT = 1_000;

export interface SaleTaxArgs {
  /** Ohne Steuerangaben fällt keine Steuer an (Rechnung vor Steuern). */
  tax?: PremiumTaxInput;
  /** Haltedauer in vollen Jahren. */
  holdYears: number;
  salePrice: number;
  saleCosts: number;
  /** Kaufpreis + Erwerbsnebenkosten + aktivierte Sanierung, einschließlich Grund und Boden. */
  acquisitionCost: number;
  /** Bis zum Verkauf tatsächlich abgezogene AfA. */
  accumulatedDepreciation: number;
  /** Nur GmbH: noch nicht verrechnete Verluste aus der Vermietung. */
  lossCarryForward?: number;
}

/** Steuerpflichtiger Veräußerungsgewinn; negativ bedeutet Verlust. */
export function taxableSaleGain(args: Pick<
  SaleTaxArgs,
  "salePrice" | "saleCosts" | "acquisitionCost" | "accumulatedDepreciation"
>): number {
  const finite = (value: number) => (Number.isFinite(value) ? value : 0);
  const acquisitionCost = Math.max(finite(args.acquisitionCost), 0);
  // Mehr als die Anschaffungskosten kann nie abgeschrieben worden sein.
  const depreciation = Math.min(Math.max(finite(args.accumulatedDepreciation), 0), acquisitionCost);
  return finite(args.salePrice) - Math.max(finite(args.saleCosts), 0) - (acquisitionCost - depreciation);
}

/**
 * Steuer auf den Verkauf, nie negativ: Ein Verlust aus dem Verkauf wird nicht erstattet
 * (privat nur mit anderen Veräußerungsgewinnen verrechenbar, § 23 Abs. 3 Satz 7 EStG).
 */
export function calculateSaleTax(args: SaleTaxArgs): number {
  const tax = args.tax;
  if (!tax) return 0;
  const gain = taxableSaleGain(args);
  if (!(gain > 0)) return 0;
  const holdYears = Number.isFinite(args.holdYears) ? Math.max(args.holdYears, 0) : 0;

  if (tax.structure === "company") {
    const losses = Number.isFinite(args.lossCarryForward) ? Math.max(args.lossCarryForward ?? 0, 0) : 0;
    const saleYear = tax.firstTaxYear === undefined
      ? undefined
      : tax.firstTaxYear + Math.max(Math.ceil(holdYears), 1) - 1;
    return Math.max(gain - losses, 0) * effectiveTaxRatePercent(tax, saleYear) / 100;
  }

  if (holdYears >= PRIVATE_SALE_TAX_FREE_AFTER_YEARS) return 0;
  if (gain < PRIVATE_SALE_EXEMPTION_LIMIT) return 0;
  return gain * effectiveTaxRatePercent(tax) / 100;
}

/**
 * Verbindlicher Hinweis zur Zehnjahresfrist (Entscheidung Sait, 20.12.2026):
 * Der Rechner wertet einen Verkauf nach zehn vollen Jahren als steuerfrei.
 * Derselbe Wortlaut steht im Verkaufsszenario und im Bank-PDF.
 */
export const PRIVATE_SALE_DEADLINE_NOTE =
  "Zehnjahresfrist: Maßgeblich sind die Daten der beiden notariellen Kaufverträge. Der Verkauf ist nur steuerfrei, wenn er nach Ablauf der zehn Jahre beurkundet wird (§ 23 Abs. 1 Nr. 1 EStG). Die Zeile „10 Jahre“ setzt das voraus.";
