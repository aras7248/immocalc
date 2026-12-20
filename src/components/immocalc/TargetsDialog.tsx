"use client";

import { IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

import { ICON_STROKE } from "@/components/immocalc/ui";
import {
  DEFAULT_TARGETS,
  TARGET_METRICS,
  normalizeTargets,
  type InvestmentTargets,
  type TargetMetric,
} from "@/domain/immocalc/targets";

const STORAGE_KEY = "immocalc-targets";

/** Liest die eigenen Ziele aus dem Browser; ohne Eintrag gelten die Startwerte. */
export function loadTargets(): InvestmentTargets {
  if (typeof window === "undefined") return DEFAULT_TARGETS;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? normalizeTargets(JSON.parse(stored)) : DEFAULT_TARGETS;
  } catch {
    return DEFAULT_TARGETS;
  }
}

export function saveTargets(targets: InvestmentTargets): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(targets));
  } catch {
    // Privater Modus ohne Speicher: Ziele gelten dann nur für diese Sitzung.
  }
}

const ROWS: Record<TargetMetric, { label: string; unit: string; help: string }> = {
  grossYield: { label: "Bruttorendite", unit: "%", help: "Jahreskaltmiete im Verhältnis zum Kaufpreis." },
  netYield: { label: "Nettorendite", unit: "%", help: "Nach laufenden Kosten, bezogen auf die Gesamtinvestition." },
  cashOnCash: { label: "Eigenkapitalrendite", unit: "%", help: "Jahres-Cashflow auf dein eingesetztes Eigenkapital." },
  cashFlowMonthly: { label: "Cashflow / Monat", unit: "€", help: "Was nach Kosten und Bankrate übrig bleibt." },
};

type Draft = Record<TargetMetric, { target: string; minimum: string }>;

const toDraft = (targets: InvestmentTargets): Draft =>
  Object.fromEntries(
    TARGET_METRICS.map((metric) => [
      metric,
      {
        target: String(targets[metric].target).replace(".", ","),
        minimum: String(targets[metric].minimum).replace(".", ","),
      },
    ]),
  ) as Draft;

interface TargetsDialogProps {
  targets: InvestmentTargets;
  onClose: () => void;
  onSave: (targets: InvestmentTargets) => void;
}

/** Wird nur eingehängt, solange der Dialog offen ist. */
export function TargetsDialog({ targets, onClose, onSave }: TargetsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Draft>(() => toDraft(targets));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const update = (metric: TargetMetric, key: "target" | "minimum", value: string) =>
    setDraft((current) => ({ ...current, [metric]: { ...current[metric], [key]: value } }));

  return (
    <dialog
      ref={dialogRef}
      className="ic-dialog"
      aria-labelledby="targets-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <form
        method="dialog"
        className="ic-dialog__panel"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(normalizeTargets(draft));
        }}
      >
        <header className="ic-dialog__head">
          <div>
            <h2 id="targets-title">Deine Ziele</h2>
            <p>
              Leg fest, ab wann sich ein Objekt für dich lohnt. ImmoCalc misst jede Kalkulation daran: Grün ab dem
              Ziel, Gelb zwischen Minimum und Ziel, Rot darunter.
            </p>
          </div>
          <button type="button" className="ic-btn ic-btn--ghost ic-btn--icon" onClick={onClose} aria-label="Schließen">
            <IconX size={18} stroke={ICON_STROKE} aria-hidden="true" />
          </button>
        </header>

        <div className="ic-targets" role="group" aria-label="Ziel- und Mindestwerte">
          <div className="ic-targets__row ic-targets__row--head" aria-hidden="true">
            <span>Kennzahl</span>
            <span>Minimum</span>
            <span>Ziel</span>
          </div>
          {TARGET_METRICS.map((metric) => (
            <div className="ic-targets__row" key={metric}>
              <div className="ic-targets__name">
                <strong>{ROWS[metric].label}</strong>
                <small>{ROWS[metric].help}</small>
              </div>
              {(["minimum", "target"] as const).map((key) => (
                <label className="ic-targets__input" key={key}>
                  <span className="sr-only">
                    {ROWS[metric].label}: {key === "minimum" ? "Minimum" : "Ziel"}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={draft[metric][key]}
                    onChange={(event) => update(metric, key, event.target.value)}
                    autoComplete="off"
                  />
                  <span aria-hidden="true">{ROWS[metric].unit}</span>
                </label>
              ))}
            </div>
          ))}
        </div>

        <p className="ic-dialog__note">Die Ziele werden nur in diesem Browser gespeichert.</p>

        <footer className="ic-dialog__actions">
          <button type="button" className="ic-btn ic-btn--quiet" onClick={() => setDraft(toDraft(DEFAULT_TARGETS))}>
            Startwerte
          </button>
          <span className="ic-dialog__spacer" />
          <button type="button" className="ic-btn ic-btn--secondary" onClick={onClose}>
            Abbrechen
          </button>
          <button type="submit" className="ic-btn ic-btn--primary">
            Ziele speichern
          </button>
        </footer>
      </form>
    </dialog>
  );
}
