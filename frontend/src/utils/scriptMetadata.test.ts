import { describe, test, expect } from "bun:test";
import type { Script } from "botc-script-checker";
import { updateScriptMeta } from "./scriptMetadata";
import { makeScript, metaOf } from "../test/fixtures";

describe("updateScriptMeta", () => {
  test("merges changes into the _meta element, leaving characters alone", () => {
    const script = makeScript("Test", { colour: "#000000" });
    const result = updateScriptMeta(script, { colour: "#ffffff", logo: "x" });
    expect(metaOf(result)).toEqual({
      id: "_meta",
      name: "Test",
      colour: "#ffffff",
      logo: "x",
    });
    expect(result.slice(1)).toEqual(script.slice(1));
    expect(metaOf(script).colour).toBe("#000000");
  });

  test("an undefined change drops the field from the JSON", () => {
    const script = makeScript("Test", { logo: "https://example.com/a.png" });
    const json = JSON.stringify(updateScriptMeta(script, { logo: undefined }));
    expect(json).not.toContain("logo");
  });

  test("a script without _meta is unchanged", () => {
    const script = ["imp", { id: "custom", name: "Custom" }] as Script;
    expect(updateScriptMeta(script, { colour: "#fff" })).toEqual(script);
  });
});
