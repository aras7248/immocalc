import type {
  PremiumSensitivityRow,
  PremiumSensitivityTable,
} from "@/domain/immocalc/sensitivity";

const currency = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const decimal = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const percent = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function signed(value: number, text: string): string {
  if (value > 0) return `+${text}`;
  return value < 0 ? `-${text}` : text;
}

function stepLabel(table: PremiumSensitivityTable, row: PremiumSensitivityRow): string {
  if (row.isBase) return "Basis";
  const amount = decimal.format(Math.abs(row.delta));
  return signed(row.delta, table.deltaUnit === "percent" ? `${amount} %` : `${amount} Punkte`);
}

function valueLabel(table: PremiumSensitivityTable, row: PremiumSensitivityRow): string {
  return table.valueUnit === "currency"
    ? currency.format(row.value)
    : `${decimal.format(row.value)} %`;
}

interface CellProps {
  text: string;
  delta: number;
  deltaText: string;
  /** Bei der Rate ist „mehr“ schlechter, bei allen anderen Kennzahlen besser. */
  higherIsBetter?: boolean;
  isBase: boolean;
}

function Cell({ text, delta, deltaText, higherIsBetter = true, isBase }: CellProps) {
  const changed = !isBase && Math.abs(delta) >= 0.005;
  const tone = !changed ? "" : (delta > 0) === higherIsBetter ? "positive" : "negative";
  return (
    <td>
      {text}
      {changed && (
        <small className={`premium-sensitivity__delta ${tone}`}>{signed(delta, deltaText)}</small>
      )}
    </td>
  );
}

export function PremiumSensitivity({ tables }: { tables: PremiumSensitivityTable[] }) {
  return (
    <div className="premium-sensitivity">
      {tables.map((table) => (
        <div className="premium-table-wrap" key={table.parameter}>
          <table className="premium-table">
            <caption>{table.label}</caption>
            <thead>
              <tr>
                <th scope="col">Änderung</th>
                <th scope="col">{table.label}</th>
                <th scope="col">Cashflow / Monat</th>
                <th scope="col">Rate / Monat</th>
                <th scope="col">Nettorendite</th>
                <th scope="col">IRR</th>
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr key={row.delta} className={row.isBase ? "is-base" : undefined}>
                  <th scope="row">{stepLabel(table, row)}</th>
                  <td>{valueLabel(table, row)}</td>
                  <Cell
                    text={currency.format(row.monthlyCashFlow)}
                    delta={row.monthlyCashFlowDelta}
                    deltaText={currency.format(Math.abs(row.monthlyCashFlowDelta))}
                    isBase={row.isBase}
                  />
                  <Cell
                    text={currency.format(row.monthlyRate)}
                    delta={row.monthlyRateDelta}
                    deltaText={currency.format(Math.abs(row.monthlyRateDelta))}
                    higherIsBetter={false}
                    isBase={row.isBase}
                  />
                  <Cell
                    text={`${percent.format(row.netRentalYieldPercent)} %`}
                    delta={row.netRentalYieldDelta}
                    deltaText={`${percent.format(Math.abs(row.netRentalYieldDelta))} Punkte`}
                    isBase={row.isBase}
                  />
                  <Cell
                    text={`${percent.format(row.irrPercent)} %`}
                    delta={row.irrDelta}
                    deltaText={`${percent.format(Math.abs(row.irrDelta))} Punkte`}
                    isBase={row.isBase}
                  />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
