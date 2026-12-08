import { LogoStyle, ScriptOptions } from "botc-character-sheet";
import { FieldGroup, Slider, Toggle } from "../ui";
import { DEFAULT_LOGO_STYLE } from "../../types/options";

interface LogoOptionsProps {
  options: ScriptOptions;
  onOptionChange: <K extends keyof ScriptOptions>(
    key: K,
    value: ScriptOptions[K],
  ) => void;
}

export function LogoOptions({ options, onOptionChange }: LogoOptionsProps) {
  const { logoStyle } = options;
  const update = <K extends keyof LogoStyle>(key: K, value: LogoStyle[K]) =>
    onOptionChange("logoStyle", { ...logoStyle, [key]: value });
  const isDefault = (
    Object.keys(DEFAULT_LOGO_STYLE) as (keyof LogoStyle)[]
  ).every((key) => logoStyle[key] === DEFAULT_LOGO_STYLE[key]);

  return (
    <>
      <FieldGroup>
        <Toggle
          label="Show logo"
          checked={options.showLogo}
          onChange={(value) => onOptionChange("showLogo", value)}
        />
      </FieldGroup>

      {options.showLogo && (
        <FieldGroup title="Position">
          <Slider
            label="Size"
            value={logoStyle.scale}
            min={0.5}
            max={2.5}
            step={0.05}
            displayValue={`${Math.round(logoStyle.scale * 100)}%`}
            onChange={(value) => update("scale", value)}
          />
          <Slider
            label="Horizontal"
            value={logoStyle.offsetX}
            min={-15}
            max={15}
            step={0.5}
            displayValue={`${logoStyle.offsetX} mm`}
            onChange={(value) => update("offsetX", value)}
          />
          <Slider
            label="Vertical"
            value={logoStyle.offsetY}
            min={-15}
            max={15}
            step={0.5}
            displayValue={`${logoStyle.offsetY} mm`}
            onChange={(value) => update("offsetY", value)}
          />
          <div className="field-actions">
            <button
              type="button"
              className="secondary-button"
              disabled={isDefault}
              onClick={() => onOptionChange("logoStyle", DEFAULT_LOGO_STYLE)}
            >
              Reset position
            </button>
          </div>
        </FieldGroup>
      )}
    </>
  );
}
