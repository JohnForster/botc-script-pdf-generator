/**
 * Helpers for the script colour, which is either one colour or, as an
 * easter egg, an array of colours drawn as a gradient.
 */
export type ScriptColor = string | string[];

export function replaceColorAt(
  color: ScriptColor,
  index: number,
  value: string,
): ScriptColor {
  if (!Array.isArray(color)) return color;
  const next = [...color];
  next[index] = value;
  return next;
}

export function appendColor(color: ScriptColor, value: string): string[] {
  return Array.isArray(color) ? [...color, value] : [color, value];
}

/** Removes one colour; a gradient left with one colour becomes that colour */
export function removeColorAt(color: ScriptColor, index: number): ScriptColor {
  if (!Array.isArray(color) || color.length <= 1) return color;
  const next = color.filter((_, i) => i !== index);
  return next.length === 1 ? next[0] : next;
}
