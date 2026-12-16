import { describe, test, expect } from "bun:test";
import { withDerivedOptions, APPEARANCE_ICON_SCALE } from "./derivedOptions";
import { DEFAULT_OPTIONS, TITLE_FONT_DEFAULTS } from "../types/options";

describe("withDerivedOptions", () => {
  test("changing the appearance sets its icon scale", () => {
    const next = { ...DEFAULT_OPTIONS, appearance: "compact" as const };
    expect(withDerivedOptions(DEFAULT_OPTIONS, next).iconScale).toBe(
      APPEARANCE_ICON_SCALE.compact,
    );
  });

  test("an unchanged appearance keeps a hand-tuned icon scale", () => {
    const next = { ...DEFAULT_OPTIONS, iconScale: 1.23 };
    expect(withDerivedOptions(DEFAULT_OPTIONS, next).iconScale).toBe(1.23);
  });

  test("changing the title font loads its spacing defaults, keeping the URL", () => {
    const next = {
      ...DEFAULT_OPTIONS,
      titleStyle: {
        ...DEFAULT_OPTIONS.titleStyle,
        font: "Anglican",
        customFontUrl: "https://example.com/font.woff2",
        letterSpacingPercent: 99,
      },
    };
    const result = withDerivedOptions(DEFAULT_OPTIONS, next);
    expect(result.titleStyle).toEqual({
      ...next.titleStyle,
      ...TITLE_FONT_DEFAULTS.Anglican,
    });
  });

  test("a font without defaults keeps the current spacing", () => {
    const next = {
      ...DEFAULT_OPTIONS,
      titleStyle: { ...DEFAULT_OPTIONS.titleStyle, font: "Custom Font" },
    };
    expect(withDerivedOptions(DEFAULT_OPTIONS, next)).toBe(next);
  });

  test("other changes pass through untouched", () => {
    const next = { ...DEFAULT_OPTIONS, showNightSheet: true };
    expect(withDerivedOptions(DEFAULT_OPTIONS, next)).toBe(next);
  });
});
