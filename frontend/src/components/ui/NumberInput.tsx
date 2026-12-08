import type { ComponentChildren } from "preact";
import { useId, useRef } from "preact/hooks";
import { Field } from "./Field";

interface NumberInputProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  /** Step size; whole-number steps round the value to an integer. */
  step?: number;
  unit?: string;
  hint?: ComponentChildren;
  onChange: (value: number) => void;
}

/** Number of decimal places in `step`, so stepping 0.1 doesn't drift. */
function decimals(step: number) {
  const [, fraction = ""] = String(step).split(".");
  return fraction.length;
}

/** Sizes the input to its text so the unit sits right after the value. */
function widthFor(text: string) {
  // Digits are 1ch wide (tabular-nums); "-" and "." are roughly half that
  const narrow = (text.match(/[-.]/g) ?? []).length;
  const chars = Math.max(text.length - narrow / 2, 1);
  return `${chars + 0.25}ch`;
}

export function NumberInput({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  hint,
  onChange,
}: NumberInputProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const clamp = (n: number) =>
    Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));

  const nudge = (direction: 1 | -1) => {
    const next = clamp(
      parseFloat((value + direction * step).toFixed(decimals(step))),
    );
    if (next !== value) onChange(next);
  };

  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div
        className="input input-affix number-field"
        onMouseDown={(e) => {
          // Clicking the padding or unit focuses the input
          if (e.target === e.currentTarget) {
            e.preventDefault();
            inputRef.current?.focus();
          }
        }}
      >
        <input
          ref={inputRef}
          id={id}
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          style={{ width: widthFor(String(value)) }}
          onInput={(e) => {
            const input = e.target as HTMLInputElement;
            input.style.width = widthFor(input.value);
            const parsed = parseFloat(input.value);
            // Ignore transient states like "" or "-" while typing
            if (Number.isNaN(parsed)) return;
            onChange(Number.isInteger(step) ? Math.round(parsed) : parsed);
          }}
        />
        {unit && (
          <span
            className="input-unit"
            onMouseDown={(e) => {
              e.preventDefault();
              inputRef.current?.focus();
            }}
          >
            {unit}
          </span>
        )}
        <div className="stepper">
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Increase ${label}`}
            disabled={max !== undefined && value >= max}
            onClick={() => nudge(1)}
          >
            <Chevron up />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Decrease ${label}`}
            disabled={min !== undefined && value <= min}
            onClick={() => nudge(-1)}
          >
            <Chevron />
          </button>
        </div>
      </div>
    </Field>
  );
}

function Chevron({ up = false }: { up?: boolean }) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points={up ? "6 15 12 9 18 15" : "6 9 12 15 18 9"} />
    </svg>
  );
}
