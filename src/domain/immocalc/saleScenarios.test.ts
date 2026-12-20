import assert from "node:assert/strict";
import test from "node:test";

import { calculatePremiumInvestment, type PremiumInvestmentInput } from "./premium.ts";
import { calculateSaleScenarios, DEFAULT_SALE_HOLD_YEARS } from "./saleScenarios.ts";

function closeTo(actual: number, expected: number, epsilon = 1e-6): void {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} to be close to ${expected}`);
}

// Kaufpreis 200.000 €, NRW (6,5 % + 2 % Notar) → 17.000 € Nebenkosten, Gesamtinvestition 217.000 €.
// Eigenkapital 57.000 €, Darlehen 160.000 € zu 4 % Zins + 2 % Tilgung → 9.600 €/Jahr.
// Miete 12.000 €/Jahr ohne Kosten, Wert +2 %/Jahr, Verkaufskosten 3 %.
// Privat 42 %, AfA 217.000 × 80 % × 2 % = 3.472 €/Jahr.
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
  forecastYears: 12,
  tax: { structure: "private", incomeTaxPercent: 42, churchTaxPercent: 0, buildingSharePercent: 80, yearBuilt: 1990 },
};

test("default hold periods are 10, 15 and 20 years, independent of the forecast setting", () => {
  const rows = calculateSaleScenarios(input);

  assert.deepEqual(DEFAULT_SALE_HOLD_YEARS, [10, 15, 20]);
  assert.deepEqual(rows.map((row) => row.holdYears), [10, 15, 20]);
  // Privat sind alle drei Verkäufe nach Ablauf der Zehnjahresfrist steuerfrei.
  assert.ok(rows.every((row) => row.saleTax === 0 && row.saleTaxDue === false));
});

test("each row is derived by hand: price, remaining debt, costs, proceeds and profit", () => {
  const [ten] = calculateSaleScenarios(input, [10]);

  // Verkaufspreis 200.000 × 1,02^10 = 243.798,88 €, Verkaufskosten 3 % = 7.313,97 €.
  const salePrice = 200_000 * 1.02 ** 10;
  // Getilgt: 3.200 × (1,04^10 − 1) / 0,04 = 38.419,54 € → Restschuld 121.580,46 €.
  const repaid = 3_200 * (1.04 ** 10 - 1) / 0.04;
  closeTo(ten.salePrice, salePrice);
  closeTo(ten.salePrice, 243_798.88, 0.01);
  closeTo(ten.saleCosts, 7_313.97, 0.01);
  closeTo(ten.remainingDebt, 121_580.46, 0.01);
  // Nettoerlös: 243.798,88 − 7.313,97 − 121.580,46 = 114.904,46 € (steuerfrei).
  closeTo(ten.netSaleProceedsAfterTax, salePrice * 0.97 - (160_000 - repaid));
  closeTo(ten.netSaleProceedsAfterTax, 114_904.46, 0.01);
  // Laufend: Zinsen 96.000 − 38.419,54 = 57.580,46 €; steuerliches Ergebnis
  // 120.000 − 57.580,46 − 34.720 = 27.699,54 € → Steuer 11.633,81 €; Überschüsse 24.000 − 11.633,81 = 12.366,19 €.
  const runningTax = (120_000 - (96_000 - repaid) - 34_720) * 0.42;
  // Gesamtgewinn: 114.904,46 + 12.366,19 − 57.000 = 70.270,65 €; je Jahr 70.270,65 / 57.000 / 10 = 12,33 %.
  const profit = salePrice * 0.97 - (160_000 - repaid) + 24_000 - runningTax - 57_000;
  closeTo(ten.totalProfitAfterTax, profit);
  closeTo(ten.totalProfitAfterTax, 70_270.65, 0.01);
  closeTo(ten.equityReturnPerYearPercent, 12.33, 0.005);
});

test("selling after nine years is taxed, after ten years not", () => {
  const [nine, ten] = calculateSaleScenarios(input, [10, 9]);

  assert.equal(nine.holdYears, 9);
  // Gewinn 239.018,51 − 7.170,56 − (217.000 − 31.248) = 46.095,96 € → 42 % = 19.360,30 €.
  closeTo(nine.saleTax, 19_360.30, 0.01);
  assert.equal(nine.saleTaxDue, true);
  assert.equal(ten.saleTax, 0);
  // Das eine Jahr Warten bringt mehr als die reine Wertsteigerung.
  assert.ok(ten.netSaleProceedsAfterTax - nine.netSaleProceedsAfterTax > 19_000);
});

test("rows reuse the main model instead of a second formula", () => {
  for (const row of calculateSaleScenarios(input, [7, 15])) {
    const result = calculatePremiumInvestment({ ...input, forecastYears: row.holdYears });
    assert.equal(row.salePrice, result.salePrice);
    assert.equal(row.remainingDebt, result.remainingDebtAtExit);
    assert.equal(row.saleTax, result.saleTax);
    assert.equal(row.totalProfitAfterTax, result.totalProfitAfterTax);
  }
});

test("a company pays sale tax at every hold period", () => {
  const rows = calculateSaleScenarios({
    ...input,
    tax: { ...input.tax!, structure: "company", firstTaxYear: 2026 },
  });

  assert.ok(rows.every((row) => row.saleTax > 0 && row.saleTaxDue));
});

test("invalid and duplicate hold periods are dropped, edge inputs stay finite", () => {
  assert.deepEqual(
    calculateSaleScenarios(input, [20, 10, 10, 0, -5, Number.NaN, 99, 10.4]).map((row) => row.holdYears),
    [10, 20],
  );
  assert.deepEqual(calculateSaleScenarios(input, []), []);

  for (const override of [{ purchasePrice: 0 }, { monthlyRent: 0 }, { equityAmount: 0 }]) {
    for (const row of calculateSaleScenarios({ ...input, ...override })) {
      assert.ok(Object.values(row).every((value) => typeof value !== "number" || Number.isFinite(value)));
    }
  }
});
