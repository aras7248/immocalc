import { IconAdjustmentsHorizontal } from "@tabler/icons-react";
import type { ReactNode } from "react";

import {
  ICON_STROKE,
  InfoHint,
  Messlatte,
  StatusBadge,
  formatEuro,
  formatPercent,
} from "@/components/immocalc/ui";
import type { TargetAssessment, TargetMetric, TargetStatus } from "@/domain/immocalc/targets";

export interface StandardResultValues {
  hasRent: boolean;
  monthlyRent: number;
  cashFlowMonthly: number;
  cashFlowAnnual: number;
  totalInvestment: number;
  loan: number;
  equity: number;
  rateMonthly: number;
  purchaseFactor: number;
  pricePerSqm: number;
  rentPerSqm: number;
  interestMonthly: number;
  repaymentMonthly: number;
  operatingMonthly: number;
  noiMonthly: number;
  /** Anteile an der Miete in Prozent. */
  shares: { costs: number; interest: number; repayment: number; cashFlow: number };
  coverageGapMonthly: number;
  repaymentFromRentMonthly: number;
}

interface StandardResultPanelProps {
  values: StandardResultValues;
  assessments: Record<TargetMetric, TargetAssessment>;
  overall: TargetStatus;
  onEditTargets: () => void;
  reportButton: ReactNode;
}

const VERDICT: Record<TargetStatus, { title: string; text: string }> = {
  good: { title: "Passt zu deinen Zielen", text: "Alle berechenbaren Kennzahlen erreichen dein Ziel." },
  ok: { title: "Knapp – genauer hinsehen", text: "Mindestens eine Kennzahl liegt zwischen Minimum und Ziel." },
  bad: { title: "Unter deinem Minimum", text: "Mindestens eine Kennzahl liegt unter deinem Minimum." },
  open: { title: "Noch kein Urteil", text: "Trag Kaufpreis und Kaltmiete ein, dann rechnet ImmoCalc sofort mit." },
};

const HINTS: Record<TargetMetric, { label: string; title: string; text: string }> = {
  grossYield: {
    label: "Bruttorendite",
    title: "Brutto-Mietrendite",
    text: "Jahreskaltmiete geteilt durch den Kaufpreis. Schneller Vergleichswert ohne Nebenkosten.",
  },
  netYield: {
    label: "Nettorendite",
    title: "Netto-Mietrendite",
    text: "Jahreskaltmiete minus laufende Kosten, geteilt durch die Gesamtinvestition. Ohne Leerstand und Steuern.",
  },
  cashOnCash: {
    label: "Eigenkapitalrendite",
    title: "Cash-on-Cash-Rendite",
    text: "Jahres-Cashflow geteilt durch dein eingesetztes Eigenkapital. Ohne Eigenkapital nicht berechenbar.",
  },
  cashFlowMonthly: {
    label: "Cashflow / Monat",
    title: "Cashflow pro Monat",
    text: "Kaltmiete minus laufende, nicht umlagefähige Kosten und Bankrate (Zins + Tilgung).",
  },
};

const ORDER: TargetMetric[] = ["grossYield", "netYield", "cashOnCash", "cashFlowMonthly"];

