import { useEffect } from "preact/hooks";
import type { Script } from "botc-script-checker";
import exampleScript from "../data/example-script.json";
import exampleTeensyville from "../data/example-teensy.json";
import { useScriptLoader } from "../hooks/useScriptLoader";
import { useScriptOptions } from "../hooks/useScriptOptions";
import { useScriptMetadataOptions } from "../hooks/useScriptMetadataOptions";
import { useSheetAutoShrink } from "../hooks/useSheetAutoShrink";
import { useSavedScripts } from "../hooks/useSavedScripts";
import { useLibraryActions } from "../hooks/useLibraryActions";
import { useOutputActions } from "../hooks/useOutputActions";
import { useTransPride } from "../hooks/useTransPride";
import { useMobileControls } from "../hooks/useMobileControls";
import { ScriptControls } from "./ScriptControls";
import { SavedScriptsPanel } from "./SavedScriptsPanel";
import { SheetPreview } from "./SheetPreview";
import { PdfModal } from "./PdfModal";
import { ImageModal } from "./ImageModal";
import { Changelog } from "./Changelog";
import { AnnouncementBanner } from "./AnnouncementBanner";
import { MobileControlsToggle } from "./MobileControlsToggle";
import { TransFlagButton } from "./TransFlagButton";

/** The teensy spread is landscape, so the editor previews it at 80%. */
const TEENSY_PREVIEW_SCALE = 0.8;

/** The full editor: controls (or the library) beside the sheet preview */
export function EditMode() {
  const library = useSavedScripts();
  const {
    options,
    optionsIssues,
    setOptions,
    setOptionsWithDerived,
    updateOption,
    restoreOptions,
  } = useScriptOptions();

  const loader = useScriptLoader(
    // A script loaded from outside the library (paste, upload, URL) is a new,
    // unsaved script: unload the active saved entry first so auto-save
    // doesn't overwrite it
    library.unloadActiveScript,
  );
  const { script, rawScript, error, nightOrders, sharedOptions } = loader;

  const output = useOutputActions({ script, rawScript, options, nightOrders });

  const mobileControls = useMobileControls({
    sheetWidthMm: options.dimensions.width,
    hasScript: !!script,
    desktopPreview: options.teensy
      ? { widthMm: options.dimensions.height, maxScale: TEENSY_PREVIEW_SCALE }
      : { widthMm: options.dimensions.width, maxScale: 1 },
  });

  // Apply shared options when loaded from ?shared= parameter
  useEffect(() => {
    if (sharedOptions) restoreOptions(sharedOptions);
  }, [sharedOptions]);

  useSheetAutoShrink({ script, options, setOptions, setOptionsWithDerived });

  const metadataOptions = useScriptMetadataOptions({
    script,
    rawScript,
    options,
    updateOption,
    updateScriptMetadata: loader.updateScriptMetadata,
  });

  const transPride = useTransPride({
    script,
    options,
    updateOption,
    onColorChange: metadataOptions.handleColorChange,
  });

  // Last, so auto-save sees the options after the effects above adjust them
  const libraryActions = useLibraryActions({
    library,
    script,
    rawScript,
    options,
    loadScript: loader.loadScript,
    restoreOptions,
  });

  const loadExample = (example: Script, teensy = false) => {
    library.unloadActiveScript();
    loader.loadScript(example);
    if (teensy) updateOption("teensy", true);
  };

  return (
    <>
      <TransFlagButton
        onApply={transPride.apply}
        onUndo={transPride.undo}
        canUndo={transPride.canUndo}
      />
      <AnnouncementBanner />
      <div className="app">
        {script && (
          <div className="mobile-toggles">
            <MobileControlsToggle
              isOpen={mobileControls.isOpen}
              onToggle={mobileControls.toggle}
            />
          </div>
        )}
        <div className={`controls ${mobileControls.controlsClassName}`}>
          {libraryActions.showLibrary ? (
            <SavedScriptsPanel
              savedScripts={library.savedScripts}
              activeScriptId={library.activeScriptId}
              onLoad={libraryActions.openEntry}
              onEdit={libraryActions.editEntry}
              onDelete={library.deleteScript}
              onImport={libraryActions.importLibrary}
              onClose={libraryActions.closeLibrary}
            />
          ) : (
            <ScriptControls
              hasScript={!!script}
              options={options}
              isScriptSorted={loader.isScriptSorted}
              isScriptSaved={!!library.activeScriptId}
              error={error}
              issues={[...optionsIssues, ...loader.scriptIssues]}
              scriptText={loader.scriptText}
              onScriptChange={loader.handleScriptTextChange}
              onSave={loader.handleSaveScript}
              onFileUpload={loader.handleFileUpload}
              onPasteButtonClick={loader.handlePasteButtonClick}
              onLoadExample={() => loadExample(exampleScript as Script)}
              onLoadExampleTeensyville={() =>
                loadExample(exampleTeensyville as Script, true)
              }
              onColorChange={metadataOptions.handleColorChange}
              onColorArrayChange={metadataOptions.handleColorArrayChange}
              onAddColor={metadataOptions.handleAddColor}
              onRemoveColor={metadataOptions.handleRemoveColor}
              onLogoChange={metadataOptions.handleLogoChange}
              onOptionChange={updateOption}
              onSort={loader.handleSort}
              onGeneratePDF={output.generatePDF}
              onGenerateImages={output.generateImages}
              onPrint={output.print}
              onShare={output.shareScript}
              {...output.share}
              savedScriptsCount={library.savedScripts.length}
              onShowLibrary={libraryActions.openLibrary}
              onSaveToLibrary={libraryActions.saveToLibrary}
            />
          )}
        </div>

        <SheetPreview
          script={script}
          options={options}
          nightOrders={nightOrders}
          error={error}
        />
      </div>

      {!script && (
        <div className="changelog-container">
          <Changelog />
        </div>
      )}

      <PdfModal {...output.pdfModal} />
      <ImageModal {...output.imageModal} />
    </>
  );
}
