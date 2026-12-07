import { useRef, useState } from "preact/hooks";
import type { SavedScript } from "../hooks/useSavedScripts";
import { loadSavedFonts, type SavedFont } from "../hooks/useSavedFonts";
import { downloadBlob } from "../utils/downloadFile";
import {
  BOTCSCRIPTS_EXTENSION,
  exportLibrary,
  fontsForSelection,
  LibraryFileError,
  MAX_FILE_BYTES,
  parseLibraryFile,
  type ConflictChoice,
  type ImportMode,
  type ImportSummary,
  type ParsedLibraryFile,
} from "../utils/libraryFile";
import {
  LibraryImportError,
  LibraryImportModal,
  LibraryImportResult,
} from "./LibraryImport";
import { LibraryExportModal } from "./LibraryExport";
import "./SavedScriptsPanel.css";

type ImportState =
  | { step: "idle" }
  | { step: "error"; message: string }
  | { step: "review"; fileName: string; parsed: ParsedLibraryFile }
  | {
      step: "done";
      summary: ImportSummary;
      fontsAdded: number;
      parsed: ParsedLibraryFile;
    };

interface SavedScriptsPanelProps {
  savedScripts: SavedScript[];
  activeScriptId: string | null;
  /** Show the script in the preview, keeping the library open */
  onLoad: (saved: SavedScript) => void;
  /** Load the script and switch back to the editing controls */
  onEdit: (saved: SavedScript) => void;
  onDelete: (id: string) => void;
  /** Applies an import to the library. Throws if it can't be saved. */
  onImport: (
    entries: SavedScript[],
    fonts: SavedFont[],
    mode: ImportMode,
    conflictChoice: ConflictChoice,
  ) => { summary: ImportSummary; fontsAdded: number };
  onClose: () => void;
}

function getScriptColour(saved: SavedScript): string | string[] | null {
  for (const element of saved.script) {
    if (
      typeof element === "object" &&
      element !== null &&
      "id" in element &&
      element.id === "_meta"
    ) {
      const colour = (element as Record<string, unknown>).colour;
      if (typeof colour === "string") return colour;
      if (Array.isArray(colour) && colour.length > 0) return colour as string[];
    }
  }
  return null;
}

function colourCssVar(colour: string | string[] | null): string | undefined {
  if (!colour) return undefined;
  if (typeof colour === "string") return colour;
  return `linear-gradient(to bottom, ${colour.join(", ")})`;
}

export function SavedScriptsPanel({
  savedScripts,
  activeScriptId,
  onLoad,
  onEdit,
  onDelete,
  onImport,
  onClose,
}: SavedScriptsPanelProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [importState, setImportState] = useState<ImportState>({
    step: "idle",
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showExport, setShowExport] = useState(false);

  const handleExport = (chosen: SavedScript[]) => {
    const fonts = fontsForSelection(chosen, savedScripts, loadSavedFonts());
    const { blob, filename } = exportLibrary(chosen, fonts);
    downloadBlob(blob, filename);
    setShowExport(false);
  };

  const handleFileChosen = async (event: Event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // Reset so choosing the same file again still fires a change event
    input.value = "";
    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      setImportState({
        step: "error",
        message: "This file is too large to import (the limit is 20 MB).",
      });
      return;
    }
    try {
      const parsed = parseLibraryFile(await file.text());
      setImportState({ step: "review", fileName: file.name, parsed });
    } catch (err) {
      setImportState({
        step: "error",
        message:
          err instanceof LibraryFileError
            ? err.message
            : "This file couldn't be read.",
      });
    }
  };

  const handleConfirmImport = (
    parsed: ParsedLibraryFile,
    entries: SavedScript[],
    mode: ImportMode,
    conflictChoice: ConflictChoice,
  ) => {
    try {
      const fonts = fontsForSelection(entries, parsed.entries, parsed.fonts);
      const result = onImport(entries, fonts, mode, conflictChoice);
      setImportState({ step: "done", ...result, parsed });
    } catch (err) {
      console.error("Library import failed:", err);
      setImportState({
        step: "error",
        message:
          "There isn't enough browser storage to import this file. Your library hasn't been changed.",
      });
    }
  };

  const resetImport = () => setImportState({ step: "idle" });

  return (
    <div className="saved-scripts-panel">
      <div className="saved-scripts-header">
        <h2 className="saved-scripts-title">Library</h2>
        <div className="saved-scripts-header-actions">
          <button
            className="saved-scripts-header-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={importState.step === "review"}
            title="Import a .botcscripts library file"
          >
            Import
          </button>
          <button
            className="saved-scripts-header-button"
            onClick={() => setShowExport(true)}
            disabled={savedScripts.length === 0}
            title="Export your library as a .botcscripts file"
          >
            Export
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept={`${BOTCSCRIPTS_EXTENSION},.json,.json5`}
            onChange={handleFileChosen}
            className="file-input"
          />
          <button
            className="saved-scripts-close"
            onClick={onClose}
            aria-label="Back to controls"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {showExport && (
        <LibraryExportModal
          library={savedScripts}
          onExport={handleExport}
          onClose={() => setShowExport(false)}
        />
      )}

      {importState.step === "error" && (
        <LibraryImportError
          message={importState.message}
          onClose={resetImport}
        />
      )}

      {importState.step === "review" && (
        <LibraryImportModal
          fileName={importState.fileName}
          parsed={importState.parsed}
          library={savedScripts}
          onConfirm={(entries, mode, choice) =>
            handleConfirmImport(importState.parsed, entries, mode, choice)
          }
          onCancel={resetImport}
        />
      )}

      {importState.step === "done" && (
        <LibraryImportResult
          summary={importState.summary}
          fontsAdded={importState.fontsAdded}
          parsed={importState.parsed}
          onDone={resetImport}
        />
      )}

      {savedScripts.length === 0 && (
        <p className="saved-scripts-empty">
          Your library is empty. Save a script, or import a{" "}
          {BOTCSCRIPTS_EXTENSION} file.
        </p>
      )}

      <ul className="saved-scripts-list">
        {savedScripts.map((saved) => {
          const colourValue = colourCssVar(getScriptColour(saved));
          const isActive = saved.id === activeScriptId;
          return (
            <li
              key={saved.id}
              className={`saved-script-item ${isActive ? "active" : ""}`}
              style={
                colourValue
                  ? ({ "--script-colour": colourValue } as Record<
                      string,
                      string
                    >)
                  : undefined
              }
              onClick={() => {
                if (confirmingId !== saved.id) onLoad(saved);
              }}
            >
              {confirmingId === saved.id ? (
                <div
                  className="saved-script-confirm"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="saved-script-confirm-text">Delete?</span>
                  <div className="saved-script-confirm-buttons">
                    <button
                      className="saved-script-confirm-delete"
                      onClick={() => {
                        onDelete(saved.id);
                        setConfirmingId(null);
                      }}
                    >
                      Delete
                    </button>
                    <button
                      className="saved-script-confirm-cancel"
                      onClick={() => setConfirmingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="saved-script-info">
                    <span className="saved-script-name">{saved.name}</span>
                    <span className="saved-script-date">
                      {new Date(saved.savedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="saved-script-actions">
                    <button
                      className="saved-script-edit"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit(saved);
                      }}
                      aria-label={`Edit ${saved.name}`}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                      </svg>
                    </button>
                    <button
                      className="saved-script-delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmingId(saved.id);
                      }}
                      aria-label={`Delete ${saved.name}`}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
