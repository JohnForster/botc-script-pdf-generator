import { parseRgb, rgbString } from "botc-character-sheet";

/** The grey hex colour for a darkness percentage (0 = white, 100 = black) */
export function darknessToGrey(darkness: number): string {
  const clamped = Math.min(100, Math.max(0, darkness));
  const level = Math.round(255 * (1 - clamped / 100));
  return rgbString(level, level, level);
}

/** How dark a hex colour is, as a whole percentage (its average channel) */
export function colorDarkness(hex: string): number {
  try {
    const [r, g, b] = parseRgb(hex);
    return Math.round(100 - ((r + g + b) / 3 / 255) * 100);
  } catch {
    return 0;
  }
}
