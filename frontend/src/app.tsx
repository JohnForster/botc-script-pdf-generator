import { useState, useEffect, useCallback } from "preact/hooks";
import "botc-character-sheet/style.css";
import { logUsage } from "./utils/logger";
import type { Script } from "botc-script-checker";
import exampleScript from "./data/example-script.json";
import exampleTeensyville from "./data/example-teensy.json";
import {
  useScriptLoader,
  getInitialOptionsFromUrl,
  hasUrlParam,
} from "./hooks/useScriptLoader";
import { usePdfGeneration } from "./hooks/usePdfGeneration";
import { useImageGeneration } from "./hooks/useImageGeneration";
import {
  useOverflowDetection,
  characterSheetOverflows,
  nightSheetOverflows,
} from "./hooks/useOverflowDetection";
import { useMobileControls } from "./hooks/useMobileControls";
import { useShare } from "./hooks/useShare";
import { useSavedScripts, type SavedScript } from "./hooks/useSavedScripts";
import {
  loadSavedFonts,
  writeSavedFonts,
  type SavedFont,
} from "./hooks/useSavedFonts";
import {
  applyImport,
  mergeFonts,
  type ConflictChoice,
  type ImportMode,
} from "./utils/libraryFile";
import { ScriptControls } from "./components/ScriptControls";
import { PdfModal } from "./components/PdfModal";
import { ImageModal } from "./components/ImageModal";
import { Changelog } from "./components/Changelog";
import { AnnouncementBanner } from "./components/AnnouncementBanner";
import { MobileControlsToggle } from "./components/MobileControlsToggle";
import { SavedScriptsPanel } from "./components/SavedScriptsPanel";
import { ViewMode } from "./components/ViewMode";
import {
  randomColor,
  TITLE_FONT_DEFAULTS,
  DEFAULT_OPTIONS,
} from "./types/options";
import { mergeAndValidateOptions } from "./utils/optionsValidation";
import type { ValidationIssue } from "./types/validation";
import "./app.css";
import {
  FancyDoc,
  hasNightSheetSideColumn,
  ScriptOptions,
  TeensyDoc,
} from "botc-character-sheet";

/** The teensy spread is landscape, so the editor previews it at 80%. */
const TEENSY_PREVIEW_SCALE = 0.8;

const APPEARANCE_ICON_SCALE: Record<string, number> = {
  normal: 1.7,
  compact: 1.6,
  "super-compact": 1.5,
  "mega-compact": 1.4,
};

/**
 * Apply the side effects of changing one option on others: picking an
 * appearance sets its icon scale, and picking a title font loads that font's
 * spacing defaults. Only call this for changes the user makes (or that the
 * app makes on their behalf), never when restoring saved options, so that
 * saved fine-tuning survives a reload or library load.
 */
function withDerivedOptions(
  prev: ScriptOptions,
  next: ScriptOptions,
): ScriptOptions {
  let result = next;
  if (next.appearance !== prev.appearance) {
    const iconScale = APPEARANCE_ICON_SCALE[next.appearance];
    if (iconScale !== undefined) result = { ...result, iconScale };
  }
  if (next.titleStyle.font !== prev.titleStyle.font) {
    const defaults = TITLE_FONT_DEFAULTS[next.titleStyle.font];
    if (defaults) {
      result = { ...result, titleStyle: { ...result.titleStyle, ...defaults } };
    }
  }
  return result;
}

// Check if we're in view mode (URL pattern: /view/:id)
function getViewModeId(): string | null {
  const path = window.location.pathname;
  const match = path.match(/^\/view\/([a-zA-Z0-9]+)$/);
  return match ? match[1] : null;
}

export function App() {
  // Check if we're in view mode
  const viewModeId = getViewModeId();
  if (viewModeId) {
    return <ViewMode scriptId={viewModeId} />;
  }

  return <EditMode />;
}

