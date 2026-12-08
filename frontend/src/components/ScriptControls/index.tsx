import { ScriptOptions } from "botc-character-sheet";
import type { ValidationIssue } from "../../types/validation";
import { CollapsibleSection } from "../ui";
import { UploadSection } from "./UploadSection";
import { AppearanceOptions } from "./AppearanceOptions";
import { FontOptions } from "./FontOptions";
import { LogoOptions } from "./LogoOptions";
import { CharacterSheetOptions } from "./CharacterSheetOptions";
import { CharacterSheetBackOptions } from "./CharacterSheetBackOptions";
import { NightSheetOptions } from "./NightSheetOptions";
import { PrintOptions } from "./PrintOptions";
import { ActionButtons } from "./ActionButtons";
import { ScriptIssues } from "./ScriptIssues";
import { ScriptEditor } from "../ScriptEditor";
import { FEEDBACK_FORM_URL } from "../../utils/feedback";

interface ScriptControlsProps {
  hasScript: boolean;
  options: ScriptOptions;
  isScriptSorted: boolean;
  scriptText: string;
  error: string | null;
  onFileUpload: (event: Event) => void;
  onPasteButtonClick: () => void;
  onLoadExample: () => void;
  onLoadExampleTeensyville: () => void;
  onColorChange: (color: string | string[]) => void;
  onColorArrayChange: (index: number, color: string) => void;
  onAddColor: () => void;
  onRemoveColor: (index: number) => void;
  onLogoChange: (logo: string) => void;
  onOptionChange: <K extends keyof ScriptOptions>(
    key: K,
    value: ScriptOptions[K],
  ) => void;
  onSort: () => void;
  onGeneratePDF: () => void;
  onGenerateImages: () => void;
  onPrint: () => void;
  onShare: () => void;
  isSharing: boolean;
  shareUrl: string | null;
  shareError: string | null;
  onScriptChange: (text: string) => void;
  onSave: () => void;
  savedScriptsCount: number;
  onShowLibrary: () => void;
  onSaveToLibrary: () => void;
  issues: ValidationIssue[];
}

export function ScriptControls({
  hasScript,
  options,
  isScriptSorted,
  scriptText,
  error,
  issues,
  onFileUpload,
  onPasteButtonClick,
  onLoadExample,
  onLoadExampleTeensyville,
  onColorChange,
  onColorArrayChange,
  onAddColor,
  onRemoveColor,
  onLogoChange,
  onOptionChange,
  onSort,
  onGeneratePDF,
  onGenerateImages,
  onPrint,
  onShare,
  isSharing,
  shareUrl,
  shareError,
  onScriptChange,
  onSave,
  savedScriptsCount,
  onShowLibrary,
  onSaveToLibrary,
}: ScriptControlsProps) {
  return (
    <>
      <h1 className="app-title">
        Blood on the Clocktower Fancy Script Generator
      </h1>

      <div className="control-panel">
        <UploadSection
          hasScript={hasScript}
          onFileUpload={onFileUpload}
          onPasteButtonClick={onPasteButtonClick}
          onLoadExample={onLoadExample}
          onLoadExampleTeensyville={onLoadExampleTeensyville}
          savedScriptsCount={savedScriptsCount}
          onShowLibrary={onShowLibrary}
        />

        {hasScript && (
          <>
            <p style={{ textAlign: "center", margin: 0 }}>
              If you have any feedback, please let me know{" "}
              <a href={FEEDBACK_FORM_URL}>here</a>.
            </p>

            <ActionButtons
              isScriptSorted={isScriptSorted}
              error={error}
              onSort={onSort}
              onGeneratePDF={onGeneratePDF}
              onGenerateImages={onGenerateImages}
              onPrint={onPrint}
              onShare={onShare}
              isSharing={isSharing}
              shareUrl={shareUrl}
              shareError={shareError}
              savedScriptsCount={savedScriptsCount}
              onShowLibrary={onShowLibrary}
              onSaveToLibrary={onSaveToLibrary}
            />

            <ScriptIssues issues={issues} />

            <CollapsibleSection title="General">
              <AppearanceOptions
                options={options}
                onOptionChange={onOptionChange}
                onColorChange={onColorChange}
                onColorArrayChange={onColorArrayChange}
                onAddColor={onAddColor}
                onRemoveColor={onRemoveColor}
                onLogoChange={onLogoChange}
              />
            </CollapsibleSection>

            {options.logo && (
              <CollapsibleSection title="Logo" defaultOpen={false}>
                <LogoOptions
                  options={options}
                  onOptionChange={onOptionChange}
                />
              </CollapsibleSection>
            )}

            <CollapsibleSection title="Font" defaultOpen={false}>
              <FontOptions
                titleStyle={options.titleStyle}
                onTitleStyleChange={(changes) =>
                  onOptionChange("titleStyle", {
                    ...options.titleStyle,
                    ...changes,
                  })
                }
              />
            </CollapsibleSection>

            <CollapsibleSection title="Character Sheet" defaultOpen={false}>
              <CharacterSheetOptions
                options={options}
                onOptionChange={onOptionChange}
              />
            </CollapsibleSection>

            {options.overleaf !== "none" && (
              <CollapsibleSection
                title="Character Sheet Back"
                defaultOpen={false}
              >
                <CharacterSheetBackOptions
                  options={options}
                  onOptionChange={onOptionChange}
                />
              </CollapsibleSection>
            )}

            {options.showNightSheet && (
              <CollapsibleSection title="Night Sheet" defaultOpen={false}>
                <NightSheetOptions
                  options={options}
                  onOptionChange={onOptionChange}
                />
              </CollapsibleSection>
            )}

            <CollapsibleSection title="Print Options" defaultOpen={false}>
              <PrintOptions options={options} onOptionChange={onOptionChange} />
            </CollapsibleSection>

            <CollapsibleSection title="Edit Script JSON" defaultOpen={false}>
              <ScriptEditor
                scriptText={scriptText}
                onScriptChange={onScriptChange}
                onSave={onSave}
              />
            </CollapsibleSection>
          </>
        )}
      </div>
    </>
  );
}
