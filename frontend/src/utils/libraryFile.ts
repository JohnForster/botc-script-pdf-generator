/**
 * Reading and writing `.botcscripts` library files, and merging an imported
 * file into the library. See docs/botcscripts-format.md for the format spec.
 */
import JSON5 from "json5";
import type { Script } from "botc-script-checker";
import type { ScriptOptions } from "botc-character-sheet";
import type { SavedScript } from "../hooks/useSavedScripts";
import { fontNameFromUrl, type SavedFont } from "../hooks/useSavedFonts";
import { mergeAndValidateOptions } from "./optionsValidation";
import { parseScript } from "./scriptParser";

export const BOTCSCRIPTS_FORMAT = "botcscripts";
export const BOTCSCRIPTS_VERSION = 1;
export const BOTCSCRIPTS_EXTENSION = ".botcscripts";
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_ENTRIES = 1000;

export interface BotcScriptsEntry {
  id: string;
  name: string;
  savedAt: string; // ISO 8601
  script: Script;
  options: ScriptOptions;
}

export interface BotcScriptsFile {
  format: typeof BOTCSCRIPTS_FORMAT;
  version: number;
  exportedAt: string;
  generator?: { app?: string; build?: string };
  scripts: BotcScriptsEntry[];
  fonts?: SavedFont[];
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

function toEntry(saved: SavedScript): BotcScriptsEntry {
  return {
    id: saved.id,
    name: saved.name,
    savedAt: new Date(saved.savedAt).toISOString(),
    script: saved.script,
    // Always the full options object, never a diff against the defaults
    options: saved.options,
  };
}

function serialize(scripts: SavedScript[], fonts: SavedFont[]): string {
  const file: BotcScriptsFile = {
    format: BOTCSCRIPTS_FORMAT,
    version: BOTCSCRIPTS_VERSION,
    exportedAt: new Date().toISOString(),
    generator: { app: window.location.host },
    scripts: scripts.map(toEntry),
    fonts,
  };
  // Strict JSON on write, so any JSON tool can read the file
  return JSON.stringify(file, null, 2);
}

function toBlob(text: string): Blob {
  return new Blob([text], { type: "application/json" });
}

/**
 * The fonts to carry along with a selection of scripts (export or import):
 * all of them when every script is chosen, otherwise only those the chosen
 * scripts use as their title font.
 */
export function fontsForSelection(
  chosen: SavedScript[],
  library: SavedScript[],
  fonts: SavedFont[],
): SavedFont[] {
  if (chosen.length === library.length) return fonts;
  const used = new Set(
    chosen.map((s) => s.options.titleStyle?.customFontUrl?.trim()),
  );
  return fonts.filter((f) => used.has(f.url));
}

export function exportLibrary(
  scripts: SavedScript[],
  fonts: SavedFont[],
): { blob: Blob; filename: string } {
  const date = new Date().toISOString().slice(0, 10);
  return {
    blob: toBlob(serialize(scripts, fonts)),
    filename: `scripts-${date}${BOTCSCRIPTS_EXTENSION}`,
  };
}

// ---------------------------------------------------------------------------
// Import: parsing and validation
// ---------------------------------------------------------------------------

export interface EntryIssues {
  name: string;
  messages: string[];
}

export interface ParsedLibraryFile {
  entries: SavedScript[];
  fonts: SavedFont[];
  /** Entries that could not be imported at all */
  invalid: EntryIssues[];
  /** Entries that were imported, with settings reset or filled in */
  warnings: EntryIssues[];
}

export class LibraryFileError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True if the parsed JSON looks like a `.botcscripts` file */
export function isLibraryFileJson(json: unknown): boolean {
  return isRecord(json) && json.format === BOTCSCRIPTS_FORMAT;
}

function metaName(script: unknown[]): string | null {
  for (const element of script) {
    if (isRecord(element) && element.id === "_meta") {
      const name = element.name;
      return typeof name === "string" && name.trim() ? name.trim() : null;
    }
  }
  return null;
}

function parseSavedAt(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const ms = Date.parse(value);
    if (Number.isFinite(ms)) return ms;
  }
  return fallback;
}

