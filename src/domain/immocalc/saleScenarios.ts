import { calculatePremiumInvestment, type PremiumInvestmentInput } from "./premium.ts";

/**
 * Verkauf nach verschiedenen Haltedauern. Jede Zeile ist die normale Premium-Rechnung
 * mit entsprechend gesetzter Prognosedauer; es gibt keine zweite Formel.
 * Modellrechnung, keine Steuerberatung.
 */

export interface PremiumSaleScenario {
  /** Haltedauer in vollen Jahren; der Verkauf erfolgt am Ende dieses Jahres. */
  holdYears: number;
  salePrice: number;
  remainingDebt: number;
  saleCosts: number;
  saleTax: number;
  /** false, wenn keine Steuerangaben vorliegen oder der Verkauf steuerfrei ist. */
  saleTaxDue: boolean;
  /** Verkaufspreis − Verkaufskosten − Restschuld − Steuer. */
  netSaleProceedsAfterTax: number;
  /** Nettoerlös nach Steuer + laufende Überschüsse nach Steuern − Eigenkapital. */
  totalProfitAfterTax: number;
  equityReturnPerYearPercent: number;
}

export const DEFAULT_SALE_HOLD_YEARS = [10, 15, 20];

const MAX_HOLD_YEARS = 50;

/** Ungültige Haltedauern entfallen, doppelte ebenfalls; Ausgabe aufsteigend sortiert. */
export function calculateSaleScenarios(
  input: PremiumInvestmentInput,
  holdYears: number[] = DEFAULT_SALE_HOLD_YEARS,
): PremiumSaleScenario[] {
  const years = [...new Set(
    (Array.isArray(holdYears) ? holdYears : [])
      .filter((value) => Number.isFinite(value) && value >= 1 && value <= MAX_HOLD_YEARS)
      .map((value) => Math.round(value)),
  )].sort((a, b) => a - b);

  return years.map((holdYears) => {
    const result = calculatePremiumInvestment({ ...input, forecastYears: holdYears });
    return {
      holdYears,
      salePrice: result.salePrice,
      remainingDebt: result.remainingDebtAtExit,
      saleCosts: result.saleCosts,
      saleTax: result.saleTax,
      saleTaxDue: result.saleTax > 0,
      netSaleProceedsAfterTax: result.netSaleProceedsAfterTax,
      totalProfitAfterTax: result.totalProfitAfterTax,
      equityReturnPerYearPercent: result.equityReturnPerYearPercent,
    };
  });
}
