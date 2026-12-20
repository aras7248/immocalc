import {
  calculatePremiumDebtSchedule,
  PREMIUM_DEBT_SCHEDULE_MAX_YEARS,
  type PremiumInvestmentResult,
} from "./premium.ts";

/**
 * Finanzierungsanalyse: Aufteilung Eigenkapital/Darlehen, Verlauf für ein Diagramm
 * und die Frage "schuldenfrei in wie vielen Jahren?".
 */

export interface FinancingSeriesYear {
  year: number;
  remainingDebt: number;
  interest: number;
  /** Tilgung einschließlich Sondertilgung. */
  repayment: number;
  cumulativeInterest: number;
}

export interface FinancingSummary {
  /**
   * Jahr, an dessen Ende alle Darlehen getilgt sind. 0 = es gibt kein Darlehen,
   * null = innerhalb der Obergrenze nicht schuldenfrei (z. B. Tilgung 0 %).
   */
  debtFreeYear: number | null;
  /** true, wenn das Jahr außerhalb des Prognosezeitraums liegt, also weitergerechnet wurde. */
  debtFreeBeyondForecast: boolean;
  /** Alle Zinsen bis zur Schuldenfreiheit; null, wenn nicht schuldenfrei. */
  totalInterestUntilDebtFree: number | null;
  /** Kumulierte Zinsen je Prognosejahr (Index 0 = Jahr 1). */
  cumulativeInterest: number[];
  equitySharePercent: number;
  loanSharePercent: number;
  /** Verlauf über den Prognosezeitraum. */
  series: FinancingSeriesYear[];
  /** Verlauf bis zur Schuldenfreiheit bzw. bis zur Obergrenze. */
  seriesUntilDebtFree: FinancingSeriesYear[];
}

// Rundungsreste unter einem halben Cent gelten als getilgt.
const DEBT_FREE_TOLERANCE = 0.005;

export function summarizeFinancing(
  result: PremiumInvestmentResult,
  maxYears: number = PREMIUM_DEBT_SCHEDULE_MAX_YEARS,
): FinancingSummary {
  const total = result.totalInvestment;
  const equitySharePercent = total > 0 ? (result.equityUsed / total) * 100 : 0;
  const loanSharePercent = total > 0 ? (result.loanAmount / total) * 100 : 0;

  const forecastYears = result.projection.length;
  const limit = Number.isFinite(maxYears) ? maxYears : PREMIUM_DEBT_SCHEDULE_MAX_YEARS;
  let runningInterest = 0;
  const fullSeries: FinancingSeriesYear[] = calculatePremiumDebtSchedule(
    result.input,
    Math.max(limit, forecastYears),
  )
    .map((year) => {
      runningInterest += year.interest;
      return { ...year, cumulativeInterest: runningInterest };
    });

  let debtFreeYear: number | null = null;
  if (!(result.loanAmount > DEBT_FREE_TOLERANCE)) {
    debtFreeYear = 0;
  } else {
    const payoff = fullSeries.find((year) => year.remainingDebt <= DEBT_FREE_TOLERANCE);
    debtFreeYear = payoff ? payoff.year : null;
  }

  const series = fullSeries.slice(0, forecastYears);
  const seriesUntilDebtFree = debtFreeYear === null
    ? fullSeries
    : fullSeries.slice(0, Math.max(debtFreeYear, 0));

  return {
    debtFreeYear,
    debtFreeBeyondForecast: debtFreeYear !== null && debtFreeYear > forecastYears,
    totalInterestUntilDebtFree: debtFreeYear === null
      ? null
      : seriesUntilDebtFree[seriesUntilDebtFree.length - 1]?.cumulativeInterest ?? 0,
    cumulativeInterest: series.map((year) => year.cumulativeInterest),
    equitySharePercent,
    loanSharePercent,
    series,
    seriesUntilDebtFree,
  };
}
