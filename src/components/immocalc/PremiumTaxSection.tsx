import { PremiumInput, PremiumSelect } from "@/components/immocalc/PremiumFields";
import type { PremiumInvestmentResult } from "@/domain/immocalc/premium";
import {
  DEFAULT_BUILDING_SHARE_PERCENT,
  linearDepreciationPercent,
  type DepreciationMethod,
  type PremiumTaxInput,
  type TaxStructure,
} from "@/domain/immocalc/tax";

export interface PremiumTaxFormState {
  structure: "none" | TaxStructure;
  incomeTaxPercent: string;
  churchTaxPercent: "0" | "8" | "9";
  includeSolidarity: "no" | "yes";
  buildingSharePercent: string;
  depreciationMethod: DepreciationMethod;
  /** Leer = Satz nach Baujahr. */
  depreciationPercent: string;
}

const currency = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const percent = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 3 });

function toNumber(value: string): number {
  const parsed = Number(value.trim().replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function createTaxForm(tax?: PremiumTaxInput): PremiumTaxFormState {
  const church = tax?.churchTaxPercent;
  return {
    structure: tax?.structure ?? "none",
    incomeTaxPercent: String(tax?.incomeTaxPercent ?? 35),
    churchTaxPercent: church === 8 || church === 9 ? (String(church) as "8" | "9") : "0",
    includeSolidarity: tax?.includeSolidarity ? "yes" : "no",
    buildingSharePercent: String(tax?.buildingSharePercent ?? DEFAULT_BUILDING_SHARE_PERCENT),
    depreciationMethod: tax?.depreciationMethod ?? "linear",
    depreciationPercent: tax?.depreciationPercent ? String(tax.depreciationPercent) : "",
  };
}

export function buildPremiumTax(
  form: PremiumTaxFormState,
  yearBuilt: number,
  firstTaxYear: number,
): PremiumTaxInput | undefined {
  if (form.structure === "none") return undefined;
  const override = toNumber(form.depreciationPercent);
  return {
    structure: form.structure,
    incomeTaxPercent: toNumber(form.incomeTaxPercent),
    churchTaxPercent: Number(form.churchTaxPercent),
    includeSolidarity: form.includeSolidarity === "yes",
    buildingSharePercent: toNumber(form.buildingSharePercent),
    yearBuilt,
    depreciationPercent: override > 0 ? override : undefined,
    depreciationMethod: form.depreciationMethod,
    firstTaxYear,
  };
}

interface PremiumTaxSectionProps {
  form: PremiumTaxFormState;
  yearBuilt: number;
  result: PremiumInvestmentResult;
  onChange: (form: PremiumTaxFormState) => void;
}

export function PremiumTaxSection({ form, yearBuilt, result, onChange }: PremiumTaxSectionProps) {
  const set = <K extends keyof PremiumTaxFormState>(key: K, value: PremiumTaxFormState[K]) =>
    onChange({ ...form, [key]: value });
  const active = form.structure !== "none";
  const [first] = result.projection;
  const automaticRate = linearDepreciationPercent(yearBuilt);
  const tone = (value: number) => (value >= 0 ? "positive" : "negative");

  return (
    <>
      <div className="premium-analysis__columns">
        <section className="premium-module-card">
          <div className="premium-module-card__heading">
            <div>
              <span>Steuer</span>
              <h3>Steuern und Abschreibung</h3>
            </div>
          </div>
          <div className="premium-form-grid">
            <PremiumSelect
              id="premium-tax-structure"
              label="Wer kauft?"
              value={form.structure}
              helper="Ohne Auswahl bleibt es bei der Rechnung vor Steuern."
              options={[
                { value: "none", label: "Ohne Steuern rechnen" },
                { value: "private", label: "Privatperson" },
                { value: "company", label: "Vermögensverwaltende GmbH" },
              ]}
              onChange={(value) => set("structure", value)}
            />
            {form.structure === "private" && (
              <>
                <PremiumInput
                  id="premium-tax-rate"
                  label="Persönlicher Grenzsteuersatz"
                  value={form.incomeTaxPercent}
                  suffix="%"
                  max={45}
                  step="1"
                  helper="Steuersatz auf den nächsten verdienten Euro, höchstens 45 %."
                  onChange={(value) => set("incomeTaxPercent", value)}
                />
                <PremiumSelect
                  id="premium-tax-church"
                  label="Kirchensteuer"
                  value={form.churchTaxPercent}
                  options={[
                    { value: "0", label: "Keine" },
                    { value: "8", label: "8 % (Bayern, Baden-Württemberg)" },
                    { value: "9", label: "9 % (übrige Länder)" },
                  ]}
                  onChange={(value) => set("churchTaxPercent", value)}
                />
                <PremiumSelect
                  id="premium-tax-soli"
                  label="Solidaritätszuschlag"
                  value={form.includeSolidarity}
                  helper="Fällt nur bei hohen Einkommen an."
                  options={[
                    { value: "no", label: "Nicht mitrechnen" },
                    { value: "yes", label: "5,5 % mitrechnen" },
                  ]}
                  onChange={(value) => set("includeSolidarity", value)}
                />
              </>
            )}
            {active && (
              <>
                <PremiumInput
                  id="premium-tax-building-share"
                  label="Gebäudeanteil am Kaufpreis"
                  value={form.buildingSharePercent}
                  suffix="%"
                  max={100}
                  step="1"
                  helper="Nur das Gebäude wird abgeschrieben, der Boden nicht."
                  onChange={(value) => set("buildingSharePercent", value)}
                />
                <PremiumSelect
                  id="premium-tax-method"
                  label="Abschreibung (AfA)"
                  value={form.depreciationMethod}
                  helper="Degressiv gilt nur für neue Wohngebäude mit Baubeginn oder Kaufvertrag von 10/2023 bis 9/2029."
                  options={[
                    { value: "linear", label: "Linear nach Baujahr" },
                    { value: "degressive", label: "Degressiv, 5 % vom Restwert" },
                  ]}
                  onChange={(value) => set("depreciationMethod", value)}
                />
                {form.depreciationMethod === "linear" && (
                  <PremiumInput
                    id="premium-tax-depreciation"
                    label="Eigener AfA-Satz (optional)"
                    value={form.depreciationPercent}
                    suffix="%"
                    max={20}
                    helper={`Leer lassen für ${percent.format(automaticRate)} % ${
                      yearBuilt > 0 ? `(Baujahr ${yearBuilt})` : "(Baujahr unbekannt)"
                    }.`}
                    onChange={(value) => set("depreciationPercent", value)}
                  />
                )}
              </>
            )}
          </div>
        </section>

        <section className="premium-module-card">
          <div className="premium-module-card__heading">
            <div>
              <span>Jahr 1</span>
              <h3>Cashflow nach Steuern</h3>
            </div>
          </div>
          {active && first ? (
            <dl className="premium-breakdown">
              <div>
                <dt>Mieteinnahmen</dt>
                <dd>{currency.format(first.effectiveRent)}</dd>
              </div>
              <div>
                <dt>Abziehbare Kosten und Zinsen</dt>
                <dd>-{currency.format(first.effectiveRent - first.depreciation - first.taxableResult)}</dd>
              </div>
              <div>
                <dt>
                  Abschreibung ({percent.format(result.depreciationPercent)} % von{" "}
                  {currency.format(result.depreciationBase)})
                </dt>
                <dd>-{currency.format(first.depreciation)}</dd>
              </div>
              <div>
                <dt>Steuerliches Ergebnis</dt>
                <dd>{currency.format(first.taxableResult)}</dd>
              </div>
              <div>
                <dt>
                  {first.tax < 0 ? "Steuerersparnis" : "Steuer"} (
                  {percent.format(result.effectiveTaxRatePercent)} %)
                </dt>
                <dd>{currency.format(Math.abs(first.tax))}</dd>
              </div>
              <div>
                <dt>Cashflow vor Steuern / Monat</dt>
                <dd className={tone(result.monthlyCashFlow)}>{currency.format(result.monthlyCashFlow)}</dd>
              </div>
              <div className="premium-breakdown__total">
                <dt>Cashflow nach Steuern / Monat</dt>
                <dd className={tone(result.monthlyCashFlowAfterTax)}>
                  {currency.format(result.monthlyCashFlowAfterTax)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="premium-module-card__lead">
              Wählen Sie unter „Wer kauft?“ eine Variante. Dann sehen Sie hier, was
              nach Steuern monatlich übrig bleibt.
            </p>
          )}
          <p className="premium-module-card__disclaimer">
            Vereinfachte Modellrechnung, keine Steuerberatung.
            {form.structure === "private" &&
              " Ein Verlust mindert hier sofort die Steuer auf Ihr übriges Einkommen."}
            {form.structure === "company" &&
              " Verluste werden mit späteren Gewinnen verrechnet; ohne Gewerbesteuer und ohne Ausschüttung an die Gesellschafter."}
          </p>
        </section>
      </div>

      {active && (
        <div className="premium-table-wrap">
          <table className="premium-table">
            <caption>Steuer und Cashflow je Jahr</caption>
            <thead>
              <tr>
                <th scope="col">Jahr</th>
                <th scope="col">Abschreibung</th>
                <th scope="col">Steuerliches Ergebnis</th>
                <th scope="col">Steuer</th>
                <th scope="col">Cashflow vor Steuern</th>
                <th scope="col">Cashflow nach Steuern</th>
              </tr>
            </thead>
            <tbody>
              {result.projection.map((year) => (
                <tr key={year.year}>
                  <th scope="row">{year.year}</th>
                  <td>{currency.format(year.depreciation)}</td>
                  <td>{currency.format(year.taxableResult)}</td>
                  <td>{currency.format(year.tax)}</td>
                  <td className={tone(year.cashFlow)}>{currency.format(year.cashFlow)}</td>
                  <td className={tone(year.cashFlowAfterTax)}>{currency.format(year.cashFlowAfterTax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
