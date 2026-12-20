export function PremiumInput({
  id,
  label,
  value,
  suffix,
  min = 0,
  max,
  step = "0.1",
  helper,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  suffix: string;
  min?: number;
  max?: number;
  step?: string;
  helper?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="premium-field">
      <label htmlFor={id}>{label}</label>
      <div className="premium-field__control">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <span aria-hidden="true">{suffix}</span>
      </div>
      {helper && <small>{helper}</small>}
    </div>
  );
}

export function PremiumSelect<T extends string>({
  id,
  label,
  value,
  helper,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  helper?: string;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="premium-field">
      <label htmlFor={id}>{label}</label>
      <div className="premium-field__control premium-field__control--select">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value as T)}>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      {helper && <small>{helper}</small>}
    </div>
  );
}
