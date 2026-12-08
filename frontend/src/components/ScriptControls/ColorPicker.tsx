import { randomColor } from "../../types/options";
import { Field, IconButton, CloseIcon, PlusIcon } from "../ui";

interface ColorPickerProps {
  color: string | string[];
  onColorChange: (color: string | string[]) => void;
  onColorArrayChange: (index: number, color: string) => void;
  onAddColor: () => void;
  onRemoveColor: (index: number) => void;
}

export function ColorPicker({
  color,
  onColorChange,
  onColorArrayChange,
  onAddColor,
  onRemoveColor,
}: ColorPickerProps) {
  const isGradient = Array.isArray(color);
  const colors = isGradient ? color : [color];
  const setColor = (index: number, value: string) =>
    isGradient ? onColorArrayChange(index, value) : onColorChange(value);

  return (
    <Field label={isGradient ? "Gradient" : "Colour select"}>
      <div className="color-list">
        {colors.map((c, index) => (
          <div key={index} className="color-row">
            <input
              type="color"
              value={c}
              onInput={(e) =>
                setColor(index, (e.target as HTMLInputElement).value)
              }
              className="color-swatch"
              aria-label={`Colour ${index + 1}`}
            />
            <span className="color-hex">{c.toUpperCase()}</span>
            <IconButton
              title="Randomise this colour"
              onClick={() => setColor(index, randomColor())}
            >
              <span className="icon-button-emoji">🎲</span>
            </IconButton>
            {colors.length > 1 && (
              <IconButton
                title="Remove this colour"
                variant="danger"
                onClick={() => onRemoveColor(index)}
              >
                <CloseIcon />
              </IconButton>
            )}
          </div>
        ))}
        {isGradient && (
          <button type="button" className="text-button" onClick={onAddColor}>
            <PlusIcon />
            Add colour
          </button>
        )}
      </div>
    </Field>
  );
}
