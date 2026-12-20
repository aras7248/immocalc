import assert from "node:assert/strict";
import test from "node:test";

import { calculatePremiumInvestment, type PremiumInvestmentInput } from "./premium.ts";
import { calculatePremiumSensitivity } from "./sensitivity.ts";

function closeTo(actual: number, expected: number, epsilon = 1e-6): void {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

const baseInput: PremiumInvestmentInput = {
  purchasePrice: 969_000,
  livingArea: 638,
  monthlyRent: 6_380,
  federalState: "NRW",
  notaryPercent: 2,
  brokerPercent: 0,
  hasBroker: false,
  maintenancePerSqmMonthly: 1,
  managementMonthly: 300,
  reserveMonthly: 0,
  vacancyPercent: 2,
  renovationCosts: 0,
  otherInitialCosts: 0,
  costBufferPercent: 0,
  equityAmount: 82_365,
  interestPercent: 4,
  repaymentPercent: 1.5,
  fixedInterestYears: 10,
  followUpInterestPercent: 5.5,
  specialRepaymentAnnual: 0,
  rentGrowthPercent: 1.5,
  costGrowthPercent: 2,
  valueGrowthPercent: 1.5,
  exitCostPercent: 3,
  forecastYears: 12,
};

function table(input: PremiumInvestmentInput, parameter: string) {
  const found = calculatePremiumSensitivity(input).find((entry) => entry.parameter === parameter);
  assert.ok(found, `table ${parameter} missing`);
  return found;
}

test("returns one table per parameter with five steps around an unchanged base row", () => {
  const tables = calculatePremiumSensitivity(baseInput);
  const base = calculatePremiumInvestment(baseInput);

  assert.deepEqual(
    tables.map((entry) => entry.parameter),
    ["purchasePrice", "monthlyRent", "interest", "followUpInterest", "repayment", "vacancy"],
  );
  for (const entry of tables) {
    assert.equal(entry.rows.length, 5);
    const baseRows = entry.rows.filter((row) => row.isBase);
    assert.equal(baseRows.length, 1);
    const [row] = baseRows;
    assert.equal(row.delta, 0);
    closeTo(row.monthlyCashFlow, base.monthlyCashFlow);
    closeTo(row.irrPercent, base.irrPercent);
    assert.equal(row.monthlyCashFlowDelta, 0);
    assert.equal(row.monthlyRateDelta, 0);
    assert.equal(row.netRentalYieldDelta, 0);
    assert.equal(row.irrDelta, 0);
  }
});

test("ten percent more rent adds exactly ten percent of the collected monthly rent", () => {
  const rent = table(baseInput, "monthlyRent");
  const plusTen = rent.rows.find((row) => row.delta === 10);
  assert.ok(plusTen);
  closeTo(plusTen.value, 7_018);
  closeTo(plusTen.monthlyCashFlowDelta, 638 * 0.98);
  assert.equal(plusTen.monthlyRateDelta, 0);
  assert.equal(rent.deltaUnit, "percent");
  assert.equal(rent.valueUnit, "currency");
});

test("a higher interest rate raises the monthly rate and lowers the cash flow by the same amount", () => {
  const interest = table(baseInput, "interest");
  const plusOne = interest.rows.find((row) => row.delta === 1);
  assert.ok(plusOne);
  assert.equal(plusOne.value, 5);
  closeTo(plusOne.monthlyRateDelta, 969_000 * 0.01 / 12);
  closeTo(plusOne.monthlyCashFlowDelta, -969_000 * 0.01 / 12);
  assert.equal(interest.deltaUnit, "points");
  assert.equal(interest.valueUnit, "percent");
});

test("a cheaper purchase price lowers the loan while equity stays fixed", () => {
  const price = table(baseInput, "purchasePrice");
  const minusTen = price.rows.find((row) => row.delta === -10);
  assert.ok(minusTen);
  closeTo(minusTen.value, 872_100);
  assert.ok(minusTen.monthlyRateDelta < 0);
  assert.ok(minusTen.netRentalYieldDelta > 0);
});

test("the follow-up interest leaves year one untouched but moves the internal rate of return", () => {
  const followUp = table(baseInput, "followUpInterest");
  const plusOne = followUp.rows.find((row) => row.delta === 1);
  assert.ok(plusOne);
  assert.equal(plusOne.monthlyCashFlowDelta, 0);
  assert.ok(plusOne.irrDelta < 0);
});

test("omits the follow-up interest table when the forecast ends within the fixed-interest period", () => {
  const tables = calculatePremiumSensitivity({ ...baseInput, forecastYears: 10 });
  assert.equal(tables.some((entry) => entry.parameter === "followUpInterest"), false);
});

test("clamps variations at zero and drops rows that would repeat a value", () => {
  const vacancy = table({ ...baseInput, vacancyPercent: 1 }, "vacancy");
  assert.deepEqual(vacancy.rows.map((row) => row.value), [0, 1, 2.5, 4]);
  assert.ok(vacancy.rows.every((row) => row.value >= 0));

  const repayment = table({ ...baseInput, repaymentPercent: 0 }, "repayment");
  assert.deepEqual(repayment.rows.map((row) => row.value), [0, 0.5, 1]);
  assert.equal(repayment.rows[0].isBase, true);
});

test("stays finite for an empty object", () => {
  const tables = calculatePremiumSensitivity({
    ...baseInput,
    purchasePrice: 0,
    livingArea: 0,
    monthlyRent: 0,
    equityAmount: 0,
  });
  for (const entry of tables) {
    for (const row of entry.rows) {
      for (const value of Object.values(row)) {
        if (typeof value === "number") assert.ok(Number.isFinite(value));
      }
    }
  }
});
