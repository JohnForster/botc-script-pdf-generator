import { useState, useEffect } from "preact/hooks";
import type { Script } from "botc-script-checker";
import type { ParsedScript, ScriptOptions } from "botc-character-sheet";
import type { SavedScript, useSavedScripts } from "./useSavedScripts";
import type { SavedFont } from "./useSavedFonts";
import type { ConflictChoice, ImportMode } from "../utils/libraryFile";
import { importIntoLibrary } from "../utils/libraryImport";

interface UseLibraryActionsProps {
  library: ReturnType<typeof useSavedScripts>;
  script: ParsedScript | null;
  rawScript: Script | null;
  options: ScriptOptions;
  loadScript: (script: Script) => void;
  restoreOptions: (options: unknown) => void;
}

/**
 * Connects the editor to the script library: opening, saving, deleting and
 * importing entries, and auto-saving the open entry as it's edited.
 */
export function useLibraryActions({
  library,
  script,
  rawScript,
  options,
  loadScript,
  restoreOptions,
}: UseLibraryActionsProps) {
  const {
    savedScripts,
    activeScriptId,
    createEntry,
    updateActiveScript,
    loadSavedScript,
    unloadActiveScript,
    replaceLibrary,
  } = library;
  const [showLibrary, setShowLibrary] = useState(false);

  useEffect(() => {
    if (!rawScript) return;
    updateActiveScript(rawScript, options, script?.metadata?.name || "");
  }, [rawScript, options, updateActiveScript]);

  const openEntry = (saved: SavedScript) => {
    loadScript(saved.script);
    restoreOptions(saved.options);
    loadSavedScript(saved.id);
  };

  const editEntry = (saved: SavedScript) => {
    // Already previewing it from the library, so just switch view
    if (saved.id !== activeScriptId) openEntry(saved);
    setShowLibrary(false);
  };

  const saveToLibrary = () => {
    if (!rawScript || !script) return;
    createEntry(rawScript, options, script.metadata?.name || "Untitled Script");
  };

  const importLibrary = (
    entries: SavedScript[],
    fonts: SavedFont[],
    mode: ImportMode,
    conflictChoice: ConflictChoice,
  ) => {
    const result = importIntoLibrary({
      library: savedScripts,
      entries,
      fonts,
      mode,
      conflictChoice,
      saveLibrary: replaceLibrary,
    });

    // Keep the editor in step with the script that is open, so auto-save
    // doesn't overwrite what was just imported
    if (activeScriptId) {
      const before = savedScripts.find((s) => s.id === activeScriptId);
      const after = result.library.find((s) => s.id === activeScriptId);
      if (!after) unloadActiveScript();
      else if (after !== before) openEntry(after);
    }

    return { summary: result.summary, fontsAdded: result.fontsAdded };
  };

  return {
    showLibrary,
    openLibrary: () => setShowLibrary(true),
    closeLibrary: () => setShowLibrary(false),
    openEntry,
    editEntry,
    saveToLibrary,
    importLibrary,
  };
}
