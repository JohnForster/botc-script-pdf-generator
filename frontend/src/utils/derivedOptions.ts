import type { ScriptOptions } from "botc-character-sheet";
import { TITLE_FONT_DEFAULTS } from "../types/options";

export const APPEARANCE_ICON_SCALE: Record<string, number> = {
  normal: 1.7,
  compact: 1.6,
  "super-compact": 1.5,
  "mega-compact": 1.4,
};

/**
 * Apply the side effects of changing one option on others: picking an
 * appearance sets its icon scale, and picking a title font loads that font's
 * spacing defaults. Only call this for changes the user makes (or that the
 * app makes on their behalf), never when restoring saved options, so that
 * saved fine-tuning survives a reload or library load.
 */
export function withDerivedOptions(
  prev: ScriptOptions,
  next: ScriptOptions,
): ScriptOptions {
  let result = next;
  if (next.appearance !== prev.appearance) {
    const iconScale = APPEARANCE_ICON_SCALE[next.appearance];
    if (iconScale !== undefined) result = { ...result, iconScale };
  }
  if (next.titleStyle.font !== prev.titleStyle.font) {
    const defaults = TITLE_FONT_DEFAULTS[next.titleStyle.font];
    if (defaults) {
      result = { ...result, titleStyle: { ...result.titleStyle, ...defaults } };
    }
  }
  return result;
}
