import { useState, useEffect } from "preact/hooks";
import type { Script } from "botc-script-checker";
import type { ParsedScript, ScriptOptions } from "botc-character-sheet";
import { loadScript as loadSharedScript } from "../utils/scriptStorage";
import JSON5 from "json5";
import { isLibraryFileJson } from "../utils/libraryFile";

export function useScriptLoading(
  loadScript: (json: Script) => ParsedScript,
  setError: (error: string | null) => void,
  onLoad?: (json: Script, parsed: ParsedScript) => void,
) {
  const [sharedOptions, setSharedOptions] = useState<ScriptOptions | null>(
    null,
  );

  // Load script from URL query parameter or localStorage on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const scriptParam = params.get("script");
    const scriptUrlParam = params.get("script_url");
    const sharedParam = params.get("shared");

    // Prioritize inline script over URL
    if (scriptParam) {
      try {
        const decoded = decodeURIComponent(scriptParam);
        const json = JSON5.parse(decoded);
        const parsed = loadScript(json);
        onLoad?.(json, parsed);
      } catch (err) {
        console.error("Failed to load script from URL:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Failed to parse script from URL",
        );
      }
    } else if (scriptUrlParam) {
      const url = decodeURIComponent(scriptUrlParam);
      fetch(url)
        .then((response) => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
          return response.text();
        })
        .then((text) => {
          const json = JSON5.parse(text);
          const parsed = loadScript(json);
          onLoad?.(json, parsed);
        })
        .catch((err) => {
          console.error("Failed to fetch script from URL:", err);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch script from URL",
          );
        });
    } else if (sharedParam) {
      // Load from Firestore shared script
      loadSharedScript(sharedParam)
        .then((data) => {
          if (!data) {
            setError("Shared script not found");
            return;
          }
          const parsed = loadScript(data.rawScript);
          onLoad?.(data.rawScript, parsed);
          setSharedOptions(data.options);
        })
        .catch((err) => {
          console.error("Failed to load shared script:", err);
          setError(
            err instanceof Error ? err.message : "Failed to load shared script",
          );
        });
    } else {
      // Load from localStorage
      const saved = localStorage.getItem("script");
      if (saved) {
        try {
          // Restoring the last session's script, not loading a new one, so
          // skip onLoad: it would unload the active library entry
          loadScript(JSON5.parse(saved));
        } catch {
          /* ignore corrupt data */
        }
      }
    }
  }, []);

  // Parses clipboard text as a script; returns whether it succeeded
  const tryLoadFromText = (text: string): boolean => {
    try {
      const json = JSON5.parse(text);
      const parsed = loadScript(json);
      onLoad?.(json, parsed);
      return true;
    } catch (err) {
      return false;
    }
  };

  // Setup paste event listener
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const pastedText = event.clipboardData?.getData("text");
      if (!pastedText) return;

      if (!tryLoadFromText(pastedText)) {
        // Ignore paste if it's not valid JSON
        console.log("Pasted content is not valid JSON, ignoring");
      }
    };

    document.addEventListener("paste", handlePaste);
    return () => {
      document.removeEventListener("paste", handlePaste);
    };
  }, []);

  // Used by the mobile "Paste" button, which reads the clipboard directly
  // since ctrl/cmd+V isn't available on touch keyboards
  const handlePasteButtonClick = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;

      if (!tryLoadFromText(text)) {
        setError("Clipboard content is not a valid script JSON");
      }
    } catch (err) {
      setError(
        "Unable to read clipboard. Please allow clipboard access and try again.",
      );
    }
  };

  const handleFileUpload = (event: Event) => {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];

    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON5.parse(e.target?.result as string);
        if (isLibraryFileJson(json)) {
          setError(
            "This is a .botcscripts library file. Open the Library and use Import to load it.",
          );
          return;
        }
        const parsed = loadScript(json);
        onLoad?.(json, parsed);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to parse JSON");
      }
    };
    reader.readAsText(file);
  };

  return { sharedOptions, handleFileUpload, handlePasteButtonClick };
}
