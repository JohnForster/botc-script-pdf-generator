import { Select } from "../ui";
import { TitleStyle } from "../../types/options";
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

const TrashIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>
);

const SaveIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
    <polyline points="17 21 17 13 7 13 7 21"></polyline>
    <polyline points="7 3 7 8 15 8"></polyline>
  </svg>
);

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
      <Select
        label="Title Font"
        value={
          selectedSavedFont
            ? CUSTOM_PREFIX + selectedSavedFont.url
            : titleStyle.font
        }
        options={fontOptions}
        onChange={handleFontSelect}
      >
        {selectedSavedFont && (
          <button
            type="button"
            className="delete-button"
            onClick={() => {
              deleteFont(selectedSavedFont.url);
              onTitleStyleChange({ customFontUrl: "" });
            }}
            title="Remove font from saved fonts"
          >
            <TrashIcon />
          </button>
        )}
      </Select>
      <div>
        <div className="form-control">
          <label className="form-control-label">
            <span className="form-control-text">Custom Font URL</span>
            <input
              type="text"
              value={titleStyle.customFontUrl}
              placeholder="https://example.com/font.ttf"
              onInput={(e) =>
                onTitleStyleChange({
                  customFontUrl: (e.target as HTMLInputElement).value,
                })
              }
              className="text-input"
            />
          </label>
          {customUrl && !selectedSavedFont && (
            <button
              type="button"
              className="delete-button font-save-button"
              onClick={() => saveFont(customUrl)}
              title="Save custom font to the font list"
            >
              <SaveIcon />
            </button>
          )}
          {titleStyle.customFontUrl && (
            <button
              type="button"
              className="delete-button"
              onClick={() => onTitleStyleChange({ customFontUrl: "" })}
              title="Clear custom font URL"
            >
              <TrashIcon />
            </button>
          )}
        </div>
        <p className="print-options-hint">
          Overrides the font selection above.
        </p>
        {fontLoadError && (
          <p className="error-message font-load-error" role="alert">
            {fontLoadError}
          </p>
        )}
      </div>
      <div className="form-control">
        <label className="form-control-label">
          <span className="form-control-text">Letter Spacing (mm)</span>
          <input
            type="number"
            value={titleStyle.letterSpacing}
            step={0.1}
            onInput={(e) =>
              onTitleStyleChange({
                letterSpacing:
                  parseFloat((e.target as HTMLInputElement).value) || 0,
              })
            }
            className="text-input"
            style={{ width: "80px" }}
          />
        </label>
      </div>
      <div className="form-control">
        <label className="form-control-label">
          <span className="form-control-text">Word Spacing (mm)</span>
          <input
            type="number"
            value={titleStyle.wordSpacing}
            step={0.1}
            onInput={(e) =>
              onTitleStyleChange({
                wordSpacing:
                  parseFloat((e.target as HTMLInputElement).value) || 0,
              })
            }
            className="text-input"
            style={{ width: "80px" }}
          />
        </label>
      </div>
      <div className="form-control">
        <label className="form-control-label">
          <span className="form-control-text">Line Height (mm)</span>
          <input
            type="number"
            value={titleStyle.lineHeight}
            step={0.5}
            onInput={(e) =>
              onTitleStyleChange({
                lineHeight:
                  parseFloat((e.target as HTMLInputElement).value) || 0,
              })
            }
            className="text-input"
            style={{ width: "80px" }}
          />
        </label>
      </div>
      <div className="form-control">
        <label className="form-control-label">
          <span className="form-control-text">Back Line Height (mm)</span>
          <input
            type="number"
            value={titleStyle.backLineHeight}
            step={0.5}
            onInput={(e) =>
              onTitleStyleChange({
                backLineHeight:
                  parseFloat((e.target as HTMLInputElement).value) || 0,
              })
            }
            className="text-input"
            style={{ width: "80px" }}
          />
        </label>
      </div>
      <div className="form-control">
        <label className="form-control-label">
          <span className="form-control-text">Margin Top (mm)</span>
          <input
            type="number"
            value={titleStyle.marginTop}
            step={0.5}
            onInput={(e) =>
              onTitleStyleChange({
                marginTop:
                  parseFloat((e.target as HTMLInputElement).value) || 0,
              })
            }
            className="text-input"
            style={{ width: "80px" }}
          />
        </label>
      </div>
      <div className="form-control">
        <label className="form-control-label">
          <span className="form-control-text">Margin Bottom (mm)</span>
          <input
            type="number"
            value={titleStyle.marginBottom}
            step={0.5}
            onInput={(e) =>
              onTitleStyleChange({
                marginBottom:
                  parseFloat((e.target as HTMLInputElement).value) || 0,
              })
            }
            className="text-input"
            style={{ width: "80px" }}
          />
        </label>
      </div>
    </>
  );
}
