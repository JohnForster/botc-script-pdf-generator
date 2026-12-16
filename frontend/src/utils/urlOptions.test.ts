import { describe, test, expect } from "bun:test";
import { getInitialOptionsFromUrl, hasUrlParam } from "./urlOptions";
import { DEFAULT_OPTIONS } from "../types/options";

const setSearch = (search: string) =>
  window.history.replaceState(null, "", `/${search}`);

describe("getInitialOptionsFromUrl", () => {
  test("uses the defaults with nothing saved or in the URL", () => {
    const { options, issues } = getInitialOptionsFromUrl();
    expect(options.appearance).toBe(DEFAULT_OPTIONS.appearance);
    expect(options.dimensions).toEqual(DEFAULT_OPTIONS.dimensions);
    expect(issues).toEqual([]);
  });

  test("restores saved options", () => {
    localStorage.setItem(
      "options",
      JSON.stringify({ showNightSheet: true, dimensions: { margin: 7 } }),
    );
    const { options } = getInitialOptionsFromUrl();
    expect(options.showNightSheet).toBe(true);
    expect(options.dimensions.margin).toBe(7);
  });

  test("ignores corrupt saved options", () => {
    localStorage.setItem("options", "{not json");
    expect(getInitialOptionsFromUrl().options.appearance).toBe(
      DEFAULT_OPTIONS.appearance,
    );
  });

  test("URL parameters override saved options, by type", () => {
    localStorage.setItem(
      "options",
      JSON.stringify({ showNightSheet: false, dimensions: { margin: 7 } }),
    );
    setSearch(
      "?showNightSheet=1&iconScale=1.2&appearance=compact&margin=3&bleed=oops",
    );
    const { options } = getInitialOptionsFromUrl();
    expect(options.showNightSheet).toBe(true);
    expect(options.iconScale).toBe(1.2);
    expect(options.appearance).toBe("compact");
    expect(options.dimensions.margin).toBe(3);
    expect(options.dimensions.bleed).toBe(DEFAULT_OPTIONS.dimensions.bleed);
  });

  test("a comma-separated colour becomes a gradient", () => {
    setSearch(`?color=${encodeURIComponent("#ff0000, #0000ff")}`);
    expect(getInitialOptionsFromUrl().options.color).toEqual([
      "#ff0000",
      "#0000ff",
    ]);
  });

  test("invalid values are replaced and reported", () => {
    setSearch("?appearance=enormous");
    const { options, issues } = getInitialOptionsFromUrl();
    expect(options.appearance).toBe(DEFAULT_OPTIONS.appearance);
    expect(issues.length).toBeGreaterThan(0);
  });
});

describe("hasUrlParam", () => {
  test("reports whether the parameter is present", () => {
    setSearch("?logo=");
    expect(hasUrlParam("logo")).toBe(true);
    expect(hasUrlParam("color")).toBe(false);
  });
});
