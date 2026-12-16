import { describe, test, expect } from "bun:test";
import { teensyOptions } from "./SheetPreview";
import { DEFAULT_OPTIONS } from "../types/options";

describe("teensyOptions", () => {
  test("uses half a page turned sideways", () => {
    const options = {
      ...DEFAULT_OPTIONS,
      dimensions: { ...DEFAULT_OPTIONS.dimensions, width: 210, height: 297 },
    };
    const result = teensyOptions(options);
    expect(result.dimensions.width).toBe(148.5);
    expect(result.dimensions.height).toBe(210);
    expect(result.dimensions.margin).toBe(options.dimensions.margin);
  });
});
