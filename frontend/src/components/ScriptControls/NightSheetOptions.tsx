import { ScriptOptions } from "botc-character-sheet";
import { FieldGroup, Select, Toggle } from "../ui";
import { APPEARANCE_OPTIONS } from "./CharacterSheetOptions";
import { AppearanceLevel } from "../../types/options";

interface NightSheetOptionsProps {
  options: ScriptOptions;
  onOptionChange: <K extends keyof ScriptOptions>(
    key: K,
    value: ScriptOptions[K],
  ) => void;
}

export function NightSheetOptions({
  options,
  onOptionChange,
}: NightSheetOptionsProps) {
  return (
    <>
      <FieldGroup>
        <Select
          label="Sizing"
          value={options.nightSheetAppearance}
          options={APPEARANCE_OPTIONS}
          onChange={(value) =>
            onOptionChange("nightSheetAppearance", value as AppearanceLevel)
          }
        />
      </FieldGroup>

      <FieldGroup title="Side column">
        <Toggle
          label="Show Travellers"
          checked={options.nightSheetTravellers}
          onChange={(value) => onOptionChange("nightSheetTravellers", value)}
        />
        <Toggle
          label="Show Fabled & Loric"
          checked={options.nightSheetFabledAndLoric}
          onChange={(value) =>
            onOptionChange("nightSheetFabledAndLoric", value)
          }
        />
        <Toggle
          label="Show jinxes"
          checked={options.nightSheetJinxes}
          onChange={(value) => onOptionChange("nightSheetJinxes", value)}
        />
      </FieldGroup>
    </>
  );
}
