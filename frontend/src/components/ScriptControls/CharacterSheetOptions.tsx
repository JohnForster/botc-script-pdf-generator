import { ScriptOptions } from "botc-character-sheet";
import { FieldGroup, Toggle, Select, Slider } from "../ui";
import { TitleShadowSlider } from "./TitleShadowSlider";
import { CharacterSheetBackOptions } from "./CharacterSheetBackOptions";
import {
  APPEARANCE_LABELS,
  APPEARANCE_LEVELS,
  AppearanceLevel,
  OverleafType,
} from "../../types/options";

export const APPEARANCE_OPTIONS = APPEARANCE_LEVELS.map((value) => ({
  value,
  label: APPEARANCE_LABELS[value],
}));

export type InlineJinxIconsMode = "none" | "primary" | "both";

interface CharacterSheetOptionsProps {
  options: ScriptOptions;
  onOptionChange: <K extends keyof ScriptOptions>(
    key: K,
    value: ScriptOptions[K],
  ) => void;
}

export function CharacterSheetOptions({
  options,
  onOptionChange,
}: CharacterSheetOptionsProps) {
  return (
    <>
      <FieldGroup>
        <Select
          label="Overleaf"
          value={options.overleaf}
          options={[
            { value: "backingSheet", label: "Backing Sheet" },
            { value: "infoSheet", label: "Info Sheet" },
            { value: "none", label: "None" },
          ]}
          onChange={(value) =>
            onOptionChange("overleaf", value as OverleafType)
          }
        />
        <Select
          label="Sizing"
          value={options.appearance}
          options={APPEARANCE_OPTIONS}
          onChange={(value) =>
            onOptionChange("appearance", value as AppearanceLevel)
          }
        />
        <Slider
          label="Icon scale"
          value={options.iconScale}
          min={0.5}
          max={3}
          step={0.1}
          displayValue={`${options.iconScale.toFixed(1)}×`}
          onChange={(value) => onOptionChange("iconScale", value)}
        />
      </FieldGroup>

      <FieldGroup title="Display">
        <Toggle
          label="Show title"
          checked={options.showTitle}
          onChange={(value) => onOptionChange("showTitle", value)}
        />
        <Toggle
          label="Solid title"
          checked={options.solidTitle}
          onChange={(value) => onOptionChange("solidTitle", value)}
        />
        <TitleShadowSlider
          color={options.titleShadowColor}
          onChange={(value) => onOptionChange("titleShadowColor", value)}
        />
        <Toggle
          label="Show author"
          checked={options.showAuthor}
          onChange={(value) => onOptionChange("showAuthor", value)}
        />
        <Toggle
          label="Show swirls"
          checked={options.showSwirls}
          onChange={(value) => onOptionChange("showSwirls", value)}
        />
        <Toggle
          label="Show Fabled & Loric"
          checked={options.showFabledAndLoric}
          onChange={(value) => onOptionChange("showFabledAndLoric", value)}
        />
      </FieldGroup>

      <FieldGroup title="Jinxes">
        <Toggle
          label="Show jinxes"
          checked={options.showJinxes}
          onChange={(value) => onOptionChange("showJinxes", value)}
        />
        <Toggle
          label="Use old jinxes"
          checked={options.useOldJinxes}
          onChange={(value) => onOptionChange("useOldJinxes", value)}
        />
        <Select
          label="Inline icons"
          value={options.inlineJinxIcons}
          options={[
            { value: "none", label: "None" },
            { value: "primary", label: "Primary character only" },
            { value: "both", label: "Both characters" },
          ]}
          onChange={(value) =>
            onOptionChange("inlineJinxIcons", value as InlineJinxIconsMode)
          }
        />
      </FieldGroup>

      {options.overleaf !== "none" && (
        <CharacterSheetBackOptions
          options={options}
          onOptionChange={onOptionChange}
        />
      )}
    </>
  );
}