function EditMode() {
  const {
    savedScripts,
    createEntry,
    updateActiveScript,
    deleteScript,
    loadSavedScript,
    unloadActiveScript,
    replaceLibrary,
    activeScriptId,
  } = useSavedScripts();

  const [initialOptions] = useState(getInitialOptionsFromUrl);
  const [options, setOptions] = useState<ScriptOptions>(initialOptions.options);
  const [optionsIssues, setOptionsIssues] = useState<ValidationIssue[]>(
    initialOptions.issues,
  );

  const {
    script,
    rawScript,
    error,
    scriptIssues,
    scriptText,
    isScriptSorted,
    nightOrders,
    sharedOptions,
    loadScript,
    handleScriptTextChange,
    handleFileUpload,
    handlePasteButtonClick,
    handleSort,
    handleSaveScript,
    updateScriptMetadata,
  } = useScriptLoader(
    // A script loaded from outside the library (paste, upload, URL) is a new,
    // unsaved script: unload the active saved entry first so auto-save
    // doesn't overwrite it
    unloadActiveScript,
  );

  const allIssues = [...optionsIssues, ...scriptIssues];

  const {
    showPdfModal,
    pdfLoading,
    pdfUrl,
    pdfError,
    generatePDF,
    downloadPDF,
    closePdfModal,
  } = usePdfGeneration();

  const {
    showImageModal,
    imageLoading,
    characterSheetUrl,
    infoSheetUrl,
    imageError,
    generateImages,
    downloadCharacterSheet,
    downloadInfoSheet,
    closeImageModal,
  } = useImageGeneration();

  const { isSharing, shareUrl, shareError, handleShare, clearShareState } =
    useShare();

  const [showLibrary, setShowLibrary] = useState(false);

  const {
    isOpen: mobileControlsOpen,
    toggle: toggleMobileControls,
    controlsClassName,
  } = useMobileControls({
    sheetWidthMm: options.dimensions.width,
    hasScript: !!script,
    desktopPreview: options.teensy
      ? { widthMm: options.dimensions.height, maxScale: TEENSY_PREVIEW_SCALE }
      : { widthMm: options.dimensions.width, maxScale: 1 },
  });

  // Apply shared options when loaded from ?shared= parameter
  useEffect(() => {
    if (sharedOptions) {
      const { options: merged, issues } =
        mergeAndValidateOptions(sharedOptions);
      setOptions(merged);
      setOptionsIssues(issues);
    }
  }, [sharedOptions]);

  // Auto-compaction should also shrink icons, as if the user had picked it
  const setOptionsWithDerived = useCallback(
    (updater: (prev: ScriptOptions) => ScriptOptions) =>
      setOptions((prev) => withDerivedOptions(prev, updater(prev))),
    [],
  );

  // Auto-detect overflow and adjust compactness of each sheet
  useOverflowDetection({
    options,
    setOptions: setOptionsWithDerived,
    script,
    appearanceKey: "appearance",
    isOverflowing: characterSheetOverflows,
  });
  useOverflowDetection({
    options,
    setOptions,
    script,
    appearanceKey: "nightSheetAppearance",
    isOverflowing: nightSheetOverflows,
    contentKey: [
      options.nightSheetTravellers,
      options.nightSheetFabledAndLoric,
      options.nightSheetJinxes,
      options.useOldJinxes,
      options.language,
    ].join(),
    // Only grow back when the side column goes away, not on every toggle
    resetToNormalWhen:
      !!script && !hasNightSheetSideColumn(script.characters, options),
  });

  // Sync color and logo between options and script metadata when script changes
  useEffect(() => {
    if (!script) return;

    // If URL param specified color, update the script metadata with it
    // Otherwise, load color from script metadata. sanitizeScript() has
    // already guaranteed metadata.colour is a valid hex value by this point
    // — this typeof/Array check is only for TS narrowing (colour isn't a
    // declared ScriptMetadata field, so its static type is `unknown`).
    if (hasUrlParam("color")) {
      handleColorChange(options.color);
    } else if (script.metadata?.colour) {
      const colour = script.metadata.colour;
      if (typeof colour === "string" || Array.isArray(colour)) {
        updateOption("color", colour);
      }
    }

    // Same for logo
    if (hasUrlParam("logo")) {
      handleLogoChange(options.logo);
    } else if (script.metadata?.logo) {
      updateOption("logo", script.metadata.logo);
    } else {
      updateOption("logo", "");
    }

    // Icon URL template — only active when explicitly set in script metadata
    const metaIconUrl = script.metadata?.iconUrlTemplate;
    if (typeof metaIconUrl === "string") {
      updateOption("iconUrlTemplate", metaIconUrl);
    } else {
      updateOption("iconUrlTemplate", DEFAULT_OPTIONS.iconUrlTemplate);
    }
  }, [script]);

  // Persist options to localStorage
  useEffect(() => {
    localStorage.setItem("options", JSON.stringify(options));
  }, [options]);

  // Auto-save to active library entry when script or options change
  useEffect(() => {
    if (!rawScript) return;
    const name = script?.metadata?.name || "";
    updateActiveScript(rawScript, options, name);
  }, [rawScript, options, updateActiveScript]);

  const updateOption = <K extends keyof ScriptOptions>(
    key: K,
    value: ScriptOptions[K],
  ) => {
    setOptions((prev) => withDerivedOptions(prev, { ...prev, [key]: value }));
  };

  const handleLoadExample = () => {
    unloadActiveScript();
    loadScript(exampleScript as Script);
  };
  const handleLoadExampleTeensyville = () => {
    unloadActiveScript();
    loadScript(exampleTeensyville as Script);
    updateOption("teensy", true);
  };

  const handleSaveToLibrary = () => {
    if (!rawScript || !script) return;
    const name = script.metadata?.name || "Untitled Script";
    createEntry(rawScript, options, name);
  };

  const handleColorChange = (newColor: string | string[]) => {
    updateOption("color", newColor);

    // Update the colour in the script metadata
    if (!rawScript) return;

    const updatedScript = rawScript.map((element) => {
      if (typeof element === "object" && element !== null && "id" in element) {
        if (element.id === "_meta") {
          return { ...element, colour: newColor };
        }
      }
      return element;
    });

    updateScriptMetadata(updatedScript);
  };

  const handleColorArrayChange = (index: number, newColor: string) => {
    if (Array.isArray(options.color)) {
      const newColorArray = [...options.color];
      newColorArray[index] = newColor;
      handleColorChange(newColorArray);
    }
  };

  const handleAddColor = () => {
    if (typeof options.color === "string") {
      // Convert single color to array with new color
      handleColorChange([options.color, randomColor()]);
    } else if (Array.isArray(options.color)) {
      // Add new color to existing array
      handleColorChange([...options.color, randomColor()]);
    }
  };

  const handleRemoveColor = (index: number) => {
    if (Array.isArray(options.color) && options.color.length > 1) {
      const newColorArray = options.color.filter((_, i) => i !== index);
      // If only one color left, convert back to string
      handleColorChange(
        newColorArray.length === 1 ? newColorArray[0] : newColorArray,
      );
    }
  };

  const handleLogoChange = (newLogo: string) => {
    updateOption("logo", newLogo);

    if (!rawScript) return;

    const updatedScript = rawScript.map((element) => {
      if (typeof element === "object" && element !== null && "id" in element) {
        if (element.id === "_meta") {
          return { ...element, logo: newLogo || undefined };
        }
      }
      return element;
    });

    updateScriptMetadata(updatedScript);
  };

  const handleScriptChange = (newText: string) => {
    handleScriptTextChange(newText);
  };

  const handlePrint = () => {
    if (script) {
      logUsage(script, { method: "print", options });
    }
    window.print();
  };

  const handleGeneratePDF = () => {
    if (!rawScript || !script) return;
    if (script) {
      logUsage(script, { method: "generate", options });
    }
    generatePDF(script, options, nightOrders);
  };

  const handleGenerateImages = () => {
    if (!rawScript || !script) return;
    if (script) {
      logUsage(script, { method: "image", options });
    }
    generateImages(script, options, nightOrders);
  };

  const handleShareScript = () => {
    if (!rawScript) return;
    clearShareState();
    handleShare(rawScript, options);
  };

  const handleLoadSavedScript = (saved: (typeof savedScripts)[number]) => {
    loadScript(saved.script);
    const { options: merged, issues } = mergeAndValidateOptions(saved.options);
    setOptions(merged);
    setOptionsIssues(issues);
    loadSavedScript(saved.id);
  };

  const handleImportLibrary = (
    entries: SavedScript[],
    fonts: SavedFont[],
    mode: ImportMode,
    conflictChoice: ConflictChoice,
  ) => {
    const { library: nextLibrary, summary } = applyImport(
      savedScripts,
      entries,
      mode,
      conflictChoice,
    );
    const previousFonts = loadSavedFonts();
    const { fonts: nextFonts, added: fontsAdded } = mergeFonts(
      previousFonts,
      fonts,
    );

    // Both writes throw if storage is full; undo the fonts if the library
    // can't be saved so nothing is half-imported
    if (fontsAdded > 0) writeSavedFonts(nextFonts);
    try {
      replaceLibrary(nextLibrary);
    } catch (err) {
      if (fontsAdded > 0) writeSavedFonts(previousFonts);
      throw err;
    }

    // Keep the editor in step with the script that is open, so auto-save
    // doesn't overwrite what was just imported
    if (activeScriptId) {
      const before = savedScripts.find((s) => s.id === activeScriptId);
      const after = nextLibrary.find((s) => s.id === activeScriptId);
      if (!after) unloadActiveScript();
      else if (after !== before) handleLoadSavedScript(after);
    }

    return { summary, fontsAdded };
  };

  const handleEditSavedScript = (saved: (typeof savedScripts)[number]) => {
    // Already previewing it from the library, so just switch view
    if (saved.id !== activeScriptId) handleLoadSavedScript(saved);
    setShowLibrary(false);
  };

  const handleDownloadPDF = () => {
    downloadPDF(script?.metadata?.name);
  };

  const handleDownloadCharacterSheet = () => {
    downloadCharacterSheet(script?.metadata?.name);
  };

  const handleDownloadInfoSheet = () => {
    downloadInfoSheet(script?.metadata?.name);
  };

  return (
    <>
      <AnnouncementBanner />
      <div className="app">
        {script && (
          <div className="mobile-toggles">
            <MobileControlsToggle
              isOpen={mobileControlsOpen}
              onToggle={toggleMobileControls}
            />
          </div>
        )}
        <div className={`controls ${controlsClassName}`}>
          {showLibrary ? (
            <SavedScriptsPanel
              savedScripts={savedScripts}
              activeScriptId={activeScriptId}
              onLoad={handleLoadSavedScript}
              onEdit={handleEditSavedScript}
              onDelete={deleteScript}
              onImport={handleImportLibrary}
              onClose={() => setShowLibrary(false)}
            />
          ) : (
            <ScriptControls
              hasScript={!!script}
              options={options}
              isScriptSorted={isScriptSorted}
              isScriptSaved={!!activeScriptId}
              error={error}
              issues={allIssues}
              scriptText={scriptText}
              onScriptChange={handleScriptChange}
              onSave={handleSaveScript}
              onFileUpload={handleFileUpload}
              onPasteButtonClick={handlePasteButtonClick}
              onLoadExample={handleLoadExample}
              onLoadExampleTeensyville={handleLoadExampleTeensyville}
              onColorChange={handleColorChange}
              onColorArrayChange={handleColorArrayChange}
              onAddColor={handleAddColor}
              onRemoveColor={handleRemoveColor}
              onLogoChange={handleLogoChange}
              onOptionChange={updateOption}
              onSort={handleSort}
              onGeneratePDF={handleGeneratePDF}
              onGenerateImages={handleGenerateImages}
              onPrint={handlePrint}
              onShare={handleShareScript}
              isSharing={isSharing}
              shareUrl={shareUrl}
              shareError={shareError}
              savedScriptsCount={savedScripts.length}
              onShowLibrary={() => setShowLibrary(true)}
              onSaveToLibrary={handleSaveToLibrary}
            />
          )}
        </div>

        {script && options.teensy && (
          <div className="preview-section teensy-preview">
            <TeensyDoc
              script={script}
              options={{
                ...options,
                dimensions: {
                  ...options.dimensions,
                  width: options.dimensions.height / 2,
                  height: options.dimensions.width,
                },
              }}
              nightOrders={nightOrders}
            />
          </div>
        )}

        {script && !options.teensy && (
          <div className="preview-section">
            <FancyDoc
              script={script}
              options={options}
              nightOrders={nightOrders}
            />
          </div>
        )}

        {!script && !error && (
          <div className="placeholder">
            <svg
              className="placeholder-icon"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <p className="placeholder-text">
              Upload a JSON script file or paste JSON anywhere on the page
            </p>
          </div>
        )}
      </div>

      {!script && (
        <div className="changelog-container">
          <Changelog />
        </div>
      )}

      <PdfModal
        isOpen={showPdfModal}
        isLoading={pdfLoading}
        pdfUrl={pdfUrl}
        error={pdfError}
        onClose={closePdfModal}
        onDownload={handleDownloadPDF}
      />

      <ImageModal
        isOpen={showImageModal}
        isLoading={imageLoading}
        characterSheetUrl={characterSheetUrl}
        infoSheetUrl={infoSheetUrl}
        error={imageError}
        onClose={closeImageModal}
        onDownloadCharacterSheet={handleDownloadCharacterSheet}
        onDownloadInfoSheet={handleDownloadInfoSheet}
      />
    </>
  );
}
