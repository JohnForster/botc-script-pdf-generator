import type { ComponentChildren } from "preact";
import { useId } from "preact/hooks";
import { Field } from "./Field";

interface TextInputProps {
  label: string;
  value: string;
  placeholder?: string;
  onInput: (value: string) => void;
  hint?: ComponentChildren;
  /** Extra controls (e.g. icon buttons) shown after the input. */
  children?: ComponentChildren;
}

export function TextInput({
  label,
  value,
  placeholder,
  onInput,
  hint,
  children,
}: TextInputProps) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        onInput={(e) => onInput((e.target as HTMLInputElement).value)}
        className="input"
        spellcheck={false}
      />
      {children}
    </Field>
  );
}
