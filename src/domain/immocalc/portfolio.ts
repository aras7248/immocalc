import type { PremiumInvestmentResult } from "./premium.ts";

/**
 * Portfolio-Übersicht: Summen über mehrere Objekte. Die Eingabe ist bewusst schlank
 * und unabhängig von Oberfläche und Speicherformat.
 */

export interface PortfolioObject {
  purchasePrice: number;
  /** Kaufpreis + Nebenkosten + Anfangskosten. */
  totalInvestment: number;
  /** Darlehenssumme zu Beginn. */
  loan: number;
  /** Soll-Jahresmiete (kalt). */
  annualRent: number;
  cashFlowMonthly: number;
  /** Mieteinnahmen abzüglich Bewirtschaftung, vor Zins und Tilgung. */
  netOperatingIncomeAnnual: number;
  /** Fehlt die Angabe, gilt Gesamtinvestition − Darlehen. */
  equity?: number;
  /** Kürzel des Bundeslands, z. B. "NRW"; fehlt es, zählt das Objekt unter "". */
  federalState?: string;
}

export interface PortfolioSummary {
  count: number;
  purchasePriceTotal: number;
  totalInvestmentTotal: number;
  loanTotal: number;
  equityTotal: number;
  annualRentTotal: number;
  monthlyCashFlowTotal: number;
  /** Summe Jahresmieten / Summe Kaufpreise: nach Kaufpreis gewichteter Durchschnitt. */
  averageGrossYieldPercent: number;
  /** Summe Reinerträge / Summe Gesamtinvestitionen: nach Investition gewichteter Durchschnitt. */
  averageNetYieldPercent: number;
  /** Summe Darlehen / Summe Kaufpreise. */
  loanToValuePercent: number;
  /** Anzahl der Objekte je Bundesland. */
  byFederalState: Record<string, number>;
}

function amount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(value, 0) : 0;
}

function signed(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function percent(numerator: number, denominator: number): number {
  return denominator > 0 ? (numerator / denominator) * 100 : 0;
}

export function summarizePortfolio(objects: PortfolioObject[]): PortfolioSummary {
  const summary: PortfolioSummary = {
    count: 0,
    purchasePriceTotal: 0,
    totalInvestmentTotal: 0,
    loanTotal: 0,
    equityTotal: 0,
    annualRentTotal: 0,
    monthlyCashFlowTotal: 0,
    averageGrossYieldPercent: 0,
    averageNetYieldPercent: 0,
    loanToValuePercent: 0,
    byFederalState: {},
  };
  let netOperatingIncomeTotal = 0;

  for (const object of Array.isArray(objects) ? objects : []) {
    if (!object || typeof object !== "object") continue;
    const totalInvestment = amount(object.totalInvestment);
    const loan = amount(object.loan);
    summary.count += 1;
    summary.purchasePriceTotal += amount(object.purchasePrice);
    summary.totalInvestmentTotal += totalInvestment;
    summary.loanTotal += loan;
    summary.equityTotal += object.equity === undefined
      ? Math.max(totalInvestment - loan, 0)
      : amount(object.equity);
    summary.annualRentTotal += amount(object.annualRent);
    summary.monthlyCashFlowTotal += signed(object.cashFlowMonthly);
    netOperatingIncomeTotal += signed(object.netOperatingIncomeAnnual);
    const state = typeof object.federalState === "string" ? object.federalState.trim().toUpperCase() : "";
    summary.byFederalState[state] = (summary.byFederalState[state] ?? 0) + 1;
  }

  summary.averageGrossYieldPercent = percent(summary.annualRentTotal, summary.purchasePriceTotal);
  summary.averageNetYieldPercent = percent(netOperatingIncomeTotal, summary.totalInvestmentTotal);
  summary.loanToValuePercent = percent(summary.loanTotal, summary.purchasePriceTotal);
  return summary;
}

/** Übersetzt ein Premium-Ergebnis in die schlanke Portfolio-Struktur. */
export function portfolioObjectFromResult(result: PremiumInvestmentResult): PortfolioObject {
  return {
    purchasePrice: result.input.purchasePrice,
    totalInvestment: result.totalInvestment,
    loan: result.loanAmount,
    annualRent: result.scheduledAnnualRent,
    cashFlowMonthly: result.monthlyCashFlow,
    netOperatingIncomeAnnual: result.noiAnnual,
    equity: result.equityUsed,
    federalState: result.input.federalState,
  };
}
