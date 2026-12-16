import { describe, test, expect } from "bun:test";
import { appendColor, removeColorAt, replaceColorAt } from "./colorList";

describe("colour list helpers", () => {
  test("replaceColorAt changes one colour of a gradient", () => {
    expect(replaceColorAt(["#111", "#222"], 1, "#333")).toEqual([
      "#111",
      "#333",
    ]);
    expect(replaceColorAt("#111", 0, "#333")).toBe("#111");
  });

  test("appendColor turns a single colour into a gradient", () => {
    expect(appendColor("#111", "#222")).toEqual(["#111", "#222"]);
    expect(appendColor(["#111", "#222"], "#333")).toEqual([
      "#111",
      "#222",
      "#333",
    ]);
  });

  test("removeColorAt turns a two-colour gradient back into one colour", () => {
    expect(removeColorAt(["#111", "#222", "#333"], 1)).toEqual([
      "#111",
      "#333",
    ]);
    expect(removeColorAt(["#111", "#222"], 0)).toBe("#222");
    expect(removeColorAt(["#111"], 0)).toEqual(["#111"]);
    expect(removeColorAt("#111", 0)).toBe("#111");
  });
});
