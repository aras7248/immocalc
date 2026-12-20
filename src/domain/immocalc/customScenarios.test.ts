import assert from "node:assert/strict";
import test from "node:test";

import { compareVariants, PREMIUM_VARIANT_METRICS } from "./customScenarios.ts";
import { calculatePremiumInvestment, type PremiumInvestmentInput } from "./premium.ts";

function closeTo(actual: number, expected: number, epsilon = 1e-6): void {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} to be close to ${expected}`);
}

// Basis: Kaufpreis 200.000 €, NRW → 17.000 € Nebenkosten, Gesamtinvestition 217.000 €,
// Eigenkapital 57.000 €, Darlehen 160.000 € zu 4 % + 2 % → 9.600 €/Jahr = 800 €/Monat.
// Miete 1.000 €/Monat ohne Kosten → Cashflow 200 €/Monat, Bruttorendite 12.000 / 200.000 = 6 %.
const base: PremiumInvestmentInput = {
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
};

test("base and two variants are calculated side by side with deltas to the base", () => {
  const [basis, moreRent, higherRate] = compareVariants(base, [
    { label: "Mehr Miete", monthlyRent: 1_100 },
    { interestPercent: 5 },
  ]);

  assert.deepEqual([basis.id, moreRent.id, higherRate.id], ["base", "variant1", "variant2"]);
  assert.deepEqual([basis.label, moreRent.label, higherRate.label], ["Basis", "Mehr Miete", "Variante 2"]);
  assert.deepEqual([basis.isBase, moreRent.isBase, higherRate.isBase], [true, false, false]);
  assert.deepEqual(moreRent.overrides, { monthlyRent: 1_100 });

  // Cashflow: Basis 1.000 − 800 = 200 €; mehr Miete 1.100 − 800 = 300 €;
  // 5 % Zins: Rate 160.000 × 7 % / 12 = 933,33 € → 1.000 − 933,33 = 66,67 €.
  closeTo(basis.metrics.monthlyCashFlow.value, 200);
  closeTo(moreRent.metrics.monthlyCashFlow.value, 300);
  closeTo(higherRate.metrics.monthlyCashFlow.value, 1_000 - 160_000 * 0.07 / 12);
  assert.equal(basis.metrics.monthlyCashFlow.deltaToBase, 0);
  closeTo(moreRent.metrics.monthlyCashFlow.deltaToBase, 100);
  closeTo(higherRate.metrics.monthlyCashFlow.deltaToBase, -(160_000 * 0.01 / 12));

  closeTo(basis.metrics.monthlyRate.value, 800);
  closeTo(higherRate.metrics.monthlyRate.value, 933.33, 0.01);
  // Bruttorendite mit mehr Miete: 13.200 / 200.000 = 6,6 %.
  closeTo(moreRent.metrics.grossRentalYieldPercent.value, 6.6);
  closeTo(moreRent.metrics.grossRentalYieldPercent.deltaToBase, 0.6);
});

test("marks the best and worst column per metric, lower rate counts as better", () => {
  const [basis, moreRent, higherRate] = compareVariants(base, [
    { monthlyRent: 1_100 },
    { interestPercent: 5 },
  ]);

  assert.equal(basis.metrics.monthlyCashFlow.mark, null);
  assert.equal(moreRent.metrics.monthlyCashFlow.mark, "best");
  assert.equal(higherRate.metrics.monthlyCashFlow.mark, "worst");

  // Rate: Basis und "mehr Miete" teilen sich mit 800 € den besten Wert.
  assert.equal(basis.metrics.monthlyRate.mark, "best");
  assert.equal(moreRent.metrics.monthlyRate.mark, "best");
  assert.equal(higherRate.metrics.monthlyRate.mark, "worst");

  // Bruttorendite: Basis und "höherer Zins" liegen beide bei 6 % und damit hinten.
  assert.equal(basis.metrics.grossRentalYieldPercent.mark, "worst");
  assert.equal(moreRent.metrics.grossRentalYieldPercent.mark, "best");
  assert.equal(higherRate.metrics.grossRentalYieldPercent.mark, "worst");
});

test("every column equals the normal premium calculation of its input", () => {
  const [, cheaper] = compareVariants(base, [{ purchasePrice: 180_000, equityAmount: 40_000 }]);
  const direct = calculatePremiumInvestment({ ...base, purchasePrice: 180_000, equityAmount: 40_000 });

  // 180.000 € + 8,5 % = 195.300 € Gesamtinvestition, abzüglich 40.000 € → Darlehen 155.300 €.
  assert.equal(cheaper.result.loanAmount, 155_300);
  assert.equal(cheaper.metrics.irrPercent.value, direct.irrPercent);
  assert.equal(cheaper.metrics.totalProfitAfterTax.value, direct.totalProfitAfterTax);
  assert.equal(cheaper.metrics.monthlyRate.value, direct.annualDebtService / 12);
});

test("no variants: only the base, nothing marked", () => {
  for (const rows of [compareVariants(base), compareVariants(base, [])]) {
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, "base");
    for (const { metric } of PREMIUM_VARIANT_METRICS) {
      assert.equal(rows[0].metrics[metric].mark, null);
      assert.equal(rows[0].metrics[metric].deltaToBase, 0);
    }
  }
});

test("at most two variants are used, identical columns get no marks", () => {
  const rows = compareVariants(base, [{}, { monthlyRent: 1_000 }, { monthlyRent: 5_000 }]);

  assert.equal(rows.length, 3);
  for (const row of rows) {
    for (const { metric } of PREMIUM_VARIANT_METRICS) {
      assert.equal(row.metrics[metric].mark, null);
      closeTo(row.metrics[metric].deltaToBase, 0);
    }
  }
});

test("unusable variant values fall back to the base, zero values stay finite", () => {
  const [basis, broken, zero] = compareVariants(base, [
    { monthlyRent: Number.NaN, purchasePrice: -1, interestPercent: Number.POSITIVE_INFINITY },
    { purchasePrice: 0, monthlyRent: 0, equityAmount: 0 },
  ]);

  assert.deepEqual(broken.overrides, {});
  assert.equal(broken.metrics.monthlyCashFlow.value, basis.metrics.monthlyCashFlow.value);
  assert.deepEqual(zero.overrides, { purchasePrice: 0, monthlyRent: 0, equityAmount: 0 });
  for (const row of [basis, broken, zero]) {
    for (const { metric } of PREMIUM_VARIANT_METRICS) {
      assert.ok(Number.isFinite(row.metrics[metric].value), `${row.id}.${metric}`);
      assert.ok(Number.isFinite(row.metrics[metric].deltaToBase), `${row.id}.${metric}`);
    }
  }
  assert.equal(zero.metrics.grossRentalYieldPercent.value, 0);
  assert.equal(zero.metrics.cashOnCashReturnPercent.value, 0);
});
