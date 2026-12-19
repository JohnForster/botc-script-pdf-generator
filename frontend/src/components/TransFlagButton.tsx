import { createPortal } from "preact/compat";
import "./TransFlagButton.css";

/** Placeholder in index.html's static site header, beside the home link */
const SLOT_ID = "site-header-slot";

const STRIPES = ["#5bcefa", "#f5a9b8", "#ffffff", "#f5a9b8", "#5bcefa"];

interface TransFlagButtonProps {
  onApply: () => void;
  onUndo: () => void;
  canUndo: boolean;
}

/**
 * Easter egg: restyles the sheet in trans pride colours, with an undo.
 * Rendered into the site header, which lives outside the app in index.html.
 */
export function TransFlagButton({
  onApply,
  onUndo,
  canUndo,
}: TransFlagButtonProps) {
  const slot = document.getElementById(SLOT_ID);
  if (!slot) return null;

  return createPortal(
    <div className="trans-flag">
      <button
        type="button"
        className="trans-flag-button"
        onClick={onApply}
        title="Trans rights!"
        aria-label="Apply trans pride styling"
      >
        <svg viewBox="0 0 30 20" width="30" height="20" aria-hidden="true">
          {STRIPES.map((fill, i) => (
            <rect key={i} x="0" y={i * 4} width="30" height="4" fill={fill} />
          ))}
        </svg>
      </button>
      {canUndo && (
        <button
          type="button"
          className="trans-flag-undo"
          onClick={onUndo}
          title="Undo trans pride styling"
          aria-label="Undo trans pride styling"
        >
          ↺
        </button>
      )}
    </div>,
    slot,
  );
}
