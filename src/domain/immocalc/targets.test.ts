import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_TARGETS,
  assessTarget,
  normalizeTargets,
  overallStatus,
  targetScale,
} from "./targets.ts";

test("ordnet einen Wert über dem Ziel als grün ein", () => {
  // Ziel 5 %, Minimum 4 %; Wert 5,4 % → 0,4 Punkte über dem Ziel.
  const result = assessTarget("grossYield", 5.4, { target: 5, minimum: 4 });
  assert.equal(result.status, "good");
  assert.ok(Math.abs((result.gapToTarget ?? 0) - 0.4) < 1e-9);
});

test("genau das Ziel zählt als erreicht, genau das Minimum als gelb", () => {
  assert.equal(assessTarget("grossYield", 5, { target: 5, minimum: 4 }).status, "good");
  assert.equal(assessTarget("grossYield", 4, { target: 5, minimum: 4 }).status, "ok");
});

test("ordnet einen Wert unter dem Minimum als rot ein", () => {
  // Cashflow −50 € bei Minimum 0 € → rot, 150 € unter dem Ziel von 100 €.
  const result = assessTarget("cashFlowMonthly", -50, { target: 100, minimum: 0 });
  assert.equal(result.status, "bad");
  assert.equal(result.gapToTarget, -150);
});

test("nicht berechenbare Werte bleiben offen statt NaN", () => {
  for (const value of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY]) {
    const result = assessTarget("cashOnCash", value, { target: 6, minimum: 3 });
    assert.equal(result.status, "open");
    assert.equal(result.value, null);
    assert.equal(result.gapToTarget, null);
  }
});

test("Gesamturteil: rot schlägt alles, grün nur wenn alle Ziele erreicht sind", () => {
  const good = assessTarget("grossYield", 6, DEFAULT_TARGETS.grossYield);
  const ok = assessTarget("netYield", 3, DEFAULT_TARGETS.netYield);
  const bad = assessTarget("cashFlowMonthly", -10, DEFAULT_TARGETS.cashFlowMonthly);
  const open = assessTarget("cashOnCash", null, DEFAULT_TARGETS.cashOnCash);

  assert.equal(overallStatus([good, open]), "good");
  assert.equal(overallStatus([good, ok, open]), "ok");
  assert.equal(overallStatus([good, ok, bad]), "bad");
  assert.equal(overallStatus([open]), "open");
  assert.equal(overallStatus([]), "open");
});

test("bereinigt gespeicherte Ziele und hält das Minimum unter dem Ziel", () => {
  const targets = normalizeTargets({
    grossYield: { target: "6,5", minimum: 8 },
    netYield: { target: "abc" },
    cashFlowMonthly: null,
  });
  // „6,5“ wird als 6,5 gelesen; Minimum 8 wird auf das Ziel 6,5 begrenzt.
  assert.deepEqual(targets.grossYield, { target: 6.5, minimum: 6.5 });
  // Unlesbares Ziel → Standard 3,5 / 2,5.
  assert.deepEqual(targets.netYield, DEFAULT_TARGETS.netYield);
  assert.deepEqual(targets.cashFlowMonthly, DEFAULT_TARGETS.cashFlowMonthly);
  assert.deepEqual(targets.cashOnCash, DEFAULT_TARGETS.cashOnCash);
  assert.deepEqual(normalizeTargets(undefined), DEFAULT_TARGETS);
});

test("Messlatte: Minimum bei einem Drittel, Ziel bei zwei Dritteln, Wert dazwischen", () => {
  // Ziel 5, Minimum 4 → Spanne max(1; 1,25; 1) = 1,25 → Skala 2,75 … 6,25 (Breite 3,5).
  // Minimum: (4 − 2,75) / 3,5 = 35,71 %; Ziel: (5 − 2,75) / 3,5 = 64,29 %; Wert 4,5: 50 %.
  const scale = targetScale(assessTarget("grossYield", 4.5, { target: 5, minimum: 4 }));
  assert.ok(Math.abs(scale.minimumPosition - 35.714) < 0.01);
  assert.ok(Math.abs(scale.targetPosition - 64.286) < 0.01);
  assert.ok(Math.abs((scale.valuePosition ?? 0) - 50) < 0.01);
});

test("Messlatte: Ausreißer bleiben am Rand, offene Werte haben keine Position", () => {
  const range = { target: 100, minimum: 0 };
  assert.equal(targetScale(assessTarget("cashFlowMonthly", 5000, range)).valuePosition, 100);
  assert.equal(targetScale(assessTarget("cashFlowMonthly", -5000, range)).valuePosition, 0);
  assert.equal(targetScale(assessTarget("cashFlowMonthly", null, range)).valuePosition, null);
  // Ziel = Minimum = 0 darf nicht durch null teilen.
  const flat = targetScale(assessTarget("cashFlowMonthly", 0, { target: 0, minimum: 0 }));
  assert.equal(flat.valuePosition, 50);
});
