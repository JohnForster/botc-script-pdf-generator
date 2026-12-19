import { CharacterTeam } from "botc-script-checker";

export function parseRgb(hex: string): [number, number, number] {
  if (hex.startsWith("#")) {
    hex = hex.slice(1);
  }
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-f]{6}$/i.test(hex)) {
    throw new Error(`Invalid HEX color: ${hex}`);
  }
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return [r, g, b];
}

/** The title's original drop-shadow colour (#cb8b) */
export const DEFAULT_TITLE_SHADOW = "rgba(204, 187, 136, 0.73)";

/**
 * The title drop-shadow colour: the given hex colour at the original
 * shadow's 73% opacity, or the original colour if it isn't valid hex.
 */
export function titleShadow(hex: string | undefined): string {
  if (!hex) return DEFAULT_TITLE_SHADOW;
  try {
    const [r, g, b] = parseRgb(hex);
    return `rgba(${r}, ${g}, ${b}, 0.73)`;
  } catch {
    return DEFAULT_TITLE_SHADOW;
  }
}

export function rgbString(r: number, g: number, b: number): string {
  const toHex = (n: number) => {
    const hex = n.toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function darken(color: string, darkenFactor: number) {
  const [r, g, b] = parseRgb(color);
  const rDark = Math.round(r * darkenFactor);
  const gDark = Math.round(g * darkenFactor);
  const bDark = Math.round(b * darkenFactor);
  return rgbString(rDark, gDark, bDark);
}

export const teamColours: Record<CharacterTeam, string> = {
  townsfolk: "#00469e",
  outsider: "#00469e",
  minion: "#580709",
  demon: "#580709",
  fabled: "#6b5f05ff",
  traveller: "#390758ff",
  loric: "#1f5807",
};

/**
 * Normalizes color input to an array of colors
 */
export function normalizeColors(color: string | string[]): string[] {
  if (Array.isArray(color)) {
    return color;
  }
  return [color];
}

/**
 * Checks if we're in multi-color mode (2+ colors)
 */
export function isMultiColor(color: string | string[]): boolean {
  const colors = normalizeColors(color);
  return colors.length >= 2;
}

/**
 * Creates a CSS linear gradient string from an array of colors
 * @param colors Array of color strings
 * @param angle Gradient angle in degrees (default: 20)
 * @returns CSS linear-gradient string
 */
export function createGradient(colors: string[], angle: number = 20): string {
  if (colors.length === 0) {
    return "transparent";
  }

  if (colors.length === 1) {
    // Single color - create gradient from color to darkened version
    const colorDark = darken(colors[0], 0.4);
    return `linear-gradient(${angle}deg, ${colors[0]} 50%, ${colorDark})`;
  }

  // Multiple colors - distribute evenly
  const stops = colors
    .map((color, index) => {
      const percentage = (index / (colors.length - 1)) * 100;
      return `${color} ${percentage}%`;
    })
    .join(", ");

  return `linear-gradient(${angle}deg, ${stops})`;
}

/**
 * Creates a CSS background value for overlays
 * Single color returns solid color, multiple colors return gradient
 * @param color Single color or array of colors
 * @param angle Gradient angle in degrees (default: 90 for vertical)
 */
export function createOverlayBackground(
  color: string | string[],
  angle: number = 90,
): string {
  const colors = normalizeColors(color);

  if (colors.length === 1) {
    return colors[0];
  }

  const stops = colors
    .map((c, index) => {
      const percentage = (index / (colors.length - 1)) * 100;
      return `${c} ${percentage}%`;
    })
    .join(", ");

  return `linear-gradient(${angle}deg, ${stops})`;
}
