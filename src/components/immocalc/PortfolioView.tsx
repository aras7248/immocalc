import { IconCopy, IconFolderOpen, IconPlus, IconTrash } from "@tabler/icons-react";

import { ICON_STROKE, ScrollFade, formatEuro, formatPercent } from "@/components/immocalc/ui";
import { summarizePortfolio } from "@/domain/immocalc/portfolio";

export interface PortfolioObject {
  id: string;
  name: string;
  date: string;
  purchasePrice: number;
  totalInvestment: number;
  loan: number;
  annualRent: number;
  cashFlowMonthly: number;
  netOperatingIncomeAnnual: number;
  grossYieldPercent: number;
}

interface PortfolioViewProps {
  objects: PortfolioObject[];
  onLoad: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
}

/** Portfolio: alle gespeicherten Objekte mit Summen auf einen Blick. */
export function PortfolioView({ objects, onLoad, onDuplicate, onDelete, onNew }: PortfolioViewProps) {
  const summary = summarizePortfolio(objects);
  return (
    <section className="ic-portfolio" id="portfolio-panel" aria-labelledby="portfolio-title">
      <header className="ic-portfolio__head">
        <div>
          <h2 id="portfolio-title">Portfolio</h2>
          <p>{objects.length === 1 ? "1 gespeichertes Objekt" : `${objects.length} gespeicherte Objekte`}</p>
        </div>
        <button type="button" className="ic-btn ic-btn--primary" onClick={onNew}>
          <IconPlus size={18} stroke={ICON_STROKE} aria-hidden="true" />
          Neue Kalkulation
        </button>
      </header>

      {objects.length === 0 ? (
        <div className="ic-empty">
          <IconFolderOpen size={32} stroke={1.5} aria-hidden="true" />
          <h3>Noch nichts gespeichert</h3>
          <p>Rechne ein Objekt durch und speichere es. Hier siehst du dann alle Objekte mit ihren Summen.</p>
        </div>
      ) : (
        <>
        <dl className="ic-kpis">
          <div className="ic-kpi">
            <dt>Kaufpreise gesamt</dt>
            <dd>{formatEuro(summary.purchasePriceTotal, { rounded: true })}</dd>
            <small>Investition inkl. Nebenkosten {formatEuro(summary.totalInvestmentTotal, { rounded: true })}</small>
          </div>
          <div className="ic-kpi">
            <dt>Cashflow / Monat</dt>
            <dd className={summary.monthlyCashFlowTotal < 0 ? "is-negative" : summary.monthlyCashFlowTotal > 0 ? "is-positive" : undefined}>
              {formatEuro(summary.monthlyCashFlowTotal, { sign: true, rounded: true })}
            </dd>
            <small>Mieten {formatEuro(summary.annualRentTotal, { rounded: true })} im Jahr</small>
          </div>
          <div className="ic-kpi">
            <dt>Rendite im Schnitt</dt>
            <dd>{formatPercent(summary.averageGrossYieldPercent)}</dd>
            <small>brutto, netto {formatPercent(summary.averageNetYieldPercent)}</small>
          </div>
          <div className="ic-kpi">
            <dt>Darlehen gesamt</dt>
            <dd>{formatEuro(summary.loanTotal, { rounded: true })}</dd>
            <small>Eigenkapital {formatEuro(summary.equityTotal, { rounded: true })} · Beleihung {formatPercent(summary.loanToValuePercent)}</small>
          </div>
        </dl>
        <ScrollFade className="ic-table-wrap">
          <table className="ic-table">
            <caption className="sr-only">Gespeicherte Objekte</caption>
            <thead>
              <tr>
                <th scope="col">Objekt</th>
                <th scope="col" className="is-number">Kaufpreis</th>
                <th scope="col" className="is-number">Miete / Jahr</th>
                <th scope="col" className="is-number">Bruttorendite</th>
                <th scope="col" className="is-number">Cashflow / Monat</th>
                <th scope="col"><span className="sr-only">Aktionen</span></th>
              </tr>
            </thead>
            <tbody>
              {objects.map((object) => (
                <tr key={object.id}>
                  <th scope="row">
                    <button type="button" className="ic-table__link" onClick={() => onLoad(object.id)}>
                      {object.name}
                    </button>
                    <small>{object.date}</small>
                  </th>
                  <td className="is-number">{formatEuro(object.purchasePrice, { rounded: true })}</td>
                  <td className="is-number">{formatEuro(object.annualRent, { rounded: true })}</td>
                  <td className="is-number">{object.annualRent > 0 ? formatPercent(object.grossYieldPercent) : "–"}</td>
                  <td className={`is-number ${object.cashFlowMonthly < 0 ? "is-negative" : object.cashFlowMonthly > 0 ? "is-positive" : ""}`}>
                    {formatEuro(object.cashFlowMonthly, { sign: true, rounded: true })}
                  </td>
                  <td className="ic-table__actions">
                    <button type="button" className="ic-btn ic-btn--ghost ic-btn--icon" onClick={() => onDuplicate(object.id)} aria-label={`${object.name} kopieren`} title="Als Kopie öffnen">
                      <IconCopy size={18} stroke={ICON_STROKE} aria-hidden="true" />
                    </button>
                    <button type="button" className="ic-btn ic-btn--ghost ic-btn--icon ic-btn--danger" onClick={() => onDelete(object.id)} aria-label={`${object.name} löschen`} title="Löschen">
                      <IconTrash size={18} stroke={ICON_STROKE} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Summe</th>
                <td className="is-number">{formatEuro(summary.purchasePriceTotal, { rounded: true })}</td>
                <td className="is-number">{formatEuro(summary.annualRentTotal, { rounded: true })}</td>
                <td className="is-number">{formatPercent(summary.averageGrossYieldPercent)}</td>
                <td className="is-number">{formatEuro(summary.monthlyCashFlowTotal, { sign: true, rounded: true })}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </ScrollFade>
        <p className="ic-portfolio__note">Gerechnet mit den Werten der Kalkulation je Objekt, vor Steuern. Die Durchschnittsrendite ist nach Kaufpreis gewichtet.</p>
        </>
      )}
    </section>
  );
}
