"use client";

import { IconAlertTriangle, IconCircleCheck, IconInfoCircle, IconPlus, IconTrash } from "@tabler/icons-react";
import { useState } from "react";

import { ICON_STROKE, ScrollFade, StatusBadge, formatEuro, formatPercent } from "@/components/immocalc/ui";
import {
  MAX_PREMIUM_VARIANTS,
  PREMIUM_VARIANT_METRICS,
  compareVariants,
  type PremiumVariant,
  type PremiumVariantField,
} from "@/domain/immocalc/customScenarios";
import type { FinancingSummary } from "@/domain/immocalc/financingSummary";
import type { PremiumInvestmentInput } from "@/domain/immocalc/premium";
import type { PremiumSaleScenario } from "@/domain/immocalc/saleScenarios";
import { PRIVATE_SALE_DEADLINE_NOTE } from "@/domain/immocalc/tax";

const decimal = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ─── Verkauf nach 10 / 15 / 20 Jahren ──────────────────── */

export function PremiumSaleScenarios({
  scenarios,
  taxApplied,
  isCompany,
}: {
  scenarios: PremiumSaleScenario[];
  taxApplied: boolean;
  isCompany: boolean;
}) {
  if (scenarios.length === 0) return null;
  const best = scenarios.reduce((a, b) => (b.equityReturnPerYearPercent > a.equityReturnPerYearPercent ? b : a));

  return (
    <section className="premium-module-card premium-module-card--wide ic-plus" aria-labelledby="sale-scenarios-title">
      <div className="premium-module-card__heading">
        <div>
          <span>Verkauf</span>
          <h3 id="sale-scenarios-title">Was bleibt beim Verkauf?</h3>
        </div>
      </div>
      <p className="premium-module-card__lead">
        Drei Haltedauern im Vergleich: Verkaufspreis, Restschuld, Steuer und was am Ende auf dem Konto bleibt.
      </p>
      {!isCompany && (
        <p className="ic-note" role="note">
          <IconAlertTriangle size={18} stroke={ICON_STROKE} aria-hidden="true" />
          <span>{PRIVATE_SALE_DEADLINE_NOTE}</span>
        </p>
      )}
      <ScrollFade className="ic-table-wrap">
        <table className="ic-table ic-table--compact">
          <caption className="sr-only">Verkaufsszenarien nach Haltedauer</caption>
          <thead>
            <tr>
              <th scope="col">Verkauf nach</th>
              <th scope="col" className="is-number">Verkaufspreis</th>
              <th scope="col" className="is-number">Restschuld</th>
              <th scope="col" className="is-number">Verkaufskosten</th>
              <th scope="col" className="is-number">Steuer</th>
              <th scope="col" className="is-number">Erlös nach Steuer</th>
              <th scope="col" className="is-number">Gesamtgewinn</th>
              <th scope="col" className="is-number">Rendite / Jahr</th>
            </tr>
          </thead>
          <tbody>
            {scenarios.map((scenario) => (
              <tr key={scenario.holdYears}>
                <th scope="row">
                  {scenario.holdYears} Jahren
                  {scenarios.length > 1 && scenario === best && best.equityReturnPerYearPercent > 0 && (
                    <small className="ic-table__mark">
                      <IconCircleCheck size={13} stroke={2} aria-hidden="true" /> beste Rendite
                    </small>
                  )}
                </th>
                <td className="is-number">{formatEuro(scenario.salePrice, { rounded: true })}</td>
                <td className="is-number">{formatEuro(-scenario.remainingDebt, { rounded: true })}</td>
                <td className="is-number">{formatEuro(-scenario.saleCosts, { rounded: true })}</td>
                <td className="is-number">
                  {!taxApplied ? "–" : scenario.saleTaxDue ? formatEuro(-scenario.saleTax, { rounded: true }) : "steuerfrei"}
                </td>
                <td className="is-number">{formatEuro(scenario.netSaleProceedsAfterTax, { rounded: true })}</td>
                <td className={`is-number ${scenario.totalProfitAfterTax < 0 ? "is-negative" : "is-positive"}`}>
                  {formatEuro(scenario.totalProfitAfterTax, { sign: true, rounded: true })}
                </td>
                <td className="is-number">{scenario.equityReturnPerYearPercent === 0 && scenario.totalProfitAfterTax !== 0 ? "–" : formatPercent(scenario.equityReturnPerYearPercent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollFade>
      <p className="premium-module-card__disclaimer">
        <IconInfoCircle size={14} stroke={ICON_STROKE} aria-hidden="true" />{" "}
        {!taxApplied
          ? "Ohne Steuerangaben gerechnet. Trage unten deine Steuerdaten ein, dann erscheint die Steuer beim Verkauf."
          : isCompany
            ? "Bei einer GmbH ist der Verkaufsgewinn immer steuerpflichtig. Gewerbesteuer ist nicht berücksichtigt."
            : "Privatkauf: Steuer nur bei Verkauf innerhalb der Zehnjahresfrist."}{" "}
        Rendite pro Jahr = Gesamtgewinn nach Steuer geteilt durch Eigenkapital und Jahre, ohne Zinseszins; ohne
        eingesetztes Eigenkapital lässt sie sich nicht berechnen.
        Modellrechnung, keine Steuerberatung.
      </p>
    </section>
  );
}

/* ─── Finanzierungsverlauf ──────────────────────────────── */

const CHART = { width: 640, height: 220, left: 8, right: 8, top: 16, bottom: 28 };

export function PremiumFinancingChart({
  summary,
  forecastYears,
}: {
  summary: FinancingSummary;
  forecastYears: number;
}) {
  const series = summary.seriesUntilDebtFree;
  const start = series.length > 0 ? series[0].remainingDebt + series[0].repayment : 0;
  if (series.length === 0 || start <= 0) {
    return (
      <section className="premium-module-card premium-module-card--wide ic-plus">
        <div className="premium-module-card__heading">
          <div>
            <span>Verlauf</span>
            <h3>Finanzierungsverlauf</h3>
          </div>
        </div>
        <p className="premium-module-card__lead">Kein Darlehen angesetzt – das Objekt ist von Anfang an schuldenfrei.</p>
      </section>
    );
  }

  const years = series.length;
  const innerW = CHART.width - CHART.left - CHART.right;
  const innerH = CHART.height - CHART.top - CHART.bottom;
  const x = (year: number) => CHART.left + (year / years) * innerW;
  const y = (value: number) => CHART.top + (1 - value / start) * innerH;
  const points = [{ year: 0, value: start }, ...series.map((entry) => ({ year: entry.year, value: entry.remainingDebt }))];
  const line = points.map((point, index) => `${index === 0 ? "M" : "L"}${x(point.year).toFixed(1)} ${y(point.value).toFixed(1)}`).join(" ");
  const area = `${line} L${x(years).toFixed(1)} ${y(0).toFixed(1)} L${x(0).toFixed(1)} ${y(0).toFixed(1)} Z`;
  const forecastPoint = points.find((point) => point.year === forecastYears);
  const tickStep = years <= 12 ? 2 : years <= 30 ? 5 : 10;
  const ticks = Array.from({ length: Math.floor(years / tickStep) + 1 }, (_, index) => index * tickStep);
  const debtFreeText =
    summary.debtFreeYear === null
      ? "nicht innerhalb von 80 Jahren"
      : `in ${summary.debtFreeYear} Jahren`;
  const description = `Restschuld von ${formatEuro(start, { rounded: true })} zu Beginn. Schuldenfrei ${debtFreeText}.`;

  return (
    <section className="premium-module-card premium-module-card--wide ic-plus" aria-labelledby="financing-chart-title">
      <div className="premium-module-card__heading">
        <div>
          <span>Verlauf</span>
          <h3 id="financing-chart-title">Finanzierungsverlauf</h3>
        </div>
        <StatusBadge
          status={summary.debtFreeYear === null ? "bad" : "good"}
          label={`Schuldenfrei ${debtFreeText}`}
        />
      </div>

      <dl className="ic-kpis ic-kpis--inline">
        <div className="ic-kpi">
          <dt>Schuldenfrei</dt>
          <dd>{summary.debtFreeYear === null ? "–" : `${summary.debtFreeYear} Jahre`}</dd>
          <small>{summary.debtFreeBeyondForecast ? "liegt nach dem Prognosezeitraum" : "innerhalb des Prognosezeitraums"}</small>
        </div>
        <div className="ic-kpi">
          <dt>Zinsen bis schuldenfrei</dt>
          <dd>{summary.totalInterestUntilDebtFree === null ? "–" : formatEuro(summary.totalInterestUntilDebtFree, { rounded: true })}</dd>
          <small>Summe aller Zinszahlungen</small>
        </div>
        <div className="ic-kpi">
          <dt>Restschuld nach {forecastYears} Jahren</dt>
          <dd>{forecastPoint ? formatEuro(forecastPoint.value, { rounded: true }) : "–"}</dd>
          <small>Ende des Prognosezeitraums</small>
        </div>
        <div className="ic-kpi">
          <dt>Eigenkapital / Darlehen</dt>
          <dd>{decimal.format(summary.equitySharePercent)} % / {decimal.format(summary.loanSharePercent)} %</dd>
          <span className="ic-split" aria-hidden="true">
            <span style={{ flexGrow: Math.max(summary.equitySharePercent, 0.5) }} />
            <span style={{ flexGrow: Math.max(summary.loanSharePercent, 0.5) }} />
          </span>
        </div>
      </dl>

      <figure className="ic-chart">
        <div className="ic-chart__plot">
        <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img" aria-label={description} preserveAspectRatio="none">
          {[0, 0.5, 1].map((share) => (
            <line key={share} className="ic-chart__grid" x1={CHART.left} x2={CHART.width - CHART.right} y1={y(start * share)} y2={y(start * share)} />
          ))}
          <path className="ic-chart__area" d={area} />
          <path className="ic-chart__line" d={line} />
          {forecastPoint && forecastYears < years && (
            <>
              <line className="ic-chart__marker" x1={x(forecastYears)} x2={x(forecastYears)} y1={CHART.top} y2={y(0)} />
            </>
          )}
        </svg>
        {forecastPoint && forecastYears < years && (
          <span
            className="ic-chart__dot"
            aria-hidden="true"
            style={{ left: `${(x(forecastYears) / CHART.width) * 100}%`, top: `${(y(forecastPoint.value) / CHART.height) * 100}%` }}
          />
        )}
        </div>
        <div className="ic-chart__ticks" aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} style={{ left: `${(x(tick) / CHART.width) * 100}%` }} data-first={tick === 0 || undefined}>
              {tick === 0 ? "Start" : `${tick} J.`}
            </span>
          ))}
        </div>
        <figcaption>
          Restschuld über die Jahre, beginnend bei {formatEuro(start, { rounded: true })}.
          {forecastPoint && forecastYears < years ? ` Die senkrechte Linie markiert das Ende deines Prognosezeitraums (${forecastYears} Jahre).` : ""}
          {" "}Die Zahlen je Jahr stehen in der Tabelle darunter.
        </figcaption>
      </figure>
    </section>
  );
}

/* ─── Variantenvergleich ────────────────────────────────── */

const VARIANT_FIELDS: Array<{ field: PremiumVariantField; label: string; unit: string }> = [
  { field: "purchasePrice", label: "Kaufpreis", unit: "€" },
  { field: "monthlyRent", label: "Kaltmiete / Monat", unit: "€" },
  { field: "interestPercent", label: "Zins", unit: "%" },
  { field: "repaymentPercent", label: "Tilgung", unit: "%" },
  { field: "equityAmount", label: "Eigenkapital", unit: "€" },
];

type VariantDraft = Partial<Record<PremiumVariantField, string>>;

function parseDraft(value: string | undefined): number | undefined {
  if (!value || !value.trim()) return undefined;
  const number = Number(value.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

function formatMetric(value: number, unit: "currency" | "percent" | "factor"): string {
  if (unit === "currency") return formatEuro(value, { rounded: true });
  if (unit === "percent") return formatPercent(value);
  return decimal.format(value);
}

export function PremiumVariantCompare({ base }: { base: PremiumInvestmentInput }) {
  const [drafts, setDrafts] = useState<VariantDraft[]>([{}]);

  const variants: PremiumVariant[] = drafts.map((draft) => {
    const variant: PremiumVariant = {};
    for (const { field } of VARIANT_FIELDS) {
      const parsed = parseDraft(draft[field]);
      if (parsed !== undefined) variant[field] = parsed;
    }
    return variant;
  });
  const columns = compareVariants(base, variants);

  const update = (index: number, field: PremiumVariantField, value: string) =>
    setDrafts((current) => current.map((draft, position) => (position === index ? { ...draft, [field]: value } : draft)));

  return (
    <div className="premium-module-card premium-module-card--wide ic-plus">
      <div className="premium-module-card__heading">
        <div>
          <span>Vergleich</span>
          <h3>Eigene Varianten</h3>
        </div>
        {drafts.length < MAX_PREMIUM_VARIANTS && (
          <button type="button" className="ic-btn ic-btn--secondary" onClick={() => setDrafts((current) => [...current, {}])}>
            <IconPlus size={16} stroke={ICON_STROKE} aria-hidden="true" />
            Variante hinzufügen
          </button>
        )}
      </div>
      <p className="premium-module-card__lead">
        Ändere bis zu fünf Werte je Variante, zum Beispiel einen verhandelten Kaufpreis oder mehr Eigenkapital.
        Leere Felder übernehmen den Wert der Basis.
      </p>

      <div className="ic-variants">
        {drafts.map((draft, index) => (
          <fieldset className="ic-variants__set" key={index}>
            <legend>
              Variante {index + 1}
              {drafts.length > 1 && (
                <button
                  type="button"
                  className="ic-btn ic-btn--ghost ic-btn--icon ic-btn--danger"
                  aria-label={`Variante ${index + 1} entfernen`}
                  onClick={() => setDrafts((current) => current.filter((_, position) => position !== index))}
                >
                  <IconTrash size={16} stroke={ICON_STROKE} aria-hidden="true" />
                </button>
              )}
            </legend>
            {VARIANT_FIELDS.map(({ field, label, unit }) => (
              <div className="ic-field ic-field--optional" key={field}>
                <label className="ic-field__label" htmlFor={`variant-${index}-${field}`}>{label}</label>
                <div className="ic-field__control">
                  <input
                    id={`variant-${index}-${field}`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={draft[field] ?? ""}
                    placeholder={decimal.format(Number(base[field]) || 0)}
                    onChange={(event) => update(index, field, event.target.value)}
                  />
                  <span className="ic-field__suffix" aria-hidden="true">{unit}</span>
                </div>
              </div>
            ))}
          </fieldset>
        ))}
      </div>

      <ScrollFade className="ic-table-wrap">
        <table className="ic-table ic-table--compact">
          <caption className="sr-only">Vergleich der Varianten mit der Basis</caption>
          <thead>
            <tr>
              <th scope="col">Kennzahl</th>
              {columns.map((column) => (
                <th scope="col" className="is-number" key={column.id}>{column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PREMIUM_VARIANT_METRICS.map(({ metric, label, unit }) => (
              <tr key={metric}>
                <th scope="row">{label}</th>
                {columns.map((column) => {
                  const cell = column.metrics[metric];
                  return (
                    <td className={`is-number${cell.mark === "best" ? " is-best" : ""}`} key={column.id}>
                      {formatMetric(cell.value, unit)}
                      {cell.mark === "best" && (
                        <small className="ic-table__mark">
                          <IconCircleCheck size={13} stroke={2} aria-hidden="true" /> bester Wert
                        </small>
                      )}
                      {cell.mark === "worst" && <small className="ic-table__mark ic-table__mark--muted">schwächster Wert</small>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollFade>
      <p className="premium-module-card__disclaimer">
        Der Zins der Variante wirkt auf das Hauptdarlehen. Varianten werden nicht mit dem Objekt gespeichert.
      </p>
    </div>
  );
}