function parseEntry(
  raw: unknown,
  index: number,
  seenIds: Set<string>,
  now: number,
): { entry: SavedScript; warnings: string[] } | EntryIssues {
  const fallbackLabel = `Entry ${index + 1}`;
  if (!isRecord(raw)) {
    return { name: fallbackLabel, messages: ["Not a script entry."] };
  }

  const rawName =
    typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : null;

  if (!Array.isArray(raw.script)) {
    return {
      name: rawName ?? fallbackLabel,
      messages: ["Script is missing or is not a script array."],
    };
  }
  try {
    parseScript(raw.script);
  } catch (err) {
    return {
      name: rawName ?? fallbackLabel,
      messages: [
        err instanceof Error ? err.message : "Script could not be parsed.",
      ],
    };
  }

  const script = raw.script as Script;
  const name = rawName ?? metaName(script) ?? "Untitled Script";
  const { options, issues } = mergeAndValidateOptions(raw.options);
  const warnings = issues.map((issue) => issue.message);

  let id =
    typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : undefined;
  if (!id || seenIds.has(id)) id = crypto.randomUUID();
  seenIds.add(id);

  return {
    entry: {
      id,
      name,
      savedAt: parseSavedAt(raw.savedAt, now),
      script,
      options,
    },
    warnings,
  };
}

function parseFonts(raw: unknown): SavedFont[] {
  if (!Array.isArray(raw)) return [];
  const fonts: SavedFont[] = [];
  for (const item of raw) {
    if (!isRecord(item) || typeof item.url !== "string") continue;
    const url = item.url.trim();
    if (!url || fonts.some((f) => f.url === url)) continue;
    const name =
      typeof item.name === "string" && item.name.trim()
        ? item.name.trim()
        : fontNameFromUrl(url);
    fonts.push({ name, url });
  }
  return fonts;
}

/**
 * Parses the text of a `.botcscripts` file. Throws `LibraryFileError` if the
 * file as a whole can't be used. Individual bad entries are reported in
 * `invalid` instead of failing the import.
 */
export function parseLibraryFile(text: string): ParsedLibraryFile {
  let json: unknown;
  try {
    // JSON5 on read, so hand-edited files are forgiven
    json = JSON5.parse(text);
  } catch {
    throw new LibraryFileError("This file isn't valid JSON.");
  }

  if (Array.isArray(json)) {
    throw new LibraryFileError(
      "This is a single script, not a library file. Use Upload JSON to open it.",
    );
  }
  if (!isLibraryFileJson(json)) {
    throw new LibraryFileError("Not a .botcscripts file.");
  }
  const file = json as Record<string, unknown>;

  const version = file.version;
  if (
    typeof version !== "number" ||
    !Number.isInteger(version) ||
    version < 1
  ) {
    throw new LibraryFileError("This file has an invalid format version.");
  }
  if (version > BOTCSCRIPTS_VERSION) {
    throw new LibraryFileError(
      "This file was made by a newer version of the app. Please refresh the page and try again.",
    );
  }
  // Future: run migrations here (v1 → v2 → …) when version < current.

  if (!Array.isArray(file.scripts)) {
    throw new LibraryFileError("This file doesn't contain a script list.");
  }
  if (file.scripts.length > MAX_ENTRIES) {
    throw new LibraryFileError(
      `This file has more than ${MAX_ENTRIES} scripts, which is too many to import.`,
    );
  }

  const now = Date.now();
  const seenIds = new Set<string>();
  const entries: SavedScript[] = [];
  const invalid: EntryIssues[] = [];
  const warnings: EntryIssues[] = [];

  file.scripts.forEach((raw, index) => {
    const result = parseEntry(raw, index, seenIds, now);
    if ("entry" in result) {
      entries.push(result.entry);
      if (result.warnings.length > 0) {
        warnings.push({ name: result.entry.name, messages: result.warnings });
      }
    } else {
      invalid.push(result);
    }
  });

  return { entries, fonts: parseFonts(file.fonts), invalid, warnings };
}

