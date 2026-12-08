import type { ComponentChildren } from "preact";
import { useId } from "preact/hooks";
import { Field } from "./Field";

interface SelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  hint?: ComponentChildren;
  /** Extra controls (e.g. icon buttons) shown after the dropdown. */
  children?: ComponentChildren;
}

export function Select({
  label,
  value,
  options,
  onChange,
  hint,
  children,
}: SelectProps) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange((e.target as HTMLSelectElement).value)}
        className="input select"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {children}
    </Field>
  );
}
