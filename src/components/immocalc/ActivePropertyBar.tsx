import {
  IconCheck,
  IconCopy,
  IconDeviceFloppy,
  IconEraser,
} from "@tabler/icons-react";
import type { KeyboardEvent } from "react";

import { ICON_STROKE } from "@/components/immocalc/ui";

interface ActivePropertyBarProps {
  metrics: { label: string; value: string; tone?: "positive" | "negative" }[];
  objectName: string;
  livingArea: string;
  purchasePrice: string;
  yearBuilt: string;
  units: string;
  isSaved: boolean;
  isSaving: boolean;
  isFlashActive: boolean;
  onObjectNameChange: (value: string) => void;
  onLivingAreaChange: (value: string) => void;
  onPurchasePriceChange: (value: string) => void;
  onYearBuiltChange: (value: string) => void;
  onUnitsChange: (value: string) => void;
  onLivingAreaBlur: () => void;
  onPurchasePriceBlur: () => void;
  onEnterKey: (event: KeyboardEvent<HTMLInputElement>) => void;
  onSave: () => void;
  onDuplicate: () => void;
  onClear: () => void;
}

/** Immobilienleiste: das aktive Objekt in einer Zeile, darunter die vier wichtigsten Kennzahlen. */
export function ActivePropertyBar({
  metrics,
  objectName,
  livingArea,
  purchasePrice,
  yearBuilt,
  units,
  isSaved,
  isSaving,
  isFlashActive,
  onObjectNameChange,
  onLivingAreaChange,
  onPurchasePriceChange,
  onYearBuiltChange,
  onUnitsChange,
  onLivingAreaBlur,
  onPurchasePriceBlur,
  onEnterKey,
  onSave,
  onDuplicate,
  onClear,
}: ActivePropertyBarProps) {
  const saveLabel = isSaving ? "Wird gespeichert" : isSaved ? "Gespeichert" : "Speichern";

  return (
    <section
      className={`ic-property${isFlashActive ? " is-flash" : ""}`}
      aria-labelledby="active-property-title"
    >
      <h2 id="active-property-title" className="sr-only">
        Aktive Immobilie
      </h2>

      <div className="ic-property__row">
        <label className="ic-property__field ic-property__field--name">
          <span>Objekt</span>
          <span className="ic-property__control">
          <input
            type="text"
            value={objectName}
            onChange={(event) => onObjectNameChange(event.target.value)}
            placeholder="z. B. Musterstraße 1"
            onKeyDown={onEnterKey}
            autoComplete="off"
          />
          </span>
        </label>
        <label className="ic-property__field ic-property__field--required">
          <span>Kaufpreis</span>
          <span className="ic-property__control">
            <input
              inputMode="decimal"
              type="text"
              value={purchasePrice}
              onChange={(event) => onPurchasePriceChange(event.target.value)}
              onBlur={onPurchasePriceBlur}
              onKeyDown={onEnterKey}
              autoComplete="off"
              required
            />
            <span aria-hidden="true">€</span>
          </span>
        </label>
        <label className="ic-property__field ic-property__field--required">
          <span>Wohnfläche</span>
          <span className="ic-property__control">
            <input
              inputMode="decimal"
              type="text"
              value={livingArea}
              onChange={(event) => onLivingAreaChange(event.target.value)}
              onBlur={onLivingAreaBlur}
              onKeyDown={onEnterKey}
              autoComplete="off"
              required
            />
            <span aria-hidden="true">m²</span>
          </span>
        </label>
        <label className="ic-property__field ic-property__field--small">
          <span>Baujahr</span>
          <span className="ic-property__control">
            <input
              inputMode="numeric"
              type="text"
              value={yearBuilt}
              onChange={(event) => onYearBuiltChange(event.target.value)}
              onKeyDown={onEnterKey}
              autoComplete="off"
            />
          </span>
        </label>
        <label className="ic-property__field ic-property__field--small">
          <span>Einheiten</span>
          <span className="ic-property__control">
            <input
              inputMode="numeric"
              type="text"
              value={units}
              onChange={(event) => onUnitsChange(event.target.value)}
              onKeyDown={onEnterKey}
              autoComplete="off"
            />
          </span>
        </label>

        <div className="ic-property__actions">
          <button
            type="button"
            className="ic-btn ic-btn--ghost ic-btn--icon"
            onClick={onClear}
            title="Alle Werte leeren"
            aria-label="Alle Werte leeren"
          >
            <IconEraser size={18} stroke={ICON_STROKE} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ic-btn ic-btn--ghost ic-btn--icon"
            onClick={onDuplicate}
            title="Als Kopie weiterrechnen"
            aria-label="Objekt kopieren und als Variante weiterrechnen"
          >
            <IconCopy size={18} stroke={ICON_STROKE} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`ic-btn ic-btn--primary ic-property__save${isSaved ? " is-saved" : ""}`}
            onClick={onSave}
            disabled={isSaving || isSaved}
            aria-label={isSaving ? "Immobilie wird gespeichert" : isSaved ? "Immobilie ist gespeichert" : "Immobilie speichern"}
          >
            {isSaving ? (
              <span className="spinner-small" aria-hidden="true" />
            ) : isSaved ? (
              <IconCheck size={18} stroke={2} aria-hidden="true" />
            ) : (
              <IconDeviceFloppy size={18} stroke={ICON_STROKE} aria-hidden="true" />
            )}
            <span>{saveLabel}</span>
          </button>
        </div>
      </div>

      <dl className="ic-property__metrics" aria-label="Kennzahlen der aktuellen Kalkulation">
        {metrics.map(({ label, value, tone }) => (
          <div key={label} className="ic-property__metric">
            <dt>{label}</dt>
            <dd className={tone ? `is-${tone}` : undefined}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
