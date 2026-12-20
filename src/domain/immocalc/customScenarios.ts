import {
  calculatePremiumInvestment,
  type PremiumInvestmentInput,
  type PremiumInvestmentResult,
} from "./premium.ts";

/**
 * Eigene Szenarien nebeneinander: Basis plus höchstens zwei Varianten, in denen einzelne
 * Eingaben überschrieben werden. Jede Spalte ist die normale Premium-Rechnung.
 */

export type PremiumVariantField =
  | "purchasePrice"
  | "monthlyRent"
  | "interestPercent"
  | "repaymentPercent"
  | "equityAmount";

export type PremiumVariant = Partial<Pick<PremiumInvestmentInput, PremiumVariantField>> & {
  /** Frei wählbarer Name der Spalte; fehlt er, heißt sie "Variante 1" bzw. "Variante 2". */
  label?: string;
};

export type PremiumVariantMetric =
  | "monthlyCashFlow"
  | "monthlyCashFlowAfterTax"
  | "monthlyRate"
  | "grossRentalYieldPercent"
  | "netRentalYieldPercent"
  | "cashOnCashReturnPercent"
  | "dscr"
  | "irrPercent"
  | "totalProfitAfterTax";

export interface PremiumVariantMetricValue {
  value: number;
  /** Abweichung zur Basis; in der Basisspalte 0. */
  deltaToBase: number;
  /** Bester bzw. schlechtester Wert der Zeile; null, wenn alle Spalten gleich sind oder der Wert dazwischen liegt. */
  mark: "best" | "worst" | null;
}

export interface PremiumVariantResult {
  id: "base" | "variant1" | "variant2";
  label: string;
  isBase: boolean;
  /** Die tatsächlich überschriebenen Felder (leer bei der Basis). */
  overrides: Partial<Pick<PremiumInvestmentInput, PremiumVariantField>>;
  result: PremiumInvestmentResult;
  metrics: Record<PremiumVariantMetric, PremiumVariantMetricValue>;
}

export const MAX_PREMIUM_VARIANTS = 2;

const VARIANT_FIELDS: PremiumVariantField[] = [
  "purchasePrice",
  "monthlyRent",
  "interestPercent",
  "repaymentPercent",
  "equityAmount",
];

/** Reihenfolge der Zeilen; "lower" heißt: der kleinere Wert ist der bessere. */
export const PREMIUM_VARIANT_METRICS: Array<{
  metric: PremiumVariantMetric;
  label: string;
  unit: "currency" | "percent" | "factor";
  better: "higher" | "lower";
}> = [
  { metric: "monthlyCashFlow", label: "Cashflow pro Monat", unit: "currency", better: "higher" },
  { metric: "monthlyCashFlowAfterTax", label: "Cashflow pro Monat nach Steuern", unit: "currency", better: "higher" },
  { metric: "monthlyRate", label: "Rate pro Monat", unit: "currency", better: "lower" },
  { metric: "grossRentalYieldPercent", label: "Bruttomietrendite", unit: "percent", better: "higher" },
  { metric: "netRentalYieldPercent", label: "Nettomietrendite", unit: "percent", better: "higher" },
  { metric: "cashOnCashReturnPercent", label: "Eigenkapitalrendite im ersten Jahr", unit: "percent", better: "higher" },
  { metric: "dscr", label: "Schuldendienstdeckung (DSCR)", unit: "factor", better: "higher" },
  { metric: "irrPercent", label: "Interner Zinsfuß (IRR)", unit: "percent", better: "higher" },
  { metric: "totalProfitAfterTax", label: "Gesamtgewinn nach Steuern", unit: "currency", better: "higher" },
];

function metricValue(result: PremiumInvestmentResult, metric: PremiumVariantMetric): number {
  const value = metric === "monthlyRate" ? result.annualDebtService / 12 : result[metric];
  return Number.isFinite(value) ? value : 0;
}

function cleanOverrides(variant: PremiumVariant): PremiumVariantResult["overrides"] {
  const overrides: PremiumVariantResult["overrides"] = {};
  if (!variant || typeof variant !== "object") return overrides;
  for (const field of VARIANT_FIELDS) {
    const value = variant[field];
    // Leere oder unbrauchbare Angaben fallen auf den Basiswert zurück.
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) overrides[field] = value;
  }
  return overrides;
}

// Gleichstand bis auf Rechenungenauigkeit zählt als gleich.
const EPSILON = 1e-9;

export function compareVariants(
  base: PremiumInvestmentInput,
  variants: PremiumVariant[] = [],
): PremiumVariantResult[] {
  const usable = (Array.isArray(variants) ? variants : []).slice(0, MAX_PREMIUM_VARIANTS);
  const columns = [
    { id: "base" as const, label: "Basis", overrides: {} as PremiumVariantResult["overrides"] },
    ...usable.map((variant, index) => ({
      id: (index === 0 ? "variant1" : "variant2") as PremiumVariantResult["id"],
      label: typeof variant?.label === "string" && variant.label.trim()
        ? variant.label.trim().slice(0, 60)
        : `Variante ${index + 1}`,
      overrides: cleanOverrides(variant),
    })),
  ].map((column) => ({
    ...column,
    result: calculatePremiumInvestment({ ...base, ...column.overrides }),
  }));

  const baseResult = columns[0].result;
  const rows = columns.map((column) => ({
    id: column.id,
    label: column.label,
    isBase: column.id === "base",
    overrides: column.overrides,
    result: column.result,
    metrics: {} as Record<PremiumVariantMetric, PremiumVariantMetricValue>,
  }));

  for (const { metric, better } of PREMIUM_VARIANT_METRICS) {
    const values = columns.map((column) => metricValue(column.result, metric));
    const highest = Math.max(...values);
    const lowest = Math.min(...values);
    const allEqual = highest - lowest <= EPSILON;
    const best = better === "higher" ? highest : lowest;
    const worst = better === "higher" ? lowest : highest;
    const baseValue = metricValue(baseResult, metric);

    rows.forEach((row, index) => {
      const value = values[index];
      let mark: PremiumVariantMetricValue["mark"] = null;
      if (!allEqual && Math.abs(value - best) <= EPSILON) mark = "best";
      else if (!allEqual && Math.abs(value - worst) <= EPSILON) mark = "worst";
      row.metrics[metric] = { value, deltaToBase: value - baseValue, mark };
    });
  }

  return rows;
}
