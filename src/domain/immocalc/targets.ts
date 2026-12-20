/**
 * Eigene Ziel- und Mindestwerte des Nutzers und ihre Einordnung als Ampel.
 *
 * Grün  = Wert erreicht das Ziel.
 * Gelb  = Wert liegt zwischen Minimum und Ziel.
 * Rot   = Wert liegt unter dem Minimum.
 * Offen = Wert ist (noch) nicht berechenbar, z. B. Eigenkapitalrendite ohne Eigenkapital.
 *
 * Reine Funktionen ohne Oberfläche; die Werte werden nur im Browser gespeichert.
 */

export type TargetMetric = "grossYield" | "netYield" | "cashOnCash" | "cashFlowMonthly";

export type TargetStatus = "good" | "ok" | "bad" | "open";

export interface TargetRange {
  /** Ab diesem Wert ist das Ziel erreicht. */
  target: number;
  /** Unter diesem Wert ist das Objekt für den Nutzer uninteressant. */
  minimum: number;
}

export type InvestmentTargets = Record<TargetMetric, TargetRange>;

export const TARGET_METRICS: TargetMetric[] = ["grossYield", "netYield", "cashOnCash", "cashFlowMonthly"];

/** Übliche Startwerte für Einsteiger; jederzeit vom Nutzer änderbar. */
export const DEFAULT_TARGETS: InvestmentTargets = {
  grossYield: { target: 5, minimum: 4 },
  netYield: { target: 3.5, minimum: 2.5 },
  cashOnCash: { target: 6, minimum: 3 },
  cashFlowMonthly: { target: 100, minimum: 0 },
};

export interface TargetAssessment {
  metric: TargetMetric;
  status: TargetStatus;
  value: number | null;
  target: number;
  minimum: number;
  /** Abstand zum Ziel (positiv = über dem Ziel); null, wenn nicht berechenbar. */
  gapToTarget: number | null;
}

function finite(value: unknown, fallback: number): number {
  const parsed = typeof value === "string" ? Number(value.trim().replace(",", ".")) : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Bereinigt gespeicherte oder eingetippte Zielwerte.
 * Fehlende oder kaputte Werte fallen auf den Standard zurück;
 * das Minimum liegt nie über dem Ziel.
 */
export function normalizeTargets(value: unknown): InvestmentTargets {
  const source = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const result = {} as InvestmentTargets;
  for (const metric of TARGET_METRICS) {
    const fallback = DEFAULT_TARGETS[metric];
    const entry = (source[metric] && typeof source[metric] === "object" ? source[metric] : {}) as Record<
      string,
      unknown
    >;
    const target = finite(entry.target, fallback.target);
    const minimum = Math.min(finite(entry.minimum, fallback.minimum), target);
    result[metric] = { target, minimum };
  }
  return result;
}

/** Ordnet einen einzelnen Wert ein. `null`/nicht endlich = offen. */
export function assessTarget(
  metric: TargetMetric,
  value: number | null | undefined,
  range: TargetRange,
): TargetAssessment {
  const usable = typeof value === "number" && Number.isFinite(value);
  if (!usable) {
    return { metric, status: "open", value: null, target: range.target, minimum: range.minimum, gapToTarget: null };
  }
  const status: TargetStatus = value >= range.target ? "good" : value >= range.minimum ? "ok" : "bad";
  return {
    metric,
    status,
    value,
    target: range.target,
    minimum: range.minimum,
    gapToTarget: value - range.target,
  };
}

/**
 * Gesamturteil: Rot, sobald ein Wert unter dem Minimum liegt; Grün nur,
 * wenn alle berechenbaren Werte das Ziel erreichen; sonst Gelb.
 * Ohne einen einzigen berechenbaren Wert bleibt das Urteil offen.
 */
export function overallStatus(assessments: TargetAssessment[]): TargetStatus {
  const rated = assessments.filter((entry) => entry.status !== "open");
  if (rated.length === 0) return "open";
  if (rated.some((entry) => entry.status === "bad")) return "bad";
  return rated.every((entry) => entry.status === "good") ? "good" : "ok";
}

export interface TargetScale {
  /** Position 0–100 auf der Messlatte. */
  valuePosition: number | null;
  targetPosition: number;
  minimumPosition: number;
  scaleMin: number;
  scaleMax: number;
}

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value));
}

/**
 * Rechnet Wert, Minimum und Ziel in Positionen (0–100 %) auf der Messlatte um.
 * Die Skala reicht von etwas unter dem Minimum bis etwas über dem Ziel,
 * damit beide Marken immer sichtbar sind; Ausreißer bleiben am Rand stehen.
 */
export function targetScale(assessment: TargetAssessment): TargetScale {
  const span = Math.max(assessment.target - assessment.minimum, Math.abs(assessment.target) * 0.25, 1);
  const scaleMin = assessment.minimum - span;
  const scaleMax = assessment.target + span;
  const range = scaleMax - scaleMin;
  const position = (value: number) => clampPercent(((value - scaleMin) / range) * 100);
  return {
    valuePosition: assessment.value === null ? null : position(assessment.value),
    targetPosition: position(assessment.target),
    minimumPosition: position(assessment.minimum),
    scaleMin,
    scaleMax,
  };
}
