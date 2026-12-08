import { ScriptOptions } from "botc-character-sheet";
import {
  FieldGroup,
  IconButton,
  Select,
  TextInput,
  Toggle,
  TrashIcon,
} from "../ui";
import { ColorPicker } from "./ColorPicker";
import { LanguageSelect } from "./LanguageSelect";
import { DEFAULT_OPTIONS } from "../../types/options";

interface AppearanceOptionsProps {
  options: ScriptOptions;
  onOptionChange: <K extends keyof ScriptOptions>(
    key: K,
    value: ScriptOptions[K],
  ) => void;
  onColorChange: (color: string | string[]) => void;
  onColorArrayChange: (index: number, color: string) => void;
  onAddColor: () => void;
  onRemoveColor: (index: number) => void;
  onLogoChange: (logo: string) => void;
}

export function AppearanceOptions({
  options,
  onOptionChange,
  onColorChange,
  onColorArrayChange,
  onAddColor,
  onRemoveColor,
  onLogoChange,
}: AppearanceOptionsProps) {
  return (
    <>
      <FieldGroup>
        <Select
          label="Script type"
          value={options.teensy ? "teensy" : "normal"}
          options={[
            { value: "normal", label: "Normal" },
            { value: "teensy", label: "Teensy" },
          ]}
          onChange={(value) => onOptionChange("teensy", value === "teensy")}
        />
        <ColorPicker
          color={options.color}
          onColorChange={onColorChange}
          onColorArrayChange={onColorArrayChange}
          onAddColor={onAddColor}
          onRemoveColor={onRemoveColor}
        />
        <TextInput
          label="Logo URL"
          value={options.logo}
          placeholder="https://example.com/logo.png"
          onInput={onLogoChange}
        >
          {options.logo && (
            <IconButton
              title="Clear logo"
              variant="danger"
              onClick={() => onLogoChange("")}
            >
              <TrashIcon />
            </IconButton>
          )}
        </TextInput>
        {options.iconUrlTemplate !== DEFAULT_OPTIONS.iconUrlTemplate && (
          <TextInput
            label="Icon URL"
            value={options.iconUrlTemplate}
            placeholder="https://example.com/icons/{id}.png"
            onInput={(value) => onOptionChange("iconUrlTemplate", value)}
            hint={
              <>
                Set by script metadata. <code>{"{id}"}</code> is replaced with
                the character ID.
              </>
            }
          />
        )}
        <LanguageSelect options={options} onOptionChange={onOptionChange} />
      </FieldGroup>

      <FieldGroup title="Output">
        <Toggle
          label="Include night sheet"
          checked={options.showNightSheet}
          onChange={(value) => onOptionChange("showNightSheet", value)}
        />
      </FieldGroup>
    </>
  );
}
