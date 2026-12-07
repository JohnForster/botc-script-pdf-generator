import { useState } from "preact/hooks";
import type { SavedScript } from "../hooks/useSavedScripts";
import { LibraryModal, ScriptChecklist } from "./LibraryModal";

interface LibraryExportModalProps {
  library: SavedScript[];
  onExport: (selected: SavedScript[]) => void;
  onClose: () => void;
}

export function LibraryExportModal({
  library,
  onExport,
  onClose,
}: LibraryExportModalProps) {
  const [selected, setSelected] = useState(
    () => new Set(library.map((s) => s.id)),
  );
  const chosen = library.filter((s) => selected.has(s.id));

  return (
    <LibraryModal title="Export scripts" onClose={onClose}>
      <p className="library-modal-text">
        Choose the scripts to save in a .botcscripts file. Their settings are
        included.
      </p>
      <ScriptChecklist
        items={library.map((s) => ({ id: s.id, name: s.name }))}
        selected={selected}
        onChange={setSelected}
      />
      <div className="library-modal-buttons">
        <button
          className="modal-button modal-button-secondary"
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          className="modal-button modal-button-primary"
          disabled={chosen.length === 0}
          onClick={() => onExport(chosen)}
        >
          Export {chosen.length} {chosen.length === 1 ? "script" : "scripts"}
        </button>
      </div>
    </LibraryModal>
  );
}
