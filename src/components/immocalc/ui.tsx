"use client";

import {
  IconAlertTriangle,
  IconChevronDown,
  IconCircleCheck,
  IconCircleDashed,
  IconCircleX,
  IconInfoCircle,
} from "@tabler/icons-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";

import {
  targetScale,
  type TargetAssessment,
  type TargetStatus,
} from "@/domain/immocalc/targets";

/** Einheitliche Strichstärke aller Icons, passend zu Inter in 13–15 px. */
export const ICON_STROKE = 1.75;

const euro = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const euroRounded = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });

function safe(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

export function formatEuro(value: number, { sign = false, rounded = false } = {}): string {
  const number = safe(value);
  const text = (rounded ? euroRounded : euro).format(Math.abs(number));
  const prefix = number < 0 ? "−" : sign && number > 0 ? "+" : "";
  return `${prefix}${text} €`;
}

export function formatPercent(value: number): string {
  const number = safe(value);
  return `${number < 0 ? "−" : ""}${euro.format(Math.abs(number))} %`;
}

/* ─── Marke ─────────────────────────────────────────────── */

/** Bildmarke: Messlatte mit Marke – das Erkennungszeichen von ImmoCalc. */
export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="ic-brandmark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect className="ic-brandmark__tile" width="32" height="32" rx="9" />
      <path className="ic-brandmark__ticks" d="M8 23h16M10 23v-4M14 23v-7M18 23v-4M22 23v-7" />
      <circle className="ic-brandmark__dot" cx="18" cy="11" r="3.25" />
    </svg>
  );
}

/* ─── Ampel-Abzeichen ───────────────────────────────────── */

const STATUS_ICON = {
  good: IconCircleCheck,
  ok: IconAlertTriangle,
  bad: IconCircleX,
  open: IconCircleDashed,
} as const;

export const STATUS_LABEL: Record<TargetStatus, string> = {
  good: "Ziel erreicht",
  ok: "Über dem Minimum",
  bad: "Unter dem Minimum",
  open: "Noch offen",
};

export function StatusBadge({ status, label }: { status: TargetStatus; label?: string }) {
  const Icon = STATUS_ICON[status];
  return (
    <span className={`ic-badge ic-badge--${status}`}>
      <Icon size={14} stroke={2} aria-hidden="true" />
      {label ?? STATUS_LABEL[status]}
    </span>
  );
}

/* ─── Messlatte ─────────────────────────────────────────── */

interface MesslatteProps {
  label: string;
  assessment: TargetAssessment;
  format: (value: number) => string;
  /** Kompakt: eine Zeile für Zwischenergebnisse in den Eingabeschritten. */
  compact?: boolean;
  hint?: ReactNode;
}

/**
 * Die Messlatte zeigt einen Wert auf einer Skala mit den eigenen Marken
 * „Minimum“ und „Ziel“. Status steht immer auch als Text und Icon da,
 * nie nur als Farbe.
 */
export function Messlatte({ label, assessment, format, compact = false, hint }: MesslatteProps) {
  const scale = targetScale(assessment);
  const valueText = assessment.value === null ? "–" : format(assessment.value);
  const description = `${label}: ${valueText}. Ziel ${format(assessment.target)}, Minimum ${format(assessment.minimum)}. ${STATUS_LABEL[assessment.status]}.`;

  return (
    <div className={`messlatte messlatte--${assessment.status}${compact ? " messlatte--compact" : ""}`}>
      <div className="messlatte__head">
        <span className="messlatte__label">
          {label}
          {hint}
        </span>
        <strong className="messlatte__value">{valueText}</strong>
        <StatusBadge status={assessment.status} />
      </div>
      <div className="messlatte__scale" role="img" aria-label={description}>
        <span
          className="messlatte__zones"
          style={{
            background: `linear-gradient(in oklch 90deg, var(--ic-danger-soft) 0 ${scale.minimumPosition}%, var(--ic-warning-soft) ${scale.minimumPosition}% ${scale.targetPosition}%, var(--ic-success-soft) ${scale.targetPosition}% 100%)`,
          }}
        />
        <span className="messlatte__ticks" />
        <span className="messlatte__mark messlatte__mark--min" style={{ left: `${scale.minimumPosition}%` }} />
        <span className="messlatte__mark messlatte__mark--target" style={{ left: `${scale.targetPosition}%` }} />
        {scale.valuePosition !== null && (
          <span className="messlatte__runner" style={{ transform: `translateX(${scale.valuePosition}%)` }}>
            <span className="messlatte__pointer" />
          </span>
        )}
      </div>
      {!compact && (
        <div className="messlatte__legend" aria-hidden="true">
          <span style={{ left: `${scale.minimumPosition}%` }}>Min. {format(assessment.minimum)}</span>
          <span style={{ left: `${scale.targetPosition}%` }}>Ziel {format(assessment.target)}</span>
        </div>
      )}
    </div>
  );
}

/* ─── Erklär-Hinweis ────────────────────────────────────── */

