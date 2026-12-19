import { describe, expect, it } from "bun:test";
import { colorDarkness, darknessToGrey } from "./shadowDarkness";

describe("darknessToGrey", () => {
  it("maps 60% darkness to #666666", () => {
    expect(darknessToGrey(60)).toBe("#666666");
  });

  it("clamps to white and black", () => {
    expect(darknessToGrey(-10)).toBe("#ffffff");
    expect(darknessToGrey(150)).toBe("#000000");
  });
});

describe("colorDarkness", () => {
  it("round-trips greys", () => {
    expect(colorDarkness("#666")).toBe(60);
    expect(colorDarkness(darknessToGrey(35))).toBe(35);
  });

  it("averages the channels of a colour", () => {
    expect(colorDarkness("#ccbb88")).toBe(31);
  });

  it("treats invalid colours as 0", () => {
    expect(colorDarkness("nope")).toBe(0);
  });
});
