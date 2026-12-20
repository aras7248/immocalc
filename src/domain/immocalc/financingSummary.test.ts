import assert from "node:assert/strict";
import test from "node:test";

import { summarizeFinancing } from "./financingSummary.ts";
import { calculatePremiumInvestment, type PremiumInvestmentInput } from "./premium.ts";

function closeTo(actual: number, expected: number, epsilon = 1e-6): void {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} to be close to ${expected}`);
}

// Kaufpreis 200.000 €, NRW (6,5 % + 2 % Notar) → 17.000 € Nebenkosten, Gesamtinvestition 217.000 €.
// Eigenkapital 17.000 € → Darlehen 200.000 € zu 5 % Zins + 5 % Tilgung → 20.000 €/Jahr.
const input: PremiumInvestmentInput = {
  purchasePrice: 200_000,
  livingArea: 80,
  monthlyRent: 1_000,
  federalState: "NRW",
  notaryPercent: 2,
  brokerPercent: 0,
  hasBroker: false,
  maintenancePerSqmMonthly: 0,
  managementMonthly: 0,
  reserveMonthly: 0,
  vacancyPercent: 0,
  renovationCosts: 0,
  otherInitialCosts: 0,
  costBufferPercent: 0,
  equityAmount: 17_000,
  interestPercent: 5,
  repaymentPercent: 5,
  fixedInterestYears: 30,
  followUpInterestPercent: 5,
  specialRepaymentAnnual: 0,
  rentGrowthPercent: 0,
  costGrowthPercent: 0,
  valueGrowthPercent: 0,
  exitCostPercent: 0,
  forecastYears: 10,
};

const summarize = (override: Partial<PremiumInvestmentInput> = {}) =>
  summarizeFinancing(calculatePremiumInvestment({ ...input, ...override }));

test("splits the total investment into equity and loan", () => {
  const summary = summarize();

  // 17.000 / 217.000 = 7,834 %; 200.000 / 217.000 = 92,166 %.
  closeTo(summary.equitySharePercent, 17_000 / 217_000 * 100);
  closeTo(summary.loanSharePercent, 200_000 / 217_000 * 100);
  closeTo(summary.equitySharePercent + summary.loanSharePercent, 100);
});

test("yearly series shows remaining debt, interest, repayment and cumulative interest", () => {
  const summary = summarize();

  assert.equal(summary.series.length, 10);
  // Jahr 1: Zins 200.000 × 5 % = 10.000 €, Tilgung 10.000 €, Rest 190.000 €.
  assert.deepEqual(summary.series[0], {
    year: 1, remainingDebt: 190_000, interest: 10_000, repayment: 10_000, cumulativeInterest: 10_000,
  });
  // Jahr 2: Zins 190.000 × 5 % = 9.500 €, Tilgung 10.500 €, Rest 179.500 €, Zinsen bisher 19.500 €.
  assert.deepEqual(summary.series[1], {
    year: 2, remainingDebt: 179_500, interest: 9_500, repayment: 10_500, cumulativeInterest: 19_500,
  });
  assert.deepEqual(summary.cumulativeInterest.slice(0, 2), [10_000, 19_500]);
  assert.equal(summary.cumulativeInterest.length, 10);
});

test("keeps calculating beyond the forecast until the loan is repaid", () => {
  const summary = summarize();

  // Getilgt nach n Jahren: 10.000 × (1,05^n − 1) / 0,05. 1,05^14 = 1,98 (< 2), 1,05^15 = 2,08 (> 2)
  // → nach 14 Jahren sind 195.986,32 € getilgt, im 15. Jahr der Rest von 4.013,68 €.
  assert.equal(summary.debtFreeYear, 15);
  assert.equal(summary.debtFreeBeyondForecast, true);
  assert.equal(summary.seriesUntilDebtFree.length, 15);
  assert.equal(summary.seriesUntilDebtFree[14].remainingDebt, 0);
  const repaidAfter14 = 10_000 * (1.05 ** 14 - 1) / 0.05;
  closeTo(summary.seriesUntilDebtFree[13].remainingDebt, 200_000 - repaidAfter14);
  closeTo(summary.seriesUntilDebtFree[13].remainingDebt, 4_013.68, 0.01);
  // Zinsen gesamt: 14 Raten × 20.000 − 195.986,32 = 84.013,68 € plus 5 % auf 4.013,68 € = 200,68 € → 84.214,36 €.
  closeTo(summary.totalInterestUntilDebtFree ?? 0, 14 * 20_000 - repaidAfter14 + (200_000 - repaidAfter14) * 0.05);
  closeTo(summary.totalInterestUntilDebtFree ?? 0, 84_214.36, 0.01);
});

test("debt-free year inside the forecast is not flagged as extrapolated", () => {
  const summary = summarize({ forecastYears: 20 });

  assert.equal(summary.debtFreeYear, 15);
  assert.equal(summary.debtFreeBeyondForecast, false);
  assert.equal(summary.series.length, 20);
  assert.equal(summary.series[19].remainingDebt, 0);
  assert.equal(summary.series[19].interest, 0);
});

test("zero interest: repayment alone decides the payoff year", () => {
  // 4 % Tilgung von 200.000 € = 8.000 €/Jahr → 25 Jahre, keine Zinsen.
  const summary = summarize({ interestPercent: 0, followUpInterestPercent: 0, repaymentPercent: 4 });

  assert.equal(summary.debtFreeYear, 25);
  assert.equal(summary.totalInterestUntilDebtFree, 0);
});

test("payoff later than the 50 year forecast limit is still found", () => {
  // Ohne Zins und Regeltilgung, nur 3.125 € Sondertilgung im Jahr: 200.000 / 3.125 = 64 Jahre.
  const summary = summarize({
    interestPercent: 0,
    followUpInterestPercent: 0,
    repaymentPercent: 0,
    specialRepaymentAnnual: 3_125,
  });

  assert.equal(summary.debtFreeYear, 64);
  assert.equal(summary.debtFreeBeyondForecast, true);
  assert.equal(summary.totalInterestUntilDebtFree, 0);
});

test("after the fixed period the rate is recalculated on the remaining debt, as in the main model", () => {
  // 2 % Zins + 1 % Tilgung, 30 Jahre fest: getilgt 2.000 × (1,02^30 − 1) / 0,02 = 81.136,16 € → Rest 118.863,84 €.
  // Danach beginnt die Tilgung wieder bei 1 % des Rests; bis null braucht es 1,02^m ≥ 3 → m = 56 Jahre → Jahr 86.
  const result = calculatePremiumInvestment({
    ...input,
    interestPercent: 2,
    followUpInterestPercent: 2,
    repaymentPercent: 1,
  });

  closeTo(summarizeFinancing(result, 90).seriesUntilDebtFree[29].remainingDebt, 118_863.84, 0.01);
  assert.equal(summarizeFinancing(result, 90).debtFreeYear, 86);
  // Mit der Standard-Obergrenze von 80 Jahren: nicht schuldenfrei.
  assert.equal(summarizeFinancing(result).debtFreeYear, null);
});

test("without repayment the loan is never repaid: null instead of a made-up year", () => {
  const summary = summarize({ repaymentPercent: 0 });

  assert.equal(summary.debtFreeYear, null);
  assert.equal(summary.totalInterestUntilDebtFree, null);
  assert.equal(summary.debtFreeBeyondForecast, false);
  assert.equal(summary.seriesUntilDebtFree.length, 80);
  // 10 Jahre × 10.000 € Zinsen.
  assert.equal(summary.cumulativeInterest[9], 100_000);
});

test("a lower cap returns null when the payoff lies behind it", () => {
  const result = calculatePremiumInvestment(input);

  assert.equal(summarizeFinancing(result, 14).debtFreeYear, null);
  assert.equal(summarizeFinancing(result, 15).debtFreeYear, 15);
});

test("the follow-up rate after the fixed period changes the payoff", () => {
  // Nach 10 Jahren Rest 200.000 − 10.000 × (1,05^10 − 1) / 0,05 = 74.221,07 €.
  // Anschluss 0 % Zins + 5 % Tilgung auf den Rest → 3.711,05 €/Jahr → genau 20 weitere Jahre → Jahr 30.
  const summary = summarize({ fixedInterestYears: 10, followUpInterestPercent: 0 });

  closeTo(summary.series[9].remainingDebt, 74_221.07, 0.01);
  assert.equal(summary.debtFreeYear, 30);
});

test("no loan, zero purchase price and zero rent stay finite", () => {
  const paidInCash = summarize({ equityAmount: 500_000 });
  assert.equal(paidInCash.debtFreeYear, 0);
  assert.equal(paidInCash.debtFreeBeyondForecast, false);
  assert.equal(paidInCash.totalInterestUntilDebtFree, 0);
  assert.equal(paidInCash.equitySharePercent, 100);
  assert.equal(paidInCash.loanSharePercent, 0);
  assert.deepEqual(paidInCash.seriesUntilDebtFree, []);

  const empty = summarize({ purchasePrice: 0, monthlyRent: 0, equityAmount: 0 });
  assert.equal(empty.debtFreeYear, 0);
  assert.equal(empty.equitySharePercent, 0);
  assert.equal(empty.loanSharePercent, 0);
  for (const year of empty.series) {
    assert.ok(Object.values(year).every((value) => Number.isFinite(value)));
  }
});