export function InfoHint({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span className="ic-hint" ref={rootRef}>
      <button
        type="button"
        className="ic-hint__button"
        aria-label={`${title}: Erklärung ${open ? "schließen" : "anzeigen"}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((current) => !current)}
      >
        <IconInfoCircle size={15} stroke={ICON_STROKE} aria-hidden="true" />
      </button>
      {open && (
        <span id={id} role="tooltip" className="ic-hint__bubble">
          <strong>{title}</strong>
          <span>{children}</span>
        </span>
      )}
    </span>
  );
}

/* ─── Eingabefeld ───────────────────────────────────────── */

interface CalcFieldProps {
  id: string;
  label: ReactNode;
  value: string;
  suffix?: string;
  /** Pflichtfeld (getönt), optionales Feld (neutral). */
  variant?: "required" | "optional";
  onChange?: (value: string) => void;
  onBlur?: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  readOnly?: boolean;
  disabled?: boolean;
  placeholder?: string;
  inputMode?: "decimal" | "numeric" | "text";
  helper?: ReactNode;
  /** Zusatzknopf im Feld, z. B. Schloss. */
  action?: ReactNode;
  synced?: boolean;
  maxLength?: number;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
}

export function CalcField({
  id,
  label,
  value,
  suffix,
  variant = "optional",
  onChange,
  onBlur,
  onKeyDown,
  readOnly,
  disabled,
  placeholder,
  inputMode = "decimal",
  helper,
  action,
  synced,
  maxLength,
  inputRef,
  className,
}: CalcFieldProps) {
  const helperId = `${id}-help`;
  const classes = [
    "ic-field",
    `ic-field--${variant}`,
    readOnly ? "is-locked" : "",
    disabled ? "is-disabled" : "",
    synced ? "is-synced" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes}>
      <label className="ic-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="ic-field__control">
        <input
          id={id}
          ref={inputRef}
          type="text"
          inputMode={inputMode}
          value={value}
          placeholder={placeholder}
          readOnly={readOnly}
          disabled={disabled}
          maxLength={maxLength}
          required={variant === "required"}
          aria-required={variant === "required" ? true : undefined}
          aria-describedby={helper ? helperId : undefined}
          onChange={(event) => onChange?.(event.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          autoComplete="off"
        />
        {action}
        {suffix && (
          <span className="ic-field__suffix" aria-hidden="true">
            {suffix}
          </span>
        )}
      </div>
      {helper && (
        <small id={helperId} className="ic-field__helper">
          {helper}
        </small>
      )}
    </div>
  );
}

/** Berechneter Wert in der Feldreihe: ruhig, ohne Eingaberahmen. */
export function CalcOutput({
  label,
  value,
  helper,
  tone,
}: {
  label: ReactNode;
  value: string;
  helper?: ReactNode;
  tone?: "positive" | "negative";
}) {
  return (
    <div className="ic-output">
      <span className="ic-output__label">{label}</span>
      <output className={`ic-output__value${tone ? ` is-${tone}` : ""}`}>{value}</output>
      {helper && <small className="ic-field__helper">{helper}</small>}
    </div>
  );
}

/* ─── Eingabeschritt ────────────────────────────────────── */

interface StepCardProps {
  number: number;
  title: string;
  /** Kurzer Zusatz rechts neben dem Titel, z. B. „optional“. */
  note?: string;
  children: ReactNode;
  /** Zwischenergebnis am Fuß der Karte. */
  interim?: ReactNode;
  /** Selten gebrauchte Felder, eingeklappt. */
  more?: ReactNode;
  moreLabel?: string;
  /** Ganze Karte eingeklappt starten (für optionale Schritte). */
  collapsible?: boolean;
  defaultOpen?: boolean;
}

export function StepCard({
  number,
  title,
  note,
  children,
  interim,
  more,
  moreLabel = "Weitere Angaben",
  collapsible = false,
  defaultOpen = true,
}: StepCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  const visible = !collapsible || open;

  const heading = (
    <>
      <span className="ic-step__number" aria-hidden="true">
        {number}
      </span>
      <span className="ic-step__title">{title}</span>
      {note && <span className="ic-step__note">{note}</span>}
    </>
  );

  return (
    <section className={`ic-step${visible ? "" : " is-collapsed"}`}>
      <h3 className="ic-step__head">
        {collapsible ? (
          <button
            type="button"
            className="ic-step__toggle"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen((current) => !current)}
          >
            {heading}
            <IconChevronDown className="ic-step__chevron" size={18} stroke={ICON_STROKE} aria-hidden="true" />
          </button>
        ) : (
          heading
        )}
      </h3>
      {visible && (
        <div id={bodyId} className="ic-step__body">
          <div className="ic-step__fields">{children}</div>
          {more && (
            <details className="ic-step__more">
              <summary>
                <IconChevronDown size={16} stroke={ICON_STROKE} aria-hidden="true" />
                {moreLabel}
              </summary>
              <div className="ic-step__fields">{more}</div>
            </details>
          )}
        </div>
      )}
      {interim && <div className="ic-step__interim">{interim}</div>}
    </section>
  );
}

/** Kennzahl-Zeile im Zwischenergebnis. */
export function Interim({ label, value, tone }: { label: string; value: string; tone?: "positive" | "negative" }) {
  return (
    <div className="ic-interim">
      <span>{label}</span>
      <strong className={tone ? `is-${tone}` : undefined}>{value}</strong>
    </div>
  );
}

/**
 * Seitlich scrollbarer Bereich mit weicher Kante – nur auf der Seite,
 * auf der noch Inhalt folgt (Design-Detail 6).
 */
export function ScrollFade({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      const start = element.scrollLeft > 1;
      const end = element.scrollLeft + element.clientWidth < element.scrollWidth - 1;
      setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`ic-scrollfade${className ? ` ${className}` : ""}`}
      data-fade-start={edges.start || undefined}
      data-fade-end={edges.end || undefined}
      tabIndex={edges.start || edges.end ? 0 : undefined}
      role={edges.start || edges.end ? "group" : undefined}
      aria-label={edges.start || edges.end ? "Tabelle, seitlich scrollbar" : undefined}
    >
      {children}
    </div>
  );
}
