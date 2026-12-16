import JSON5 from "json5";
import type { Script } from "botc-script-checker";
import type { SavedScript } from "../hooks/useSavedScripts";
import { DEFAULT_OPTIONS } from "../types/options";
import type { ScriptOptions } from "botc-character-sheet";

export function makeScript(
  name: string,
  meta: Record<string, unknown> = {},
  characters: string[] = ["washerwoman", "imp"],
): Script {
  return [{ id: "_meta", name, ...meta }, ...characters] as Script;
}

export function makeEntry(
  id: string,
  name: string,
  overrides: {
    script?: Script;
    options?: Partial<ScriptOptions>;
    savedAt?: number;
  } = {},
): SavedScript {
  return {
    id,
    name,
    savedAt: overrides.savedAt ?? 1_700_000_000_000,
    script: overrides.script ?? makeScript(name),
    options: { ...DEFAULT_OPTIONS, ...overrides.options },
  };
}

export function writeLibrary(entries: SavedScript[]): void {
  localStorage.setItem("savedScripts", JSON.stringify(entries));
}

export function readLibrary(): SavedScript[] {
  return JSON5.parse(localStorage.getItem("savedScripts") ?? "[]");
}

export function readStoredOptions(): ScriptOptions {
  return JSON5.parse(localStorage.getItem("options") ?? "{}");
}

export function readStoredScript(): Script | null {
  const stored = localStorage.getItem("script");
  return stored ? JSON5.parse(stored) : null;
}

/** The _meta element of a script, for asserting on metadata changes */
export function metaOf(script: Script | null): Record<string, unknown> {
  const meta = script?.find(
    (el) => typeof el === "object" && el !== null && el.id === "_meta",
  );
  return (meta ?? {}) as Record<string, unknown>;
}
