import type { Script } from "botc-script-checker";
import type { ParsedScript } from "botc-character-sheet";
import { useScriptParsing } from "./useScriptParsing";
import { useScriptPersistence } from "./useScriptPersistence";
import { useScriptLoading } from "./useScriptLoading";

export function useScriptLoader(
  onLoad?: (json: Script, parsed: ParsedScript) => void,
) {
  const parsing = useScriptParsing();
  useScriptPersistence(parsing.rawScript, parsing.script?.metadata?.name);
  const loading = useScriptLoading(
    parsing.loadScript,
    parsing.setError,
    onLoad,
  );

  return {
    script: parsing.script,
    rawScript: parsing.rawScript,
    error: parsing.error,
    scriptIssues: parsing.issues,
    scriptText: parsing.scriptText,
    isScriptSorted: parsing.isScriptSorted,
    nightOrders: parsing.nightOrders,
    sharedOptions: loading.sharedOptions,
    loadScript: parsing.loadScript,
    handleScriptTextChange: parsing.handleScriptTextChange,
    handleFileUpload: loading.handleFileUpload,
    handlePasteButtonClick: loading.handlePasteButtonClick,
    handleSort: parsing.handleSort,
    handleSaveScript: parsing.handleSaveScript,
    updateScriptMetadata: parsing.updateScriptMetadata,
  };
}
