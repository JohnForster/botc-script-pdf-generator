import {
  FieldGrid,
  FieldGroup,
  IconButton,
  NumberInput,
  SaveIcon,
  Select,
  TextInput,
  TrashIcon,
} from "../ui";
import {
  DEFAULT_OPTIONS,
  TITLE_FONT_DEFAULTS,
  TitleStyle,
} from "../../types/options";
import { useSavedFonts } from "../../hooks/useSavedFonts";
import { useFontLoadError } from "../../hooks/useFontLoadError";

const TITLE_FONT_OPTIONS = [
  { value: "Alice in Wonderland", label: "Alice in Wonderland" },
  { value: "Anglican", label: "Anglican" },
  { value: "Canterbury Regular", label: "Canterbury" },
  { value: "Utm Agin", label: "Utm Agin" },
  { value: "Waters Gothic", label: "Waters Gothic" },
];

const CUSTOM_PREFIX = "custom:";

const SPACING_FIELDS: {
  key: keyof Pick<
    TitleStyle,
    | "letterSpacingPercent"
    | "wordSpacingPercent"
    | "lineHeight"
    | "backLineHeight"
    | "marginTop"
    | "marginBottom"
  >;
  label: string;
  step: number;
  unit: string;
}[] = [
  {
    key: "letterSpacingPercent",
    label: "Letter spacing",
    step: 0.5,
    unit: "%",
  },
  { key: "wordSpacingPercent", label: "Word spacing", step: 0.5, unit: "%" },
  {
    key: "lineHeight",
    label: "Character sheet line height",
    step: 0.5,
    unit: "mm",
  },
  {
    key: "backLineHeight",
    label: "Back sheet line height",
    step: 0.5,
    unit: "mm",
  },
  { key: "marginTop", label: "Margin top", step: 0.5, unit: "mm" },
  { key: "marginBottom", label: "Margin bottom", step: 0.5, unit: "mm" },
];

interface FontOptionsProps {
  titleStyle: TitleStyle;
  onTitleStyleChange: (changes: Partial<TitleStyle>) => void;
}

export function FontOptions({
  titleStyle,
  onTitleStyleChange,
}: FontOptionsProps) {
  const { savedFonts, saveFont, deleteFont } = useSavedFonts();
  const customUrl = titleStyle.customFontUrl.trim();
  const selectedSavedFont = savedFonts.find((f) => f.url === customUrl);
  const fontLoadError = useFontLoadError(customUrl);

  // Spacing defaults for the selected font (fonts without their own use the
  // app defaults); the font and custom font URL are left alone.
  const spacingDefaults = Object.fromEntries(
    SPACING_FIELDS.map(({ key }) => [
      key,
      TITLE_FONT_DEFAULTS[titleStyle.font]?.[key] ??
        DEFAULT_OPTIONS.titleStyle[key],
    ]),
  ) as Partial<TitleStyle>;
  const isDefault = SPACING_FIELDS.every(
    ({ key }) => titleStyle[key] === spacingDefaults[key],
  );

  const fontOptions = [
    ...TITLE_FONT_OPTIONS,
    ...savedFonts.map((f) => ({
      value: CUSTOM_PREFIX + f.url,
      label: f.name,
    })),
  ];

  const handleFontSelect = (value: string) => {
    if (value.startsWith(CUSTOM_PREFIX)) {
      onTitleStyleChange({ customFontUrl: value.slice(CUSTOM_PREFIX.length) });
    } else {
      // Picking a built-in font replaces a saved custom font selection
      onTitleStyleChange(
        selectedSavedFont
          ? { font: value, customFontUrl: "" }
          : { font: value },
      );
    }
  };

  return (
    <>
      <FieldGroup>
        <Select
          label="Title font"
          value={
            selectedSavedFont
              ? CUSTOM_PREFIX + selectedSavedFont.url
              : titleStyle.font
          }
          options={fontOptions}
          onChange={handleFontSelect}
        >
          {selectedSavedFont && (
            <IconButton
              title="Remove font from saved fonts"
              variant="danger"
              onClick={() => {
                deleteFont(selectedSavedFont.url);
                onTitleStyleChange({ customFontUrl: "" });
              }}
            >
              <TrashIcon />
            </IconButton>
          )}
        </Select>
        <TextInput
          label="Custom font URL"
          value={titleStyle.customFontUrl}
          placeholder="https://example.com/font.ttf"
          onInput={(value) => onTitleStyleChange({ customFontUrl: value })}
          hint="Overrides the title font above."
        >
          {customUrl && !selectedSavedFont && (
            <IconButton
              title="Save custom font to the font list"
              variant="success"
              onClick={() => saveFont(customUrl)}
            >
              <SaveIcon />
            </IconButton>
          )}
          {titleStyle.customFontUrl && (
            <IconButton
              title="Clear custom font URL"
              variant="danger"
              onClick={() => onTitleStyleChange({ customFontUrl: "" })}
            >
              <TrashIcon />
            </IconButton>
          )}
        </TextInput>
        {fontLoadError && (
          <p className="error-message font-load-error" role="alert">
            {fontLoadError}
          </p>
        )}
      </FieldGroup>

      <FieldGroup title="Title spacing">
        <FieldGrid>
          {SPACING_FIELDS.map(({ key, label, step, unit }) => (
            <NumberInput
              key={key}
              label={label}
              value={titleStyle[key]}
              step={step}
              unit={unit}
              onChange={(value) => onTitleStyleChange({ [key]: value })}
            />
          ))}
        </FieldGrid>
        <div className="field-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={isDefault}
            onClick={() => onTitleStyleChange(spacingDefaults)}
          >
            Reset spacing
          </button>
        </div>
      </FieldGroup>
    </>
  );
}
