import { describe, test, expect } from "bun:test";
import { getViewModeId } from "./viewMode";

describe("getViewModeId", () => {
  test("returns the ID on /view/:id", () => {
    expect(getViewModeId("/view/abc123XYZ")).toBe("abc123XYZ");
  });

  test("returns null elsewhere", () => {
    expect(getViewModeId("/")).toBeNull();
    expect(getViewModeId("/view")).toBeNull();
    expect(getViewModeId("/view/")).toBeNull();
    expect(getViewModeId("/view/abc/def")).toBeNull();
    expect(getViewModeId("/view/abc-123")).toBeNull();
  });

  test("defaults to the current location", () => {
    window.history.replaceState(null, "", "/view/fromurl");
    expect(getViewModeId()).toBe("fromurl");
  });
});
