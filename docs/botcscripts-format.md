# `.botcscripts` file format (v1)

Implemented in `frontend/src/utils/libraryFile.ts` (format, parsing, merge) and
`frontend/src/components/LibraryImport.tsx` (import review UI).

A `.botcscripts` file is a backup of a user's script library, or a set of
scripts to share. It holds every saved script and its sheet settings, plus the
user's saved custom fonts. You can import it into another browser or device
without losing anything.

## Design goals

- **Lossless round trip.** Exporting and then importing gives the same library:
  same IDs, names, timestamps, script JSON and options.
- **Readable and robust.** Plain UTF-8 JSON, so you can open, diff and fix it by
  hand.
- **Independent of the app's defaults.** Options are stored in full, never as
  differences from the defaults. Defaults change between releases, and
  `DEFAULT_OPTIONS.color` is random, so a diff would not restore the sheet the
  user saw.
- **Forward and backward compatible.** Additive changes never bump the version.
  Readers ignore keys they don't know.
- **Libraries, not single scripts.** The format backs up and shares whole
  libraries or a chosen set of their scripts. Single scripts are shared with the
  app's Share button instead.

## Encoding

| Property  | Value                                                                |
| --------- | -------------------------------------------------------------------- |
| Extension | `.botcscripts`                                                       |
| MIME type | `application/json` (download as `application/json`)                  |
| Encoding  | UTF-8, no BOM                                                        |
| Syntax    | Strict JSON on write. Readers parse with JSON5 to forgive hand edits |
| Filename  | `scripts-YYYY-MM-DD.botcscripts`                                     |

The file is not compressed. Every asset is a URL, so even large libraries stay
small (around 5–20 KB per script). A plain file also stays easy to inspect.

## Top-level structure

```jsonc
{
  "format": "botcscripts", // required, exact string: identifies the file
  "version": 1, // required, integer: the format version
  "exportedAt": "2026-12-07T14:03:00.000Z", // ISO 8601, informational
  "generator": {
    // optional, informational only
    "app": "fancy.ravenswoodstudio.xyz",
    "build": "901769e",
  },
  "scripts": [
    /* LibraryEntry[], in library display order */
  ],
  "fonts": [
    /* SavedFont[] */
  ],
}
```

### `LibraryEntry`

```jsonc
{
  "id": "3f6c1e0a-6a0e-4c8f-9a51-2b1f2d1b7c44", // the SavedScript.id (UUID)
  "name": "Trouble Brewing Remix",
  "savedAt": "2026-11-30T09:12:45.120Z", // ISO 8601 (SavedScript.savedAt is epoch ms)
  "script": [
    // the raw script JSON, unchanged
    {
      "id": "_meta",
      "name": "Trouble Brewing Remix",
      "author": "…",
      "logo": "https://…",
    },
    "washerwoman",
    { "id": "custom_role", "name": "…", "ability": "…", "image": "https://…" },
  ],
  "options": {
    // the full ScriptOptions object
    "color": "#7a2e3b",
    "logo": "https://…",
    "showLogo": true,
    "logoStyle": { "scale": 1, "offsetX": 0, "offsetY": 0 },
    "titleStyle": {
      "font": "Utm Agin",
      "customFontUrl": "",
      "letterSpacingPercent": -4.5,
      "…": "…",
    },
    "dimensions": { "width": 210, "height": 297, "margin": 0, "bleed": 0 },
    "…": "every other ScriptOptions key",
  },
}
```

- `script` is the stored `rawScript` exactly as it is, including `_meta`, custom
  characters, jinxes and anything else the official script format allows. Don't
  normalise or re-serialise it beyond `JSON.stringify`.
- `options` is the complete `ScriptOptions` at export time.
  `color: string | string[]` is kept as it is (gradients included).
- Title spacing was once stored in mm as `titleStyle.letterSpacing` and
  `wordSpacing`. It is now `letterSpacingPercent` and `wordSpacingPercent` (a
  percentage of the title font size). `mergeAndValidateOptions` converts the old
  keys, so files with them still import. Old readers ignore the new keys, so this
  needed no version bump.

### `SavedFont`

```json
{ "name": "My Font", "url": "https://example.com/My_Font.ttf" }
```

Taken directly from the `savedFonts` localStorage key. Exporting it lets a
script's `titleStyle.customFontUrl` show up in the font picker again with its
friendly name.

## TypeScript definition

```ts
import type { Script } from "botc-script-checker";
import type { ScriptOptions } from "botc-character-sheet";

export const BOTCSCRIPTS_FORMAT = "botcscripts";
export const BOTCSCRIPTS_VERSION = 1;

export interface BotcScriptsFile {
  format: typeof BOTCSCRIPTS_FORMAT;
  version: number;
  exportedAt: string;
  generator?: { app?: string; build?: string };
  scripts: BotcScriptsEntry[];
  fonts?: { name: string; url: string }[];
}

export interface BotcScriptsEntry {
  id: string;
  name: string;
  savedAt: string; // ISO 8601
  script: Script;
  options: ScriptOptions;
}
```

