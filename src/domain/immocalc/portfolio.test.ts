import assert from "node:assert/strict";
import test from "node:test";

import { portfolioObjectFromResult, summarizePortfolio, type PortfolioObject } from "./portfolio.ts";
import { calculatePremiumInvestment } from "./premium.ts";

function closeTo(actual: number, expected: number, epsilon = 1e-9): void {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} to be close to ${expected}`);
}

const flat: PortfolioObject = {
  purchasePrice: 200_000,
  totalInvestment: 217_000,
  loan: 160_000,
  annualRent: 12_000,
  cashFlowMonthly: 200,
  netOperatingIncomeAnnual: 10_000,
  federalState: "NRW",
};

const studio: PortfolioObject = {
  purchasePrice: 100_000,
  totalInvestment: 110_000,
  loan: 50_000,
  annualRent: 9_000,
  cashFlowMonthly: -50,
  netOperatingIncomeAnnual: 7_000,
  federalState: "by",
};

test("sums prices, investment, loans, rent and cash flow across objects", () => {
  const summary = summarizePortfolio([flat, studio]);

  assert.equal(summary.count, 2);
  assert.equal(summary.purchasePriceTotal, 300_000);
  assert.equal(summary.totalInvestmentTotal, 327_000);
  assert.equal(summary.loanTotal, 210_000);
  // Eigenkapital: (217.000 − 160.000) + (110.000 − 50.000) = 57.000 + 60.000 = 117.000 €.
  assert.equal(summary.equityTotal, 117_000);
  assert.equal(summary.annualRentTotal, 21_000);
  // 200 € − 50 € = 150 €/Monat.
  assert.equal(summary.monthlyCashFlowTotal, 150);
  assert.deepEqual(summary.byFederalState, { NRW: 1, BY: 1 });
});

test("average yields are weighted by price and investment, not a plain mean", () => {
  const summary = summarizePortfolio([flat, studio]);

  // Brutto: 21.000 / 300.000 = 7 % (einfaches Mittel aus 6 % und 9 % wäre 7,5 %).
  closeTo(summary.averageGrossYieldPercent, 7);
  // Netto: (10.000 + 7.000) / 327.000 = 5,1988 %.
  closeTo(summary.averageNetYieldPercent, 17_000 / 327_000 * 100);
  closeTo(summary.averageNetYieldPercent, 5.1988, 0.0001);
  // Beleihung: 210.000 / 300.000 = 70 %.
  closeTo(summary.loanToValuePercent, 70);
});

test("an explicit equity figure wins over investment minus loan", () => {
  assert.equal(summarizePortfolio([{ ...flat, equity: 40_000 }, studio]).equityTotal, 100_000);
});

test("empty and unusable lists give zeros, never NaN", () => {
  for (const objects of [[], undefined, null, "x"]) {
    const summary = summarizePortfolio(objects as unknown as PortfolioObject[]);
    assert.deepEqual(summary, {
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
    });
  }
});

test("objects with price zero, rent zero or broken numbers stay finite", () => {
  const summary = summarizePortfolio([
    { purchasePrice: 0, totalInvestment: 0, loan: 0, annualRent: 0, cashFlowMonthly: 0, netOperatingIncomeAnnual: 0 },
    {
      purchasePrice: Number.NaN,
      totalInvestment: Number.POSITIVE_INFINITY,
      loan: -5,
      annualRent: Number.NaN,
      cashFlowMonthly: Number.NaN,
      netOperatingIncomeAnnual: Number.NEGATIVE_INFINITY,
    },
    null as unknown as PortfolioObject,
  ]);

  assert.equal(summary.count, 2);
  assert.equal(summary.averageGrossYieldPercent, 0);
  assert.equal(summary.averageNetYieldPercent, 0);
  assert.equal(summary.loanToValuePercent, 0);
  assert.deepEqual(summary.byFederalState, { "": 2 });
  for (const value of Object.values(summary)) {
    assert.ok(typeof value !== "number" || Number.isFinite(value));
  }

  // Ein Objekt mit höherem Darlehen als Investition ergibt kein negatives Eigenkapital.
  assert.equal(summarizePortfolio([{ ...flat, loan: 300_000 }]).equityTotal, 0);
});

test("a premium result maps onto the slim portfolio structure", () => {
  const result = calculatePremiumInvestment({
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
    equityAmount: 57_000,
    interestPercent: 4,
    repaymentPercent: 2,
    fixedInterestYears: 30,
    followUpInterestPercent: 4,
    specialRepaymentAnnual: 0,
    rentGrowthPercent: 0,
    costGrowthPercent: 0,
    valueGrowthPercent: 2,
    exitCostPercent: 3,
    forecastYears: 10,
  });

  // 217.000 € Investition, 160.000 € Darlehen, 12.000 € Miete, Cashflow (12.000 − 9.600) / 12 = 200 €.
  assert.deepEqual(portfolioObjectFromResult(result), {
    purchasePrice: 200_000,
    totalInvestment: 217_000,
    loan: 160_000,
    annualRent: 12_000,
    cashFlowMonthly: 200,
    netOperatingIncomeAnnual: 12_000,
    equity: 57_000,
    federalState: "NRW",
  });
  const summary = summarizePortfolio([portfolioObjectFromResult(result)]);
  closeTo(summary.averageGrossYieldPercent, result.grossRentalYieldPercent);
  closeTo(summary.averageNetYieldPercent, result.netRentalYieldPercent);
});
