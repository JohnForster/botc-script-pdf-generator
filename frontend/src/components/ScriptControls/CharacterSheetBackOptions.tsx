import { ScriptOptions } from "botc-character-sheet";
import { FieldGroup, Toggle } from "../ui";

interface CharacterSheetBackOptionsProps {
  options: ScriptOptions;
  onOptionChange: <K extends keyof ScriptOptions>(
    key: K,
    value: ScriptOptions[K],
  ) => void;
}

export function CharacterSheetBackOptions({
  options,
  onOptionChange,
}: CharacterSheetBackOptionsProps) {
  return (
    <FieldGroup
      title={options.overleaf === "infoSheet" ? "Info sheet" : "Backing sheet"}
    >
      <Toggle
        label="Include night order"
        checked={options.displayNightOrder}
        onChange={(value) => onOptionChange("displayNightOrder", value)}
      />
      <Toggle
        label="Include player counts"
        checked={options.displayPlayerCounts}
        onChange={(value) => onOptionChange("displayPlayerCounts", value)}
      />
      {options.overleaf === "backingSheet" && (
        <Toggle
          label="Shrink minor words"
          checked={options.formatMinorWords}
          onChange={(value) => onOptionChange("formatMinorWords", value)}
        />
      )}
    </FieldGroup>
  );
}
