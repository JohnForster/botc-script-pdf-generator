import type { ComponentChildren } from "preact";
import { useEffect } from "preact/hooks";
import { createPortal } from "preact/compat";

interface LibraryModalProps {
  title: string;
  onClose: () => void;
  children: ComponentChildren;
}

/**
 * Modal shell for the library import/export dialogs. Rendered into
 * document.body: the library panel lives inside `.controls`, whose
 * `position: sticky` creates a stacking context that would otherwise put the
 * modal behind the sheet preview.
 */
export function LibraryModal({ title, onClose, children }: LibraryModalProps) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content library-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="library-modal-title">{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export interface ChecklistItem {
  id: string;
  name: string;
  /** Short status label shown next to the name */
  tag?: string;
  tagTone?: "new" | "same" | "changed";
}

interface ScriptChecklistProps {
  items: ChecklistItem[];
  selected: Set<string>;
  onChange: (selected: Set<string>) => void;
}

export function ScriptChecklist({
  items,
  selected,
  onChange,
}: ScriptChecklistProps) {
  const selectedCount = items.filter((item) => selected.has(item.id)).length;
  const allSelected = items.length > 0 && selectedCount === items.length;
  const someSelected = selectedCount > 0 && !allSelected;

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  };

  const toggleAll = () =>
    onChange(allSelected ? new Set() : new Set(items.map((item) => item.id)));

  return (
    <div className="script-checklist">
      <label className="script-checklist-all">
        <input
          type="checkbox"
          checked={allSelected}
          ref={(el) => {
            if (el) el.indeterminate = someSelected;
          }}
          onChange={toggleAll}
        />
        <span>Select all</span>
        <span className="script-checklist-count">
          {selectedCount} of {items.length} selected
        </span>
      </label>
      <ul className="script-checklist-items">
        {items.map((item) => (
          <li key={item.id}>
            <label>
              <input
                type="checkbox"
                checked={selected.has(item.id)}
                onChange={() => toggle(item.id)}
              />
              <span className="script-checklist-name">{item.name}</span>
              {item.tag && (
                <span className={`script-checklist-tag ${item.tagTone ?? ""}`}>
                  {item.tag}
                </span>
              )}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
