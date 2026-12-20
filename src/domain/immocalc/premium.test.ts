import assert from "node:assert/strict";
import test from "node:test";

import {
  calculatePremiumDebtSchedule,
  calculatePremiumInvestment,
  canCreatePremiumProject,
  createPremiumAnalysisEnvelope,
  getPremiumProjectLimit,
  hasPremiumAccess,
} from "./premium.ts";
import { corporateTaxPercent } from "./tax.ts";

function closeTo(actual: number, expected: number, epsilon = 1e-8): void {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

test("maps ImmoCalc access levels to the agreed project limits", () => {
  assert.equal(getPremiumProjectLimit("free"), 0);
  assert.equal(getPremiumProjectLimit("investor"), 3);
  assert.equal(getPremiumProjectLimit("professional"), null);
  assert.equal(getPremiumProjectLimit("admin"), null);
});

test("enforces the investor limit without restricting professional or admin access", () => {
  assert.equal(canCreatePremiumProject("investor", 2), true);
  assert.equal(canCreatePremiumProject("investor", 3), false);
  assert.equal(canCreatePremiumProject("professional", 500), true);
  assert.equal(canCreatePremiumProject("admin", 500), true);
  assert.equal(hasPremiumAccess("free"), false);
  assert.equal(hasPremiumAccess("investor"), true);
});

test("creates versioned premium analysis envelopes", () => {
  assert.deepEqual(createPremiumAnalysisEnvelope({ purchasePrice: 350_000 }), {
    schemaVersion: 1,
    calculationVersion: "2026.1",
    input: { purchasePrice: 350_000 },
    result: null,
  });
});

const paderbornInput = {
  purchasePrice: 969_000,
  livingArea: 638,
  monthlyRent: 6_380,
  federalState: "NRW",
  notaryPercent: 2,
  brokerPercent: 3.57,
  hasBroker: false,
  maintenancePerSqmMonthly: 1,
  managementMonthly: 300,
  reserveMonthly: 0,
  vacancyPercent: 0,
  renovationCosts: 0,
  otherInitialCosts: 0,
  costBufferPercent: 10,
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
  forecastYears: 10,
};

test("calculates the Paderborn premium investment without relabeling total investment as purchase price", () => {
  const result = calculatePremiumInvestment(paderbornInput);

  assert.equal(result.acquisitionCostAmount, 82_365);
  assert.equal(result.totalInvestment, 1_051_365);
  assert.equal(result.loanAmount, 969_000);
  closeTo(result.purchasePricePerSqm, 969_000 / 638);
  closeTo(result.totalInvestmentPerSqm, 1_051_365 / 638);
  assert.equal(result.scheduledAnnualRent, 76_560);
  assert.equal(result.operatingCostsAnnual, 11_256);
  assert.equal(result.noiAnnual, 65_304);
  assert.equal(result.annualDebtService, 53_295);
  assert.equal(result.annualCashFlow, 12_009);
  closeTo(result.monthlyCashFlow, 1_000.75);
  closeTo(result.breakEvenRentPerSqm, 5_379.25 / 638);
  closeTo(result.dscr, 65_304 / 53_295);
});

test("builds a real amortization schedule and four comparable scenarios", () => {
  const result = calculatePremiumInvestment(paderbornInput);

  assert.equal(result.projection.length, 10);
  assert.equal(result.projection[0].interest, 38_760);
  assert.equal(result.projection[0].repayment, 14_535);
  assert.equal(result.projection[0].remainingDebt, 954_465);
  assert.ok(result.projection[9].remainingDebt < result.projection[0].remainingDebt);
  assert.deepEqual(
    result.scenarios.map((scenario) => scenario.id),
    ["conservative", "realistic", "optimistic", "stress"],
  );
  assert.ok(result.scenarios.every((scenario) => Number.isFinite(scenario.totalProfit)));
  assert.ok(Number.isFinite(result.irrPercent));
});

test("keeps empty premium inputs finite", () => {
  const result = calculatePremiumInvestment({
    ...paderbornInput,
    purchasePrice: 0,
    livingArea: 0,
    monthlyRent: 0,
    equityAmount: 0,
  });

  assert.equal(result.purchasePricePerSqm, 0);
  assert.equal(result.monthlyCashFlow, -300);
  assert.equal(result.dscr, 0);
  assert.equal(result.irrPercent, 0);
  assert.ok(result.projection.every((year) => Number.isFinite(year.cashFlow)));
});

test("premium cash flow includes the two additional monthly owner costs once", () => {
  const result = calculatePremiumInvestment({
    ...paderbornInput,
    nonRecoverableHoaMonthly: 70,
    otherOwnerCostsMonthly: 20,
  });

  assert.equal(result.operatingCostsAnnual, 11_256 + 90 * 12);
  closeTo(result.monthlyCashFlow, 1_000.75 - 90);
});

test("payment defaults only reduce rent remaining after vacancy", () => {
  const input = { ...paderbornInput, vacancyPercent: 10 };
  const vacancyOnly = calculatePremiumInvestment(input);
  const withDefault = calculatePremiumInvestment({ ...input, rentDefaultPercent: 5 });
  closeTo(withDefault.effectiveAnnualRent, input.monthlyRent * 12 * 0.9 * 0.95);
  closeTo(withDefault.monthlyCashFlow, vacancyOnly.monthlyCashFlow - input.monthlyRent * 0.9 * 0.05);
  closeTo(withDefault.projection[0].cashFlow, withDefault.annualCashFlow);
  closeTo(withDefault.breakEvenRentPerSqm, vacancyOnly.breakEvenRentPerSqm / 0.95);

  const vacant = calculatePremiumInvestment({ ...input, vacancyPercent: 100, rentDefaultPercent: 5 });
  assert.equal(vacant.effectiveAnnualRent, 0);
});

test("a funding tranche replaces part of bank financing and contributes its own rate", () => {
  const funding = {
    name: "Förderdarlehen",
    amount: 100_000,
    interestPercent: 1,
    repaymentPercent: 2,
    fixedInterestYears: 1,
    followUpInterestPercent: 3,
  };
  const result = calculatePremiumInvestment({ ...paderbornInput, additionalLoans: [funding] });

  assert.equal(result.loanAmount, 969_000);
  assert.deepEqual(result.loans.map(loan => loan.amount), [869_000, 100_000]);
  closeTo(result.annualDebtService, 869_000 * 0.055 + 100_000 * 0.03);
  closeTo(result.monthlyCashFlow, (result.noiAnnual - result.annualDebtService) / 12);
  closeTo(result.projection[0].remainingDebt, 869_000 * 0.985 + 98_000);
  closeTo(result.projection[1].interest, 869_000 * 0.985 * 0.04 + 98_000 * 0.03);
  closeTo(result.projection[1].debtService, 869_000 * 0.055 + 98_000 * 0.05);

  const withExtraPayment = calculatePremiumInvestment({
    ...paderbornInput,
    specialRepaymentAnnual: 1_200,
    additionalLoans: [funding],
  });
  closeTo(withExtraPayment.loans[0].monthlyDebtServiceYearOne, 869_000 * 0.055 / 12 + 100);
  closeTo(withExtraPayment.loans[1].monthlyDebtServiceYearOne, 250);
  closeTo(withExtraPayment.loans.reduce((sum, loan) => sum + loan.monthlyDebtServiceYearOne, 0),
    withExtraPayment.annualDebtService / 12);
  closeTo(withExtraPayment.loans.reduce((sum, loan) => sum + loan.remainingDebtAtExit, 0),
    withExtraPayment.remainingDebtAtExit);

  const capped = calculatePremiumInvestment({
    ...paderbornInput,
    additionalLoans: [{ ...funding, amount: 1_000_000 }, funding],
  });
  assert.deepEqual(capped.loans.map(loan => loan.amount), [0, 969_000, 0]);
});

test("each loan pays interest only for its own grace period", () => {
  const result = calculatePremiumInvestment({
    ...paderbornInput,
    interestOnlyYears: 1,
    specialRepaymentAnnual: 1_200,
    additionalLoans: [{
      name: "Förderdarlehen",
      amount: 100_000,
      interestPercent: 1,
      repaymentPercent: 2,
      fixedInterestYears: 1,
      followUpInterestPercent: 3,
      interestOnlyYears: 2,
    }],
  });

  closeTo(result.loans[0].monthlyDebtServiceYearOne, 869_000 * 0.04 / 12);
  closeTo(result.loans[1].monthlyDebtServiceYearOne, 100_000 * 0.01 / 12);
  assert.equal(result.projection[0].repayment, 0);
  assert.equal(result.projection[0].remainingDebt, 969_000);
  closeTo(result.monthlyCashFlow, (result.noiAnnual - 869_000 * 0.04 - 1_000) / 12);
  closeTo(result.projection[1].repayment, 869_000 * 0.015 + 1_200);
  closeTo(result.projection[1].interest, 869_000 * 0.04 + 3_000);
  closeTo(result.projection[2].repayment,
    (869_000 * 0.055 - (869_000 * 0.985 - 1_200) * 0.04) + 1_200 + 2_000);
});

const paderbornTax = {
  structure: "private" as const,
  incomeTaxPercent: 42,
  churchTaxPercent: 0,
  buildingSharePercent: 80,
  yearBuilt: 1990,
};

test("without tax settings the after-tax figures equal the pre-tax figures", () => {
  const result = calculatePremiumInvestment(paderbornInput);

  assert.equal(result.taxApplied, false);
  assert.equal(result.annualTaxYearOne, 0);
  assert.equal(result.monthlyCashFlowAfterTax, result.monthlyCashFlow);
  assert.equal(result.cumulativeCashFlowAfterTax, result.cumulativeCashFlow);
  assert.ok(result.projection.every((year) => year.tax === 0 && year.depreciation === 0));
  assert.ok(result.projection.every((year) => year.cashFlowAfterTax === year.cashFlow));
});

test("private tax deducts costs, interest and depreciation on the building share", () => {
  const result = calculatePremiumInvestment({ ...paderbornInput, tax: paderbornTax });
  const [first] = result.projection;

  assert.equal(result.taxApplied, true);
  closeTo(result.depreciationBase, (969_000 + 82_365) * 0.8);
  closeTo(first.depreciation, (969_000 + 82_365) * 0.8 * 0.02);
  closeTo(first.taxableResult, 76_560 - 11_256 - 38_760 - first.depreciation);
  closeTo(first.tax, first.taxableResult * 0.42);
  closeTo(first.cashFlowAfterTax, 12_009 - first.tax);
  closeTo(result.monthlyCashFlowAfterTax, (12_009 - first.tax) / 12);
  closeTo(result.effectiveTaxRatePercent, 42);
  assert.equal(result.monthlyCashFlow, 1_000.75);
});

test("reserve contributions and land value are not deductible, renovation is depreciated", () => {
  const withReserve = calculatePremiumInvestment({
    ...paderbornInput,
    reserveMonthly: 500,
    renovationCosts: 50_000,
    tax: { ...paderbornTax, buildingSharePercent: 50 },
  });
  const [first] = withReserve.projection;

  closeTo(withReserve.depreciationBase, (969_000 + 82_365) * 0.5 + 50_000);
  closeTo(first.operatingCosts - 6_000, 11_256);
  closeTo(
    first.taxableResult,
    first.effectiveRent - 11_256 - first.interest - first.depreciation,
  );
});

test("a private loss lowers the tax bill while a company carries the loss forward", () => {
  const lossInput = { ...paderbornInput, interestPercent: 7, forecastYears: 25 };
  const privateResult = calculatePremiumInvestment({ ...lossInput, tax: paderbornTax });
  const companyResult = calculatePremiumInvestment({
    ...lossInput,
    tax: { ...paderbornTax, structure: "company", firstTaxYear: 2026 },
  });

  assert.ok(privateResult.projection[0].taxableResult < 0);
  assert.ok(privateResult.projection[0].tax < 0);
  assert.ok(privateResult.projection[0].cashFlowAfterTax > privateResult.projection[0].cashFlow);

  assert.equal(companyResult.projection[0].tax, 0);
  assert.ok(companyResult.projection.every((year) => year.tax >= 0));
  const firstTaxed = companyResult.projection.find((year) => year.tax > 0);
  assert.ok(firstTaxed, "expected the company to become taxable within the forecast");
  const lossesAndProfits = companyResult.projection
    .slice(0, firstTaxed.year)
    .reduce((sum, year) => sum + year.taxableResult, 0);
  const rate = corporateTaxPercent(2025 + firstTaxed.year) * 1.055 / 100;
  assert.ok(firstTaxed.year > 1);
  assert.ok(lossesAndProfits < firstTaxed.taxableResult);
  closeTo(firstTaxed.tax, lossesAndProfits * rate, 1e-6);
});

test("degressive depreciation shrinks every year and stays within the base", () => {
  const result = calculatePremiumInvestment({
    ...paderbornInput,
    forecastYears: 30,
    tax: { ...paderbornTax, depreciationMethod: "degressive" },
  });

  closeTo(result.projection[0].depreciation, result.depreciationBase * 0.05);
  closeTo(result.projection[1].depreciation, result.depreciationBase * 0.95 * 0.05);
  const total = result.projection.reduce((sum, year) => sum + year.depreciation, 0);
  assert.ok(total < result.depreciationBase);
});

// Einfaches Beispiel zum Nachrechnen von Hand:
// Kaufpreis 200.000 €, NRW: 6,5 % Grunderwerbsteuer + 2 % Notar = 17.000 € Nebenkosten
// → Gesamtinvestition 217.000 €, Eigenkapital 57.000 €, Darlehen 160.000 €.
// Miete 1.000 €/Monat ohne Kosten und Leerstand → 12.000 €/Jahr.
// Darlehen 4 % Zins + 2 % Tilgung → 9.600 €/Jahr, Cashflow vor Steuern 2.400 €/Jahr.
// AfA: 217.000 € × 80 % Gebäudeanteil × 2 % = 3.472 €/Jahr.
const simpleSaleInput = {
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
  forecastYears: 9,
};

test("a private sale after nine years is taxed on price gain plus deducted depreciation", () => {
  const result = calculatePremiumInvestment({ ...simpleSaleInput, tax: paderbornTax });

  // Verkaufspreis 200.000 × 1,02^9 = 239.018,51 €, Verkaufskosten 3 % = 7.170,56 €.
  const salePrice = 200_000 * 1.02 ** 9;
  const saleCosts = salePrice * 0.03;
  // Getilgt nach 9 Jahren: 3.200 × (1,04^9 − 1) / 0,04 = 33.864,94 € → Restschuld 126.135,06 €.
  const repaid = 3_200 * (1.04 ** 9 - 1) / 0.04;
  // Steuerlicher Restwert 217.000 − 9 × 3.472 = 185.752 € → Gewinn 46.095,96 € → 42 % = 19.360,30 €.
  const saleTax = (salePrice - saleCosts - (217_000 - 9 * 3_472)) * 0.42;
  closeTo(result.salePrice, 239_018.51, 0.01);
  closeTo(result.remainingDebtAtExit, 160_000 - repaid, 1e-6);
  closeTo(result.saleTax, saleTax, 1e-6);
  closeTo(result.saleTax, 19_360.30, 0.01);

  // Nettoerlös nach Steuer: 239.018,51 − 7.170,56 − 126.135,06 − 19.360,30 = 86.352,60 €.
  closeTo(result.netSaleProceedsAfterTax, result.netSaleProceeds - saleTax, 1e-6);
  closeTo(result.netSaleProceedsAfterTax, 86_352.60, 0.01);

  // Laufende Steuer: Zinsen gesamt 9 × 9.600 − 33.864,94 = 52.535,06 €;
  // steuerliches Ergebnis 108.000 − 52.535,06 − 31.248 = 24.216,94 € → 42 % = 10.171,12 €.
  // Überschüsse nach Steuern: 21.600 − 10.171,12 = 11.428,88 €.
  const runningTax = (9 * 12_000 - (9 * 9_600 - repaid) - 9 * 3_472) * 0.42;
  closeTo(result.cumulativeCashFlowAfterTax, 21_600 - runningTax, 1e-6);

  // Gesamtgewinn nach Steuer: 86.352,60 + 11.428,88 − 57.000 = 40.781,48 €.
  closeTo(result.totalProfitAfterTax, 40_781.48, 0.01);
  // Je Jahr auf das Eigenkapital: 40.781,48 / 57.000 / 9 = 7,95 %.
  closeTo(result.equityReturnPerYearPercent, 40_781.48 / 57_000 / 9 * 100, 1e-4);
  closeTo(result.equityReturnPerYearPercent, 7.95, 0.005);
});

test("after ten full years the private sale is tax-free, a company still pays", () => {
  const privateResult = calculatePremiumInvestment({ ...simpleSaleInput, forecastYears: 10, tax: paderbornTax });
  assert.equal(privateResult.saleTax, 0);
  assert.equal(privateResult.netSaleProceedsAfterTax, privateResult.netSaleProceeds);

  const companyResult = calculatePremiumInvestment({
    ...simpleSaleInput,
    forecastYears: 10,
    tax: { ...paderbornTax, structure: "company", firstTaxYear: 2026 },
  });
  // Verkauf im 10. Jahr = 2035: 10 % × 1,055 = 10,55 %. Die GmbH macht jedes Jahr Gewinn, kein Verlustvortrag.
  // Gewinn = 200.000 × 1,02^10 × 0,97 − (217.000 − 10 × 3.472) = 236.484,92 − 182.280 = 54.204,92 € → 5.718,62 €.
  const gain = 200_000 * 1.02 ** 10 * 0.97 - (217_000 - 10 * 3_472);
  closeTo(companyResult.saleTax, gain * 0.1055, 1e-6);
  closeTo(companyResult.saleTax, 5_718.62, 0.01);
});

test("without tax settings the sale figures equal the pre-tax figures", () => {
  const result = calculatePremiumInvestment(simpleSaleInput);

  assert.equal(result.saleTax, 0);
  assert.equal(result.netSaleProceedsAfterTax, result.netSaleProceeds);
  assert.equal(result.totalProfitAfterTax, result.totalProfit);
  // 70.312,90 € Gewinn / 57.000 € / 9 Jahre = 13,71 %.
  closeTo(result.equityReturnPerYearPercent, result.totalProfit / 57_000 / 9 * 100);
  closeTo(result.equityReturnPerYearPercent, 13.71, 0.005);
});

test("a sale below the tax book value creates no sale tax", () => {
  const result = calculatePremiumInvestment({
    ...simpleSaleInput,
    valueGrowthPercent: -5,
    forecastYears: 5,
    tax: paderbornTax,
  });

  // 200.000 × 0,95^5 = 154.756,19 € liegt unter dem Restwert 217.000 − 5 × 3.472 = 199.640 €.
  assert.equal(result.saleTax, 0);
  assert.equal(result.netSaleProceedsAfterTax, result.netSaleProceeds);
});

test("sale figures stay finite for a purchase price or equity of zero", () => {
  for (const override of [{ purchasePrice: 0 }, { monthlyRent: 0 }, { equityAmount: 0 }, { purchasePrice: 0, equityAmount: 0 }]) {
    const result = calculatePremiumInvestment({ ...simpleSaleInput, ...override, tax: paderbornTax });
    for (const value of [
      result.saleTax,
      result.netSaleProceedsAfterTax,
      result.totalProfitAfterTax,
      result.equityReturnPerYearPercent,
    ]) {
      assert.ok(Number.isFinite(value), `expected a finite value for ${JSON.stringify(override)}`);
    }
  }
  // Ohne Eigenkapital gibt es keine Eigenkapitalrendite.
  assert.equal(calculatePremiumInvestment({ ...simpleSaleInput, equityAmount: 0 }).equityReturnPerYearPercent, 0);
});

test("the debt schedule continues beyond the forecast with the same loan logic", () => {
  const schedule = calculatePremiumDebtSchedule(simpleSaleInput, 60);
  const result = calculatePremiumInvestment(simpleSaleInput);

  assert.equal(schedule.length, 60);
  // Jahr 1: Zins 160.000 × 4 % = 6.400 €, Tilgung 9.600 − 6.400 = 3.200 €.
  assert.equal(schedule[0].interest, 6_400);
  assert.equal(schedule[0].repayment, 3_200);
  assert.equal(schedule[0].remainingDebt, 156_800);
  result.projection.forEach((year, index) => {
    assert.equal(schedule[index].remainingDebt, year.remainingDebt);
    assert.equal(schedule[index].interest, year.interest);
  });
});
