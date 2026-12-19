import type { ComponentChildren } from "preact";
import { useId } from "preact/hooks";
import { Field } from "./Field";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue?: string;
  onChange: (value: number) => void;
  /** Extra controls after the value, e.g. a reset IconButton */
  children?: ComponentChildren;
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
  children,
}: SliderProps) {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <Field label={label} htmlFor={id}>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onInput={(e) =>
          onChange(parseFloat((e.target as HTMLInputElement).value))
        }
        className="range"
        style={{ "--fill": `${fill}%` }}
      />
      <output className="range-value" htmlFor={id}>
        {displayValue ?? value}
      </output>
      {children}
    </Field>
  );
}
