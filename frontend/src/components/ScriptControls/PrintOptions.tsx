import { ScriptOptions } from "botc-character-sheet";
import { FieldGrid, FieldGroup, NumberInput, Select } from "../ui";
import { PaperType } from "../../types/options";

function getPaperType(width: number): PaperType {
  return width === 216 ? "Letter" : "A4";
}

interface PrintOptionsProps {
  options: ScriptOptions;
  onOptionChange: <K extends keyof ScriptOptions>(
    key: K,
    value: ScriptOptions[K],
  ) => void;
}

export function PrintOptions({ options, onOptionChange }: PrintOptionsProps) {
  const paperType = getPaperType(options.dimensions.width);

  const handlePaperChange = (paper: PaperType) => {
    if (paper === "A4") {
      onOptionChange("dimensions", {
        ...options.dimensions,
        width: 210,
        height: 297,
      });
    } else {
      onOptionChange("dimensions", {
        ...options.dimensions,
        width: 216,
        height: 279,
      });
    }
  };

  return (
    <>
      <FieldGroup>
        <Select
          label="Paper"
          value={paperType}
          options={[
            { value: "A4", label: "A4" },
            { value: "Letter", label: "Letter" },
          ]}
          onChange={(value) => handlePaperChange(value as PaperType)}
        />
        <NumberInput
          label="Character sheets"
          value={options.numberOfCharacterSheets}
          min={1}
          unit="copies"
          onChange={(value) =>
            onOptionChange("numberOfCharacterSheets", Math.max(1, value))
          }
        />
      </FieldGroup>

      <FieldGroup title="Margins">
        <FieldGrid>
          <NumberInput
            label="Print margin"
            value={options.dimensions.margin}
            min={0}
            unit="mm"
            onChange={(value) =>
              onOptionChange("dimensions", {
                ...options.dimensions,
                margin: Math.max(0, value),
              })
            }
          />
          <NumberInput
            label="Bleed"
            value={options.dimensions.bleed}
            min={0}
            unit="mm"
            onChange={(value) =>
              onOptionChange("dimensions", {
                ...options.dimensions,
                bleed: Math.max(0, value),
              })
            }
          />
        </FieldGrid>
        <p className="section-hint">
          For professional printing, try 2 mm margin and 3 mm bleed.
        </p>
      </FieldGroup>
    </>
  );
}
