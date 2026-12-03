import type { ComponentChildren } from "preact";

interface SelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  children?: ComponentChildren;
}

export function Select({
  label,
  value,
  options,
  onChange,
  children,
}: SelectProps) {
  return (
    <div
      className={
        children ? "form-control form-control--inline-action" : "form-control"
      }
    >
      <label className="form-control-label">
        <span className="form-control-text">{label}</span>
        <select
          value={value}
          onChange={(e) => onChange((e.target as HTMLSelectElement).value)}
          className="form-control-input"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {children}
    </div>
  );
}
