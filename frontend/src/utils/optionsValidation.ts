import { isSupportedLanguage, type ScriptOptions } from "botc-character-sheet";
import type { ValidationIssue } from "../types/validation";
import { APPEARANCE_LEVELS, DEFAULT_OPTIONS } from "../types/options";
import { isValidHexColor, validateColorField } from "./colorValidation";

type NumericKey<T> = {
  [K in keyof T]: T[K] extends number ? K : never;
}[keyof T];

function validateNumericFields<T extends object>(
  values: T,
  defaults: T,
  keys: NumericKey<T>[],
  fieldLabel: string,
  issues: ValidationIssue[],
): T {
  const result = { ...values } as unknown as Record<string, unknown>;
  const defaultsRecord = defaults as unknown as Record<string, unknown>;
  for (const key of keys) {
    const k = String(key);
    const value = result[k];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      issues.push({
        severity: "substituted",
        message: `${fieldLabel} '${k}' was invalid — reset to default.`,
      });
      result[k] = defaultsRecord[k];
    }
  }
  return result as unknown as T;
}

/**
 * Title spacing used to be stored in mm, which looked different on every
 * title because they are different sizes. It's now a percentage of the font
 * size; old values are converted relative to the 14mm front-sheet title, so
 * that title keeps its look.
 */
const LEGACY_SPACING_FONT_SIZE_MM = 14;
const LEGACY_SPACING_KEYS = {
  letterSpacing: "letterSpacingPercent",
  wordSpacing: "wordSpacingPercent",
} as const;

function migrateTitleStyle(titleStyle: unknown): unknown {
  if (!titleStyle || typeof titleStyle !== "object") return titleStyle;
  const result = { ...(titleStyle as Record<string, unknown>) };
  for (const [legacyKey, key] of Object.entries(LEGACY_SPACING_KEYS)) {
    const legacy = result[legacyKey];
    delete result[legacyKey];
    if (key in result || typeof legacy !== "number") continue;
    const percent = (legacy / LEGACY_SPACING_FONT_SIZE_MM) * 100;
    result[key] = Math.round(percent * 10) / 10;
  }
  return result;
}

export function mergeAndValidateOptions(saved: unknown): {
  options: ScriptOptions;
  issues: ValidationIssue[];
} {
  const issues: ValidationIssue[] = [];
  const savedOptions = (
    saved && typeof saved === "object" ? saved : {}
  ) as Partial<Record<keyof ScriptOptions, unknown>>;

  const options: ScriptOptions = {
    ...DEFAULT_OPTIONS,
    ...(savedOptions as Partial<ScriptOptions>),
    dimensions: {
      ...DEFAULT_OPTIONS.dimensions,
      ...(savedOptions.dimensions as
        | Partial<ScriptOptions["dimensions"]>
        | undefined),
    },
    logoStyle: {
      ...DEFAULT_OPTIONS.logoStyle,
      ...(savedOptions.logoStyle as
        | Partial<ScriptOptions["logoStyle"]>
        | undefined),
    },
    titleStyle: {
      ...DEFAULT_OPTIONS.titleStyle,
      ...(migrateTitleStyle(savedOptions.titleStyle) as
        | Partial<ScriptOptions["titleStyle"]>
        | undefined),
    },
  };

  options.color = validateColorField(
    options.color,
    "Saved color option",
    issues,
  );

  if (!isValidHexColor(options.titleShadowColor)) {
    issues.push({
      severity: "substituted",
      message: "'Title shadow' colour was invalid — reset to default.",
    });
    options.titleShadowColor = DEFAULT_OPTIONS.titleShadowColor;
  }

  options.dimensions = validateNumericFields(
    options.dimensions,
    DEFAULT_OPTIONS.dimensions,
    ["width", "height", "margin", "bleed"],
    "Saved dimension",
    issues,
  );

  options.logoStyle = validateNumericFields(
    options.logoStyle,
    DEFAULT_OPTIONS.logoStyle,
    ["scale", "offsetX", "offsetY"],
    "Saved logo style",
    issues,
  );
  if (typeof options.logoStyle.floating !== "boolean") {
    options.logoStyle.floating = DEFAULT_OPTIONS.logoStyle.floating;
  }

  options.titleStyle = validateNumericFields(
    options.titleStyle,
    DEFAULT_OPTIONS.titleStyle,
    [
      "letterSpacingPercent",
      "wordSpacingPercent",
      "lineHeight",
      "backLineHeight",
      "marginTop",
      "marginBottom",
    ],
    "Saved title style",
    issues,
  );

  const sheets = options.numberOfCharacterSheets;
  const validSheets = typeof sheets === "number" && Number.isFinite(sheets);
  const sanitizedSheets = validSheets
    ? Math.max(1, Math.round(sheets))
    : DEFAULT_OPTIONS.numberOfCharacterSheets;
  if (sanitizedSheets !== sheets) {
    issues.push({
      severity: "substituted",
      message: `'Number of character sheets' was invalid — reset to ${sanitizedSheets}.`,
    });
    options.numberOfCharacterSheets = sanitizedSheets;
  }

  // JSON5 accepts Infinity/NaN, so check top-level numbers too
  if (
    typeof options.iconScale !== "number" ||
    !Number.isFinite(options.iconScale) ||
    options.iconScale <= 0
  ) {
    issues.push({
      severity: "substituted",
      message: "'Icon scale' was invalid — reset to default.",
    });
    options.iconScale = DEFAULT_OPTIONS.iconScale;
  }

  if (!APPEARANCE_LEVELS.includes(options.appearance)) {
    issues.push({
      severity: "substituted",
      message: "'Sizing' was invalid — reset to default.",
    });
    options.appearance = DEFAULT_OPTIONS.appearance;
  }

  if (!APPEARANCE_LEVELS.includes(options.nightSheetAppearance)) {
    issues.push({
      severity: "substituted",
      message: "'Night sheet sizing' was invalid — reset to default.",
    });
    options.nightSheetAppearance = DEFAULT_OPTIONS.nightSheetAppearance;
  }

  if (!isSupportedLanguage(options.language)) {
    issues.push({
      severity: "substituted",
      message: `Language '${String(options.language)}' isn't supported — using English.`,
    });
    options.language = DEFAULT_OPTIONS.language;
  }

  return { options, issues };
}
