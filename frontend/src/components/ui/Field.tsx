import type { ComponentChildren } from "preact";

interface FieldProps {
  label: ComponentChildren;
  htmlFor?: string;
  hint?: ComponentChildren;
  children: ComponentChildren;
}

/** A labelled row: label on the left, control(s) on the right. */
export function Field({ label, htmlFor, hint, children }: FieldProps) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={htmlFor}>
        {label}
      </label>
      <div className="field-control">{children}</div>
      {hint && <div className="field-hint">{hint}</div>}
    </div>
  );
}

interface FieldGroupProps {
  title?: string;
  children: ComponentChildren;
}

/** A titled cluster of related fields within a section. */
export function FieldGroup({ title, children }: FieldGroupProps) {
  return (
    <div className="field-group">
      {title && <div className="field-group-title">{title}</div>}
      {children}
    </div>
  );
}

/** Lays out fields in two columns with their labels stacked above. */
export function FieldGrid({ children }: { children: ComponentChildren }) {
  return <div className="field-grid">{children}</div>;
}
