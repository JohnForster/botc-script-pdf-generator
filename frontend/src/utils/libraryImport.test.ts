import { describe, test, expect } from "bun:test";
import { importIntoLibrary } from "./libraryImport";
import { loadSavedFonts, writeSavedFonts } from "../hooks/useSavedFonts";
import { makeEntry } from "../test/fixtures";
import type { SavedScript } from "../hooks/useSavedScripts";

const existingFont = { name: "Old", url: "https://example.com/old.woff2" };
const newFont = { name: "New", url: "https://example.com/new.woff2" };

describe("importIntoLibrary", () => {
  test("saves the merged library and adds new fonts", () => {
    writeSavedFonts([existingFont]);
    const library = [makeEntry("a", "A")];
    let saved: SavedScript[] | null = null;

    const result = importIntoLibrary({
      library,
      entries: [makeEntry("b", "B")],
      fonts: [existingFont, newFont],
      mode: "merge",
      conflictChoice: "newer",
      saveLibrary: (next) => {
        saved = next;
      },
    });

    expect(result.library.map((s) => s.id)).toEqual(["b", "a"]);
    expect(saved!).toBe(result.library);
    expect(result.summary.added).toBe(1);
    expect(result.fontsAdded).toBe(1);
    expect(loadSavedFonts().map((f) => f.url)).toEqual([
      existingFont.url,
      newFont.url,
    ]);
  });

  test("puts the fonts back if the library can't be saved", () => {
    writeSavedFonts([existingFont]);
    expect(() =>
      importIntoLibrary({
        library: [],
        entries: [makeEntry("b", "B")],
        fonts: [newFont],
        mode: "merge",
        conflictChoice: "newer",
        saveLibrary: () => {
          throw new DOMException("Quota exceeded", "QuotaExceededError");
        },
      }),
    ).toThrow("Quota exceeded");
    expect(loadSavedFonts()).toEqual([existingFont]);
  });
});
