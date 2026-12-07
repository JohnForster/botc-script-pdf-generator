import { useMemo, useState } from "preact/hooks";
import type { SavedScript } from "../hooks/useSavedScripts";
import {
  planImport,
  type ConflictChoice,
  type EntryIssues,
  type ImportMode,
  type ImportSummary,
  type ParsedLibraryFile,
} from "../utils/libraryFile";
import {
  LibraryModal,
  ScriptChecklist,
  type ChecklistItem,
} from "./LibraryModal";

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function IssueList({ title, items }: { title: string; items: EntryIssues[] }) {
  if (items.length === 0) return null;
  return (
    <details className="library-import-issues">
      <summary>{title}</summary>
      <ul>
        {items.map((item, i) => (
          <li key={i}>
            <strong>{item.name}</strong>
            <ul>
              {item.messages.map((message, j) => (
                <li key={j}>{message}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </details>
  );
}

interface LibraryImportModalProps {
  fileName: string;
  parsed: ParsedLibraryFile;
  library: SavedScript[];
  onConfirm: (
    entries: SavedScript[],
    mode: ImportMode,
    conflictChoice: ConflictChoice,
  ) => void;
  onCancel: () => void;
}

export function LibraryImportModal({
  fileName,
  parsed,
  library,
  onConfirm,
  onCancel,
}: LibraryImportModalProps) {
  const [selected, setSelected] = useState(
    () => new Set(parsed.entries.map((s) => s.id)),
  );
  const [mode, setMode] = useState<ImportMode>("merge");
  const [conflictChoice, setConflictChoice] = useState<ConflictChoice>("newer");
  const [confirmingReplace, setConfirmingReplace] = useState(false);

  // Status of every script in the file, for the checklist tags
  const fullPlan = useMemo(
    () => planImport(library, parsed.entries),
    [library, parsed.entries],
  );
  const items: ChecklistItem[] = useMemo(() => {
    const status = new Map<string, Pick<ChecklistItem, "tag" | "tagTone">>();
    fullPlan.added.forEach((s) =>
      status.set(s.id, { tag: "New", tagTone: "new" }),
    );
    fullPlan.unchanged.forEach((s) =>
      status.set(s.id, { tag: "In library", tagTone: "same" }),
    );
    fullPlan.conflicts.forEach(({ incoming }) =>
      status.set(incoming.id, { tag: "Changed", tagTone: "changed" }),
    );
    return parsed.entries.map((s) => ({
      id: s.id,
      name: s.name,
      ...status.get(s.id),
    }));
  }, [fullPlan, parsed.entries]);

  const chosen = parsed.entries.filter((s) => selected.has(s.id));
  const conflicts = fullPlan.conflicts.filter(({ incoming }) =>
    selected.has(incoming.id),
  );
  const nothingInFile = parsed.entries.length === 0;

  const handleImport = () => {
    if (mode === "replace" && !confirmingReplace) {
      setConfirmingReplace(true);
      return;
    }
    onConfirm(chosen, mode, conflictChoice);
  };

  return (
    <LibraryModal title="Import scripts" onClose={onCancel}>
      <p className="library-modal-text">
        <strong className="library-modal-filename">{fileName}</strong> contains{" "}
        {plural(parsed.entries.length, "script")}
        {parsed.fonts.length > 0 &&
          ` and ${plural(parsed.fonts.length, "font")}`}
        {parsed.invalid.length > 0 &&
          `, plus ${parsed.invalid.length} invalid (skipped)`}
        .
      </p>

      <IssueList title="Invalid scripts" items={parsed.invalid} />
      <IssueList title="Settings that will be reset" items={parsed.warnings} />

      {!nothingInFile && (
        <>
          <ScriptChecklist
            items={items}
            selected={selected}
            onChange={(next) => {
              setSelected(next);
              setConfirmingReplace(false);
            }}
          />

          <fieldset className="library-import-options">
            <legend>How to import</legend>
            <label>
              <input
                type="radio"
                name="import-mode"
                checked={mode === "merge"}
                onChange={() => {
                  setMode("merge");
                  setConfirmingReplace(false);
                }}
              />
              Add to my library
            </label>
            <label>
              <input
                type="radio"
                name="import-mode"
                checked={mode === "replace"}
                onChange={() => setMode("replace")}
              />
              Replace my entire library
            </label>
          </fieldset>

          {mode === "merge" && conflicts.length > 0 && (
            <fieldset className="library-import-options">
              <legend>
                {plural(conflicts.length, "selected script")}{" "}
                {conflicts.length === 1 ? "differs" : "differ"} from your copy
              </legend>
              <label>
                <input
                  type="radio"
                  name="conflict-choice"
                  checked={conflictChoice === "newer"}
                  onChange={() => setConflictChoice("newer")}
                />
                Keep whichever was saved most recently
              </label>
              <label>
                <input
                  type="radio"
                  name="conflict-choice"
                  checked={conflictChoice === "both"}
                  onChange={() => setConflictChoice("both")}
                />
                Keep both
              </label>
              <label>
                <input
                  type="radio"
                  name="conflict-choice"
                  checked={conflictChoice === "skip"}
                  onChange={() => setConflictChoice("skip")}
                />
                Keep my copies
              </label>
            </fieldset>
          )}

          {mode === "replace" && library.length > 0 && (
            <p className="library-import-warning">
              Your current library ({plural(library.length, "script")}) will be
              replaced by the {plural(chosen.length, "selected script")}.
            </p>
          )}
        </>
      )}

      <div className="library-modal-buttons">
        <button
          className="modal-button modal-button-secondary"
          onClick={onCancel}
        >
          Cancel
        </button>
        {!nothingInFile && (
          <button
            className={`modal-button ${
              mode === "replace"
                ? "library-modal-button-danger"
                : "modal-button-primary"
            }`}
            disabled={chosen.length === 0}
            onClick={handleImport}
          >
            {mode === "merge"
              ? `Import ${plural(chosen.length, "script")}`
              : confirmingReplace
                ? "Yes, replace library"
                : "Replace library"}
          </button>
        )}
      </div>
    </LibraryModal>
  );
}

interface LibraryImportResultProps {
  summary: ImportSummary;
  fontsAdded: number;
  parsed: ParsedLibraryFile;
  onDone: () => void;
}

export function LibraryImportResult({
  summary,
  fontsAdded,
  parsed,
  onDone,
}: LibraryImportResultProps) {
  const parts = [
    summary.added > 0 && `${summary.added} added`,
    summary.updated > 0 && `${summary.updated} updated`,
    summary.unchanged > 0 && `${summary.unchanged} unchanged`,
    summary.skipped > 0 && `${summary.skipped} kept as your copy`,
    summary.removed > 0 && `${summary.removed} removed`,
    parsed.invalid.length > 0 && `${parsed.invalid.length} invalid`,
  ].filter(Boolean);

  return (
    <LibraryModal title="Import complete" onClose={onDone}>
      <p className="library-modal-text">
        Scripts: {parts.length > 0 ? parts.join(", ") : "none"}.
        {fontsAdded > 0 && ` ${plural(fontsAdded, "font")} added.`}
      </p>
      <IssueList title="Invalid scripts" items={parsed.invalid} />
      <IssueList title="Settings that were reset" items={parsed.warnings} />
      <div className="library-modal-buttons">
        <button className="modal-button modal-button-primary" onClick={onDone}>
          Done
        </button>
      </div>
    </LibraryModal>
  );
}

export function LibraryImportError({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  return (
    <LibraryModal title="Couldn't import" onClose={onClose}>
      <p className="library-modal-text" role="alert">
        {message}
      </p>
      <div className="library-modal-buttons">
        <button
          className="modal-button modal-button-secondary"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </LibraryModal>
  );
}
