import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateSaleTax,
  PRIVATE_SALE_DEADLINE_NOTE,
  PRIVATE_SALE_TAX_FREE_AFTER_YEARS,
  corporateTaxPercent,
  depreciationForYear,
  effectiveTaxRatePercent,
  linearDepreciationPercent,
  normalizePremiumTax,
  taxableSaleGain,
  type PremiumTaxInput,
} from "./tax.ts";

function closeTo(actual: number, expected: number, epsilon = 1e-8): void {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} to be close to ${expected}`);
}

const privateTax: PremiumTaxInput = {
  structure: "private",
  incomeTaxPercent: 42,
  churchTaxPercent: 0,
  buildingSharePercent: 80,
  yearBuilt: 1990,
};

test("linear depreciation follows the completion year thresholds", () => {
  assert.equal(linearDepreciationPercent(1924), 2.5);
  assert.equal(linearDepreciationPercent(1925), 2);
  assert.equal(linearDepreciationPercent(2022), 2);
  assert.equal(linearDepreciationPercent(2023), 3);
  assert.equal(linearDepreciationPercent(0), 2);
  assert.equal(linearDepreciationPercent(Number.NaN), 2);
});

test("corporate tax falls by one point per year from 2028 down to ten percent", () => {
  assert.equal(corporateTaxPercent(), 15);
  assert.equal(corporateTaxPercent(2026), 15);
  assert.equal(corporateTaxPercent(2027), 15);
  assert.equal(corporateTaxPercent(2028), 14);
  assert.equal(corporateTaxPercent(2031), 11);
  assert.equal(corporateTaxPercent(2032), 10);
  assert.equal(corporateTaxPercent(2050), 10);
});

test("effective rate adds church tax and solidarity surcharge on top of the tax itself", () => {
  closeTo(effectiveTaxRatePercent(privateTax), 42);
  closeTo(effectiveTaxRatePercent({ ...privateTax, churchTaxPercent: 9 }), 42 * 1.09);
  closeTo(
    effectiveTaxRatePercent({ ...privateTax, churchTaxPercent: 9, includeSolidarity: true }),
    42 * 1.145,
  );
  closeTo(effectiveTaxRatePercent({ ...privateTax, structure: "company" }, 2026), 15.825);
  closeTo(effectiveTaxRatePercent({ ...privateTax, structure: "company" }, 2032), 10.55);
});

test("depreciation never exceeds the remaining book value", () => {
  assert.equal(depreciationForYear(privateTax, 200_000, 200_000), 4_000);
  assert.equal(depreciationForYear(privateTax, 200_000, 1_500), 1_500);
  assert.equal(depreciationForYear(privateTax, 200_000, 0), 0);
  assert.equal(depreciationForYear({ ...privateTax, depreciationPercent: 4 }, 200_000, 200_000), 8_000);
  assert.equal(depreciationForYear({ ...privateTax, depreciationMethod: "degressive" }, 200_000, 200_000), 10_000);
  assert.equal(depreciationForYear({ ...privateTax, depreciationMethod: "degressive" }, 200_000, 190_000), 9_500);
});

test("unusable saved tax settings switch the tax calculation off instead of guessing", () => {
  assert.equal(normalizePremiumTax(undefined), undefined);
  assert.equal(normalizePremiumTax("private"), undefined);
  assert.equal(normalizePremiumTax({ structure: "trust" }), undefined);
  assert.deepEqual(normalizePremiumTax({ structure: "private", incomeTaxPercent: 80, churchTaxPercent: -3 }), {
    structure: "private",
    incomeTaxPercent: 45,
    churchTaxPercent: 0,
    includeSolidarity: false,
    buildingSharePercent: 80,
    yearBuilt: 0,
    depreciationPercent: undefined,
    depreciationMethod: "linear",
    firstTaxYear: undefined,
  });
});

// Gemeinsames Beispiel für den Verkauf:
// Anschaffungskosten 217.000 € (200.000 € Kaufpreis + 17.000 € Nebenkosten),
// AfA 9 Jahre × 3.472 € = 31.248 € → steuerlicher Restwert 185.752 €.
// Verkauf für 300.000 €, Verkaufskosten 9.000 €:
// Gewinn = 300.000 − 9.000 − 185.752 = 105.248 €.
const sale = {
  salePrice: 300_000,
  saleCosts: 9_000,
  acquisitionCost: 217_000,
  accumulatedDepreciation: 31_248,
};

test("sale gain adds the deducted depreciation back onto the price difference", () => {
  assert.equal(taxableSaleGain(sale), 105_248);
  // Ohne AfA: 300.000 − 9.000 − 217.000 = 74.000 €.
  assert.equal(taxableSaleGain({ ...sale, accumulatedDepreciation: 0 }), 74_000);
  // AfA kann die Anschaffungskosten nicht übersteigen: Restwert 0, Gewinn 291.000 €.
  assert.equal(taxableSaleGain({ ...sale, accumulatedDepreciation: 999_999 }), 291_000);
});

test("a private sale is taxed within ten years and tax-free from ten full years on", () => {
  // 105.248 € × 42 % = 44.204,16 €.
  closeTo(calculateSaleTax({ ...sale, tax: privateTax, holdYears: 9 }), 44_204.16);
  closeTo(calculateSaleTax({ ...sale, tax: privateTax, holdYears: 1 }), 44_204.16);
  assert.equal(calculateSaleTax({ ...sale, tax: privateTax, holdYears: 10 }), 0);
  assert.equal(calculateSaleTax({ ...sale, tax: privateTax, holdYears: 25 }), 0);
  // Mit 9 % Kirchensteuer und Soli: 42 % × 1,145 = 48,09 % → 105.248 × 0,4809 = 50.613,7632 €.
  closeTo(
    calculateSaleTax({
      ...sale,
      tax: { ...privateTax, churchTaxPercent: 9, includeSolidarity: true },
      holdYears: 9,
    }),
    50_613.7632,
  );
});

test("a sale at a loss or without tax settings costs no tax", () => {
  // 150.000 − 9.000 − 185.752 = −44.752 € → Verlust, keine Steuer und keine Erstattung.
  assert.equal(calculateSaleTax({ ...sale, salePrice: 150_000, tax: privateTax, holdYears: 5 }), 0);
  assert.equal(
    calculateSaleTax({ ...sale, salePrice: 150_000, tax: { ...privateTax, structure: "company" }, holdYears: 5 }),
    0,
  );
  assert.equal(calculateSaleTax({ ...sale, holdYears: 5 }), 0);
  assert.equal(
    calculateSaleTax({
      tax: privateTax,
      holdYears: Number.NaN,
      salePrice: Number.NaN,
      saleCosts: Number.NaN,
      acquisitionCost: Number.NaN,
      accumulatedDepreciation: Number.NaN,
    }),
    0,
  );
});

test("private gains below the 1,000 euro exemption limit stay tax-free", () => {
  const small = { saleCosts: 0, acquisitionCost: 100_000, accumulatedDepreciation: 0, tax: privateTax, holdYears: 3 };
  // Gewinn 999 € liegt unter der Freigrenze; ab 1.000 € ist der ganze Gewinn steuerpflichtig: 1.000 × 42 % = 420 €.
  assert.equal(calculateSaleTax({ ...small, salePrice: 100_999 }), 0);
  closeTo(calculateSaleTax({ ...small, salePrice: 101_000 }), 420);
});

test("a company always pays tax on the sale, at the corporate rate of the sale year", () => {
  const company: PremiumTaxInput = { ...privateTax, structure: "company", firstTaxYear: 2026 };
  // Verkauf nach 1 Jahr = 2026: 15 % × 1,055 = 15,825 % → 105.248 × 0,15825 = 16.655,496 €.
  closeTo(calculateSaleTax({ ...sale, tax: company, holdYears: 1 }), 16_655.496);
  // Verkauf nach 9 Jahren = 2034: 10 % × 1,055 = 10,55 % → 105.248 × 0,1055 = 11.103,664 €.
  closeTo(calculateSaleTax({ ...sale, tax: company, holdYears: 9 }), 11_103.664);
  // Auch nach 20 Jahren (2045) steuerpflichtig, anders als privat.
  closeTo(calculateSaleTax({ ...sale, tax: company, holdYears: 20 }), 11_103.664);
  // Offener Verlustvortrag 5.248 € mindert den Gewinn auf 100.000 € → 10.550 €.
  closeTo(calculateSaleTax({ ...sale, tax: company, holdYears: 9, lossCarryForward: 5_248 }), 10_550);
  assert.equal(calculateSaleTax({ ...sale, tax: company, holdYears: 9, lossCarryForward: 500_000 }), 0);
  // Ohne Startjahr gilt der heutige Satz von 15 %.
  closeTo(calculateSaleTax({ ...sale, tax: { ...company, firstTaxYear: undefined }, holdYears: 9 }), 16_655.496);
});

test("Zehnjahresfrist: ein privater Verkauf nach genau 10 vollen Jahren ist steuerfrei (Entscheidung 20.12.2026)", () => {
  // Maßgeblich sind die Notarverträge; der Rechner setzt die Beurkundung nach Fristablauf voraus.
  assert.equal(PRIVATE_SALE_TAX_FREE_AFTER_YEARS, 10);
  assert.equal(calculateSaleTax({ ...sale, tax: privateTax, holdYears: 10 }), 0);
  // Knapp darunter bleibt es steuerpflichtig: 105.248 € × 42 % = 44.204,16 €.
  closeTo(calculateSaleTax({ ...sale, tax: privateTax, holdYears: 9.99 }), 44_204.16);
  assert.match(PRIVATE_SALE_DEADLINE_NOTE, /notariellen Kaufverträge/);
  assert.match(PRIVATE_SALE_DEADLINE_NOTE, /nach Ablauf der zehn Jahre beurkundet/);
  assert.match(PRIVATE_SALE_DEADLINE_NOTE, /§ 23 Abs\. 1 Nr\. 1 EStG/);
});
