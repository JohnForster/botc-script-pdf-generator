import { useState, useEffect, useCallback } from "preact/hooks";
import JSON5 from "json5";

export interface SavedFont {
  name: string;
  url: string;
}

const STORAGE_KEY = "savedFonts";
// Fired when fonts are written outside the hook (library import), so mounted
// font pickers pick up the change
const CHANGE_EVENT = "savedfontschange";

export function loadSavedFonts(): SavedFont[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON5.parse(stored) : [];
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

/** Overwrites the saved fonts list. Throws if localStorage is full. */
export function writeSavedFonts(fonts: SavedFont[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fonts));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useSavedFonts() {
  const [savedFonts, setSavedFonts] = useState<SavedFont[]>(loadSavedFonts);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedFonts));
  }, [savedFonts]);

  useEffect(() => {
    const reload = () => setSavedFonts(loadSavedFonts());
    window.addEventListener(CHANGE_EVENT, reload);
    return () => window.removeEventListener(CHANGE_EVENT, reload);
  }, []);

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
