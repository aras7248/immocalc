import {
  calculatePremiumInvestment,
  shiftPremiumLoanRates,
  type PremiumInvestmentInput,
} from "./premium.ts";

export type PremiumSensitivityParameter =
  | "purchasePrice"
  | "monthlyRent"
  | "interest"
  | "followUpInterest"
  | "repayment"
  | "vacancy";

export interface PremiumSensitivityRow {
  /** Abweichung zur Basis: Prozent bei Kaufpreis und Miete, sonst Prozentpunkte. */
  delta: number;
  /** Tatsächlicher Wert der Stellgröße in dieser Zeile. */
  value: number;
  isBase: boolean;
  monthlyCashFlow: number;
  monthlyCashFlowDelta: number;
  monthlyRate: number;
  monthlyRateDelta: number;
  netRentalYieldPercent: number;
  netRentalYieldDelta: number;
  irrPercent: number;
  irrDelta: number;
}

export interface PremiumSensitivityTable {
  parameter: PremiumSensitivityParameter;
  label: string;
  deltaUnit: "percent" | "points";
  valueUnit: "currency" | "percent";
  rows: PremiumSensitivityRow[];
}

interface ParameterDefinition {
  parameter: PremiumSensitivityParameter;
  label: string;
  deltaUnit: "percent" | "points";
  valueUnit: "currency" | "percent";
  steps: number[];
  max: number;
  base: (input: PremiumInvestmentInput) => number;
  apply: (input: PremiumInvestmentInput, value: number) => PremiumInvestmentInput;
}

const PERCENT_STEPS = [-10, -5, 0, 5, 10];
const RATE_STEPS = [-1, -0.5, 0, 0.5, 1];
const VACANCY_STEPS = [-3, -1.5, 0, 1.5, 3];

const PARAMETERS: ParameterDefinition[] = [
  {
    parameter: "purchasePrice",
    label: "Kaufpreis",
    deltaUnit: "percent",
    valueUnit: "currency",
    steps: PERCENT_STEPS,
    max: Number.MAX_SAFE_INTEGER,
    base: (input) => input.purchasePrice,
    apply: (input, value) => ({ ...input, purchasePrice: value }),
  },
  {
    parameter: "monthlyRent",
    label: "Kaltmiete",
    deltaUnit: "percent",
    valueUnit: "currency",
    steps: PERCENT_STEPS,
    max: Number.MAX_SAFE_INTEGER,
    base: (input) => input.monthlyRent,
    apply: (input, value) => ({ ...input, monthlyRent: value }),
  },
  {
    parameter: "interest",
    label: "Sollzins",
    deltaUnit: "points",
    valueUnit: "percent",
    steps: RATE_STEPS,
    max: 30,
    base: (input) => input.interestPercent,
    apply: (input, value) => ({
      ...input,
      ...shiftPremiumLoanRates(input, value - input.interestPercent),
    }),
  },
  {
    parameter: "followUpInterest",
    label: "Anschlusszins",
    deltaUnit: "points",
    valueUnit: "percent",
    steps: RATE_STEPS,
    max: 30,
    base: (input) => input.followUpInterestPercent,
    apply: (input, value) => ({
      ...input,
      ...shiftPremiumLoanRates(input, 0, value - input.followUpInterestPercent),
    }),
  },
  {
    parameter: "repayment",
    label: "Tilgung",
    deltaUnit: "points",
    valueUnit: "percent",
    steps: RATE_STEPS,
    max: 30,
    base: (input) => input.repaymentPercent,
    apply: (input, value) => {
      const shift = value - input.repaymentPercent;
      return {
        ...input,
        repaymentPercent: value,
        additionalLoans: input.additionalLoans?.map((loan) => ({
          ...loan,
          repaymentPercent: Math.max(0, loan.repaymentPercent + shift),
        })),
      };
    },
  },
  {
    parameter: "vacancy",
    label: "Leerstand",
    deltaUnit: "points",
    valueUnit: "percent",
    steps: VACANCY_STEPS,
    max: 100,
    base: (input) => input.vacancyPercent,
    apply: (input, value) => ({ ...input, vacancyPercent: value }),
  },
];

function finite(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

// Rundet Rechenreste weg, damit 4 + 0,5 nicht als 4,500000001 erscheint.
function tidy(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

/**
 * Zeigt, wie stark Cashflow, Rate, Nettorendite und interne Verzinsung reagieren,
 * wenn sich genau eine Annahme ändert. Alle anderen Eingaben bleiben unverändert.
 */
export function calculatePremiumSensitivity(
  input: PremiumInvestmentInput,
): PremiumSensitivityTable[] {
  const base = calculatePremiumInvestment(input);
  const baseRate = finite(base.annualDebtService / 12);
  const hasFollowUpPhase = input.forecastYears > input.fixedInterestYears;

  return PARAMETERS
    .filter((definition) => definition.parameter !== "followUpInterest" || hasFollowUpPhase)
    .map((definition) => {
      const baseValue = finite(definition.base(input));
      const seen = new Set<number>([baseValue]);
      const rows: PremiumSensitivityRow[] = [];

      for (const step of definition.steps) {
        const isBase = step === 0;
        const raw = definition.deltaUnit === "percent"
          ? baseValue * (1 + step / 100)
          : baseValue + step;
        const value = isBase ? baseValue : tidy(Math.min(definition.max, Math.max(0, raw)));
        if (!isBase) {
          // Begrenzte Werte (z. B. Leerstand unter 0) würden eine vorhandene Zeile wiederholen.
          if (seen.has(value)) continue;
          seen.add(value);
        }

        const result = isBase ? base : calculatePremiumInvestment(definition.apply(input, value));
        const monthlyRate = finite(result.annualDebtService / 12);
        rows.push({
          delta: definition.deltaUnit === "percent" ? step : tidy(value - baseValue),
          value,
          isBase,
          monthlyCashFlow: finite(result.monthlyCashFlow),
          monthlyCashFlowDelta: isBase ? 0 : finite(result.monthlyCashFlow - base.monthlyCashFlow),
          monthlyRate,
          monthlyRateDelta: isBase ? 0 : finite(monthlyRate - baseRate),
          netRentalYieldPercent: finite(result.netRentalYieldPercent),
          netRentalYieldDelta: isBase
            ? 0
            : finite(result.netRentalYieldPercent - base.netRentalYieldPercent),
          irrPercent: finite(result.irrPercent),
          irrDelta: isBase ? 0 : finite(result.irrPercent - base.irrPercent),
        });
      }

      return {
        parameter: definition.parameter,
        label: definition.label,
        deltaUnit: definition.deltaUnit,
        valueUnit: definition.valueUnit,
        rows,
      };
    });
}
