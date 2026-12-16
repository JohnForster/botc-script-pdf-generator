import type { SavedScript } from "../hooks/useSavedScripts";
import {
  loadSavedFonts,
  writeSavedFonts,
  type SavedFont,
} from "../hooks/useSavedFonts";
import {
  applyImport,
  mergeFonts,
  type ConflictChoice,
  type ImportMode,
  type ImportSummary,
} from "./libraryFile";

export interface LibraryImportRequest {
  library: SavedScript[];
  entries: SavedScript[];
  fonts: SavedFont[];
  mode: ImportMode;
  conflictChoice: ConflictChoice;
  /** Saves the new library; must throw if it can't be stored */
  saveLibrary: (library: SavedScript[]) => void;
}

/**
 * Imports scripts and fonts into the library. Both writes throw if storage
 * is full, so the fonts are put back if the library can't be saved and
 * nothing is half-imported.
 */
export function importIntoLibrary({
  library,
  entries,
  fonts,
  mode,
  conflictChoice,
  saveLibrary,
}: LibraryImportRequest): {
  library: SavedScript[];
  summary: ImportSummary;
  fontsAdded: number;
} {
  const { library: nextLibrary, summary } = applyImport(
    library,
    entries,
    mode,
    conflictChoice,
  );
  const previousFonts = loadSavedFonts();
  const { fonts: nextFonts, added: fontsAdded } = mergeFonts(
    previousFonts,
    fonts,
  );

  if (fontsAdded > 0) writeSavedFonts(nextFonts);
  try {
    saveLibrary(nextLibrary);
  } catch (err) {
    if (fontsAdded > 0) writeSavedFonts(previousFonts);
    throw err;
  }

  return { library: nextLibrary, summary, fontsAdded };
}
