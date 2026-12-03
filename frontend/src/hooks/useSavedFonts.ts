import { useState, useEffect, useCallback } from "preact/hooks";

export interface SavedFont {
  name: string;
  url: string;
}

const STORAGE_KEY = "savedFonts";

function loadFromStorage(): SavedFont[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Derives a display name from a font URL, e.g. ".../My_Font.ttf" → "My Font". */
export function fontNameFromUrl(url: string): string {
  try {
    const path = new URL(url).pathname;
    const file = decodeURIComponent(path.split("/").pop() ?? "");
    const name = file
      .replace(/\.[^.]+$/, "")
      .replace(/_+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (name) return name;
  } catch {
    // Not a parseable URL; fall through
  }
  return url;
}

export function useSavedFonts() {
  const [savedFonts, setSavedFonts] = useState<SavedFont[]>(loadFromStorage);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedFonts));
  }, [savedFonts]);

  const saveFont = useCallback((url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    setSavedFonts((prev) =>
      prev.some((f) => f.url === trimmed)
        ? prev
        : [...prev, { name: fontNameFromUrl(trimmed), url: trimmed }],
    );
  }, []);

  const deleteFont = useCallback((url: string) => {
    setSavedFonts((prev) => prev.filter((f) => f.url !== url));
  }, []);

  return { savedFonts, saveFont, deleteFont };
}
