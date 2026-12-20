import assert from "node:assert/strict";
import test from "node:test";

import { nextCopyName } from "./objectCopy.ts";

test("hängt beim ersten Kopieren „(Kopie)“ an", () => {
  assert.equal(nextCopyName("Musterstraße 1", ["Musterstraße 1"]), "Musterstraße 1 (Kopie)");
});

test("zählt weiter, wenn es schon Kopien gibt", () => {
  const names = ["Musterstraße 1", "Musterstraße 1 (Kopie)", "Musterstraße 1 (Kopie 2)"];
  assert.equal(nextCopyName("Musterstraße 1", names), "Musterstraße 1 (Kopie 3)");
});

test("verschachtelt keine Kopien von Kopien", () => {
  const names = ["Haus", "Haus (Kopie)"];
  assert.equal(nextCopyName("Haus (Kopie)", names), "Haus (Kopie 2)");
  assert.equal(nextCopyName("Haus (Kopie 2)", ["Haus (Kopie 2)"]), "Haus (Kopie)");
});

test("leerer Name bekommt einen Platzhalter", () => {
  assert.equal(nextCopyName("   ", []), "Unbenanntes Objekt (Kopie)");
});