// ---------------------------------------------------------------------------
// Import: merging into the library
// ---------------------------------------------------------------------------

export type ImportMode = "merge" | "replace";
export type ConflictChoice = "newer" | "both" | "skip";

export interface ImportConflict {
  existing: SavedScript;
  incoming: SavedScript;
}

export interface ImportPlan {
  added: SavedScript[];
  unchanged: SavedScript[];
  conflicts: ImportConflict[];
}

export interface ImportSummary {
  added: number;
  updated: number;
  unchanged: number;
  skipped: number;
  removed: number;
}

/** JSON.stringify with sorted object keys, for comparing by content */
function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, val) =>
    isRecord(val)
      ? Object.fromEntries(
          Object.keys(val)
            .sort()
            .map((k) => [k, val[k]]),
        )
      : val,
  );
}

function sameContents(a: SavedScript, b: SavedScript): boolean {
  // Normalize the stored options the same way the imported ones were
  const aOptions = mergeAndValidateOptions(a.options).options;
  return (
    a.name === b.name &&
    stableStringify(a.script) === stableStringify(b.script) &&
    stableStringify(aOptions) === stableStringify(b.options)
  );
}

export function planImport(
  library: SavedScript[],
  incoming: SavedScript[],
): ImportPlan {
  const byId = new Map(library.map((s) => [s.id, s]));
  const plan: ImportPlan = { added: [], unchanged: [], conflicts: [] };
  for (const entry of incoming) {
    const existing = byId.get(entry.id);
    if (!existing) plan.added.push(entry);
    else if (sameContents(existing, entry)) plan.unchanged.push(entry);
    else plan.conflicts.push({ existing, incoming: entry });
  }
  return plan;
}

/**
 * Builds the library that results from an import. Library entries the import
 * doesn't change are kept as the same objects, so callers can tell which
 * entries changed by reference.
 */
export function applyImport(
  library: SavedScript[],
  incoming: SavedScript[],
  mode: ImportMode,
  conflictChoice: ConflictChoice,
): { library: SavedScript[]; summary: ImportSummary } {
  if (mode === "replace") {
    const incomingIds = new Set(incoming.map((s) => s.id));
    const byId = new Map(library.map((s) => [s.id, s]));
    const plan = planImport(library, incoming);
    const unchangedIds = new Set(plan.unchanged.map((s) => s.id));
    return {
      // Keep unchanged entries as the same objects
      library: incoming.map((s) =>
        unchangedIds.has(s.id) ? (byId.get(s.id) ?? s) : s,
      ),
      summary: {
        added: plan.added.length,
        updated: plan.conflicts.length,
        unchanged: plan.unchanged.length,
        skipped: 0,
        removed: library.filter((s) => !incomingIds.has(s.id)).length,
      },
    };
  }

  const plan = planImport(library, incoming);
  const replacements = new Map<string, SavedScript>();
  const copies: SavedScript[] = [];
  let updated = 0;
  let skipped = 0;

  for (const { existing, incoming: entry } of plan.conflicts) {
    if (conflictChoice === "newer") {
      if (entry.savedAt > existing.savedAt) {
        replacements.set(existing.id, entry);
        updated++;
      } else {
        skipped++;
      }
    } else if (conflictChoice === "both") {
      copies.push({
        ...entry,
        id: crypto.randomUUID(),
        name: `${entry.name} (imported)`,
      });
    } else {
      skipped++;
    }
  }

  const merged = library.map((s) => replacements.get(s.id) ?? s);
  return {
    // New entries go at the top, like newly saved scripts
    library: [...plan.added, ...copies, ...merged],
    summary: {
      added: plan.added.length + copies.length,
      updated,
      unchanged: plan.unchanged.length,
      skipped,
      removed: 0,
    },
  };
}

/** Union of two font lists, de-duplicated by URL */
export function mergeFonts(
  existing: SavedFont[],
  incoming: SavedFont[],
): { fonts: SavedFont[]; added: number } {
  const urls = new Set(existing.map((f) => f.url));
  const added = incoming.filter((f) => !urls.has(f.url));
  return { fonts: [...existing, ...added], added: added.length };
}