## What is deliberately not included

| Data                                 | Why                                                                |
| ------------------------------------ | ------------------------------------------------------------------ |
| `localStorage.script` (working copy) | Transient editor state, not a library item                         |
| `activeScriptId`                     | UI state. It makes no sense on another device                      |
| Firestore share IDs                  | Server-side, and may expire or change                              |
| Image/font bytes                     | Everything is URL-referenced today (see _Future: embedded assets_) |

## Export rules

1. The user picks which scripts to export (all are selected by default). Write
   them in the current library order (newest first).
2. Convert `savedAt` from epoch ms with `new Date(ms).toISOString()`.
3. Write `options` in full, never pruned to the differences from the defaults.
4. Write with `JSON.stringify(file, null, 2)` so the file diffs cleanly.
5. If every script is exported, include every saved font. Otherwise include only
   the fonts the chosen scripts use as `titleStyle.customFontUrl`.

## Import rules

### 1. Identify and check the version

- Reject the file if `format !== "botcscripts"`, with the message "Not a
  .botcscripts file".
- Reject it if `version > BOTCSCRIPTS_VERSION`, with the message "This file was
  made by a newer version of the app — please refresh".
- If `version` is lower, run the migrations in order (`v1 → v2 → …`) before
  validating.
- Ignore unknown top-level and entry keys. Never fail on them.

### 2. Validate each entry on its own

A bad entry is skipped and reported. It never aborts the whole import.

- `script`: run it through the same parsing and validation path as a pasted or
  uploaded script (`scriptParser` / `scriptValidation`). If it can't be parsed,
  skip the entry.
- `options`: always pass through `mergeAndValidateOptions()`. That fills in keys
  added since the file was written and resets invalid numbers or colours, and
  its `ValidationIssue`s go into the import report.
- `id`: if it is missing or not a string, give the entry a new
  `crypto.randomUUID()`.
- `name`: if it is missing, use `script._meta.name`, then `"Untitled Script"`.
- `savedAt`: if it is missing or can't be parsed, use the import time. Convert
  it back to epoch ms.

### 3. Merge into the library

The import review lists every valid script in the file with a checkbox (all
selected by default), tagged **New**, **In library** or **Changed**. Only the
selected scripts are imported. If only some are selected, only the fonts they
use are imported.

Entries are matched by `id`. This is why IDs are kept: re-importing your own
backup is safe and does nothing harmful.

| Situation                                   | Default action                                                |
| ------------------------------------------- | ------------------------------------------------------------- |
| `id` not in library                         | Add                                                           |
| `id` in library, identical script + options | Skip (already up to date)                                     |
| `id` in library, contents differ            | Ask: **Keep newer** (by `savedAt`) / **Keep both** / **Skip** |

"Keep both" gives the imported copy a new UUID and adds " (imported)" to its
name. The import review lists the differing scripts, and one choice applies to
all of them. Identical comparison covers `name`, `script` and `options`
(compared with sorted keys). The import dialog also offers a **Replace entire
library** mode for a full restore, which asks for confirmation first because it
overwrites localStorage.

If the script open in the editor is replaced by the import, it is reloaded into
the editor. If the import removes it, it is unloaded. Either way, auto-save
can't overwrite what was just imported.

Fonts are merged as a union, deduplicated by `url` (the same rule as
`saveFont`).

### 4. Report

Show a summary: _"Imported 12 scripts (3 updated, 1 skipped as unchanged, 1
invalid). 2 fonts added."_ List the issues for each entry from step 2.

### Limits

Refuse files over 20 MB and files with more than 1,000 entries, before parsing.
localStorage quota (~5 MB) is the practical ceiling. If `setItem` throws
`QuotaExceededError`, roll back and report it, never write a partial result.

## Single scripts

The app doesn't export single scripts as `.botcscripts` files. The Share button
covers that. A file with one entry in `scripts` is still valid and imports like
any other library file.

Plain `.json` script files are still opened with Upload JSON (script only,
default options), not with Library Import.

## Versioning policy

- **No bump**: adding optional keys, adding new `ScriptOptions` fields (the
  defaults merge handles them), adding top-level sections that old readers can
  safely ignore.
- **Bump `version`**: renaming or removing a key, changing a field's type or
  meaning, or anything an old reader would misread rather than ignore.
- Each bump ships a pure `migrateVn(file) → file(n+1)` function, and readers
  keep every migration indefinitely.

## Future: embedded assets (reserved)

The top-level key `assets` is reserved for an optional self-contained mode. It
would protect backups from hosted logos or fonts disappearing:

```jsonc
"assets": {
  "https://example.com/logo.png": { "mime": "image/png", "data": "<base64>" }
}
```

On import, a URL that fails to load could fall back to its embedded copy. This
is an additive change and needs no version bump.