export function StandardResultPanel({
  values,
  assessments,
  overall,
  onEditTargets,
  reportButton,
}: StandardResultPanelProps) {
  const verdict = VERDICT[overall];
  const cashTone = values.cashFlowMonthly > 0 ? "is-positive" : values.cashFlowMonthly < 0 ? "is-negative" : "";
  const format = (metric: TargetMetric) => (value: number) =>
    metric === "cashFlowMonthly" ? formatEuro(value, { sign: true, rounded: true }) : formatPercent(value);

  const segments = [
    { key: "costs", label: "Laufende Kosten", share: values.shares.costs },
    { key: "interest", label: "Zinsen", share: values.shares.interest },
    { key: "repayment", label: "Tilgung", share: values.shares.repayment },
    { key: "cashflow", label: "Cashflow", share: values.shares.cashFlow },
  ];

  const facts: { label: string; value: string; tone?: string }[] = [
    { label: "Gesamtinvestition", value: formatEuro(values.totalInvestment, { rounded: true }) },
    { label: "Darlehen", value: formatEuro(values.loan, { rounded: true }) },
    { label: "Bankrate / Monat", value: formatEuro(values.rateMonthly) },
    { label: "Kaufpreisfaktor", value: `${formatPercent(values.purchaseFactor).replace(" %", "")}-fach` },
    { label: "Kaufpreis / m²", value: formatEuro(values.pricePerSqm, { rounded: true }) },
    { label: "Miete / m²", value: formatEuro(values.rentPerSqm) },
    { label: "Zinsen / Monat", value: formatEuro(-values.interestMonthly), tone: "is-negative" },
    { label: "Tilgung / Monat", value: formatEuro(values.repaymentMonthly, { sign: true }), tone: "is-positive" },
    { label: "Laufende Kosten / Monat", value: formatEuro(-values.operatingMonthly) },
    { label: "Netto-Mietertrag / Monat", value: formatEuro(values.noiMonthly) },
  ];

  return (
    <aside className={`ic-result ic-result--${overall}`} aria-labelledby="result-title" id="ergebnis">
      <header className="ic-result__verdict">
        <div className="ic-result__verdict-top">
          <h2 id="result-title" className="ic-result__eyebrow">
            Ergebnis
          </h2>
          <StatusBadge status={overall} label={verdict.title} />
        </div>
        <p className="ic-result__headline" aria-live="polite">
          <span className={`ic-result__number ${cashTone}`}>
            {formatEuro(values.cashFlowMonthly, { sign: true })}
          </span>
          <span className="ic-result__unit">Cashflow pro Monat</span>
        </p>
        <p className="ic-result__text">{verdict.text}</p>
      </header>

      <section className="ic-result__section" aria-labelledby="result-targets-title">
        <div className="ic-result__section-head">
          <h3 id="result-targets-title">Gemessen an deinen Zielen</h3>
          <button type="button" className="ic-btn ic-btn--quiet" onClick={onEditTargets}>
            <IconAdjustmentsHorizontal size={16} stroke={ICON_STROKE} aria-hidden="true" />
            Ziele anpassen
          </button>
        </div>
        <div className="ic-result__scales">
          {ORDER.map((metric) => (
            <Messlatte
              key={metric}
              label={HINTS[metric].label}
              assessment={assessments[metric]}
              format={format(metric)}
              hint={<InfoHint title={HINTS[metric].title}>{HINTS[metric].text}</InfoHint>}
            />
          ))}
        </div>
      </section>

      <section className="ic-result__section" aria-labelledby="result-rent-title">
        <div className="ic-result__section-head">
          <h3 id="result-rent-title">Wohin die Miete fließt</h3>
          <span className="ic-result__aside">{formatEuro(values.monthlyRent, { rounded: true })} / Monat</span>
        </div>
        {values.hasRent ? (
          <>
            <div className="ic-rentbar" role="img" aria-label={segments.map((s) => `${s.label} ${Math.round(s.share)} Prozent`).join(", ")}>
              {segments.map((segment) =>
                segment.share > 0 ? (
                  <span
                    key={segment.key}
                    className={`ic-rentbar__segment ic-rentbar__segment--${segment.key}`}
                    style={{ flexGrow: segment.share }}
                  />
                ) : null,
              )}
            </div>
            <ul className="ic-rentbar__legend">
              {segments.map((segment) => (
                <li key={segment.key}>
                  <span className={`ic-rentbar__key ic-rentbar__segment--${segment.key}`} aria-hidden="true" />
                  <span>{segment.label}</span>
                  <strong>{Math.round(segment.share)} %</strong>
                </li>
              ))}
            </ul>
            {values.coverageGapMonthly > 0 && (
              <p className="ic-result__warning" role="status">
                Deckungslücke: Die Miete reicht nicht. Du legst {formatEuro(values.coverageGapMonthly)} im Monat dazu
                {values.repaymentFromRentMonthly < values.repaymentMonthly &&
                  `; von der Tilgung trägt die Miete ${formatEuro(values.repaymentFromRentMonthly)}`}
                .
              </p>
            )}
          </>
        ) : (
          <p className="ic-result__empty">Sobald eine Kaltmiete eingetragen ist, siehst du hier die Aufteilung.</p>
        )}
      </section>

      <section className="ic-result__section" aria-labelledby="result-facts-title">
        <div className="ic-result__section-head">
          <h3 id="result-facts-title">Kennzahlen</h3>
          {reportButton}
        </div>
        <dl className="ic-facts">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd className={fact.tone}>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </aside>
  );
}
