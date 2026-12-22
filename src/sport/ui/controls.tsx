// Small controls shared by the sheets and screens.
import { useId, useState, type ReactNode } from "react";
import { duration } from "../lib/dates";
import { CATEGORY_ICON } from "../lib/sports";
import type { Category, EntryStatus } from "../lib/types";
import { Icon } from "./Icon";

/**
 * A group of radios behaves like a native one: Tab reaches the chosen option (the first, if none is
 * chosen), the arrow keys move on and choose.
 */
export const radioKeys = (e: React.KeyboardEvent<HTMLElement>) => {
  const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
  if (!dir) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not([disabled])')];
  const at = items.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  e.preventDefault();
  const next = items[(at + dir + items.length) % items.length];
  next.focus();
  if (next.getAttribute("aria-checked") !== "true") next.click();
};
/** tabindex of one radio: the chosen one is in the tab order, or the first while none is chosen */
export const radioTab = (checked: boolean, first: boolean, anyChecked: boolean) => (checked || (first && !anyChecked) ? 0 : -1);

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  return (
    <div className="segbox">
      <div className="seg" role="radiogroup" aria-label={label} data-n={options.length} style={{ "--n": options.length, "--i": index } as React.CSSProperties} onKeyDown={radioKeys}>
        <span className="seg__lens" />
        {options.map((o, i) => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === value} tabIndex={radioTab(o.value === value, i === 0, options.some((x) => x.value === value))} className="seg__opt" onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Group({ title, children, note }: { title?: string; children: ReactNode; note?: string }) {
  return (
    <>
      <section className="group">
        {title && <h3 className="group__title">{title}</h3>}
        {children}
      </section>
      {note && <p className="form-note">{note}</p>}
    </>
  );
}

export function Field({ label, children, stack, htmlFor }: { label: string; children: ReactNode; stack?: boolean; htmlFor?: string }) {
  return (
    <div className={`field${stack ? " field--stack" : ""}`}>
      {/* a label only where there is one input to point at; a group of buttons names itself */}
      {htmlFor ? (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : (
        <span className="field__label">{label}</span>
      )}
      <div className="field__control">{children}</div>
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  stack,
  type = "text",
  inputMode,
  autoComplete,
  maxLength = 200,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  stack?: boolean;
  type?: string;
  inputMode?: "text" | "decimal" | "numeric";
  autoComplete?: string;
  maxLength?: number;
}) {
  const id = useId();
  return (
    <Field label={label} stack={stack} htmlFor={id}>
      <input
        id={id}
        className="input"
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete ?? "off"}
        autoCapitalize={type === "password" || autoComplete === "username" ? "none" : undefined}
        spellCheck={type === "password" || autoComplete === "username" ? false : undefined}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function TextArea({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const id = useId();
  return (
    <Field label={label} stack htmlFor={id}>
      <textarea id={id} className="input" rows={3} maxLength={4000} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function DayField({ label, value, onChange, min }: { label: string; value: string; onChange: (v: string) => void; min?: string }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id}>
      <input id={id} className="input" type="date" value={value} min={min} onChange={(e) => e.target.value && onChange(e.target.value)} />
    </Field>
  );
}

/** `stepDown`: the step back, where it differs from the step on (so that minus undoes plus across a change of step) */
export function Stepper({ label, value, onChange, step, stepDown = step, min, max, format }: { label: string; value: number; onChange: (v: number) => void; step: number; stepDown?: number; min: number; max: number; format: (v: number) => string }) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  return (
    <Field label={label}>
      <div className="stepper" role="group" aria-label={label}>
        <button type="button" className="stepper__btn" aria-label={`${label} verringern`} onClick={() => onChange(clamp(value - stepDown))}>
          −
        </button>
        <span className="stepper__value" aria-live="polite">
          {format(value)}
        </span>
        <button type="button" className="stepper__btn" aria-label={`${label} erhöhen`} onClick={() => onChange(clamp(value + step))}>
          +
        </button>
      </div>
    </Field>
  );
}

export const MinutesStepper = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
  // five minutes up to two hours, a quarter of an hour above: 2 h minus is 1 h 55, and plus brings 2 h back
  <Stepper label={label} value={value} onChange={onChange} step={value >= 120 ? 15 : 5} stepDown={value > 120 ? 15 : 5} min={0} max={600} format={(v) => (v ? duration(v) : "–")} />
);

/** 1…n steps; tapping the chosen one again clears it */
export function Scale({ label, value, onChange, max, words }: { label: string; value: number | null; onChange: (v: number | null) => void; max: number; words: string[] }) {
  return (
    <div className="field field--stack">
      <div className="row row--between">
        <span className="field__label">{label}</span>
        <span className="t-footnote t-2">{value ? words[value] : "noch offen"}</span>
      </div>
      <div className="scale" data-steps={max} role="radiogroup" aria-label={label} onKeyDown={radioKeys}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n}: ${words[n]}`}
            tabIndex={radioTab(value === n, n === 1, value !== null)}
            data-on={value !== null && n < value}
            className="scale__step"
            onClick={() => onChange(value === n ? null : n)}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Field label={label}>
      <button type="button" role="switch" aria-checked={value} aria-label={label} className="toggle" onClick={() => onChange(!value)} />
    </Field>
  );
}

export const Glyph = ({ category, small }: { category: Category; small?: boolean }) => (
  <span className={`glyph${small ? " glyph--sm" : ""}`} data-cat={category}>
    <Icon name={CATEGORY_ICON[category]} />
  </span>
);

const STATUS_WORD: Record<EntryStatus, string> = { geplant: "Geplant", erledigt: "Erledigt", ausgefallen: "Ausgefallen", offen: "Nicht eingetragen" };

/** The state of a training as a shape: empty ring, filled check, dashed ring, cross. */
export function StatusDot({ status, onToggle, title }: { status: EntryStatus; onToggle?: () => void; title?: string }) {
  const dot = (
    <span className="status__dot">
      {status === "erledigt" && <Icon name="check" />}
      {status === "ausgefallen" && <Icon name="close" />}
    </span>
  );
  // set by the tap itself, so the little celebration plays for the tick and not when a list is drawn
  const [just, setJust] = useState(false);
  if (!onToggle) {
    return (
      <span className="status" data-status={status} role="img" aria-label={STATUS_WORD[status]}>
        {dot}
      </span>
    );
  }
  return (
    <button
      type="button"
      className="status"
      data-status={status}
      data-just={just || undefined}
      aria-pressed={status === "erledigt"}
      aria-label={status === "erledigt" ? `${title ?? "Training"}: als offen markieren` : `${title ?? "Training"}: als erledigt markieren`}
      onClick={(e) => {
        e.stopPropagation();
        setJust(status !== "erledigt");
        if (status !== "erledigt") navigator.vibrate?.(8);
        onToggle();
      }}
    >
      {dot}
    </button>
  );
}
