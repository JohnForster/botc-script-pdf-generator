import { useEffect, useRef } from "preact/hooks";
import type {
  ScriptOptions,
  ParsedScript,
  PageDimensions,
} from "botc-character-sheet";
import { APPEARANCE_LEVELS, type AppearanceLevel } from "../types/options";

type AppearanceKey = "appearance" | "nightSheetAppearance";

interface UseOverflowDetectionProps {
  options: ScriptOptions;
  setOptions: (updater: (prev: ScriptOptions) => ScriptOptions) => void;
  script: ParsedScript | null;
  /** Which appearance option to step down when the sheet overflows. */
  appearanceKey: AppearanceKey;
  /** True if any of the sheets this option controls overflows its page. */
  isOverflowing: () => boolean | null;
  /** Changes whenever the sheet's content changes, forcing a re-check. */
  contentKey?: string;
  /**
   * When this turns true (e.g. a side column disappears and frees space),
   * reset the sheet to normal size and re-run the shrinking so it can grow
   * back. Shrinking alone only ever steps down.
   */
  resetToNormalWhen?: boolean;
}

/** The character sheet's content column is taller than the page. */
export const characterSheetOverflows = () => {
  const content = document.querySelector(".character-sheet .sheet-content");
  if (!content) return null;
  return content.scrollHeight > content.clientHeight;
};

/** Any night sheet page (first or other nights) is taller than the page. */
export const nightSheetOverflows = () => {
  const sheets = document.querySelectorAll(".night-sheet");
  if (sheets.length === 0) return null;
  return Array.from(sheets).some(
    (sheet) => sheet.scrollHeight > sheet.clientHeight,
  );
};

/**
 * Hook to detect if a sheet overflows its page and automatically adjust its
 * compactness level down (normal -> compact -> super-compact -> mega-compact).
 */
export function useOverflowDetection({
  options,
  setOptions,
  script,
  appearanceKey,
  isOverflowing,
  contentKey = "",
  resetToNormalWhen = false,
}: UseOverflowDetectionProps) {
  const lastCheckedAppearanceRef = useRef<AppearanceLevel | null>(null);
  const lastCheckedDimensionsRef = useRef<PageDimensions | null>(null);
  const lastCheckedContentRef = useRef<string | null>(null);
  const isAdjustingRef = useRef(false);
  const previousResetRef = useRef({ script, value: resetToNormalWhen });

  const currentAppearance = options[appearanceKey];

  // Only react to an option change on the same script: a newly loaded script
  // keeps its saved size
  useEffect(() => {
    const previous = previousResetRef.current;
    previousResetRef.current = { script, value: resetToNormalWhen };
    if (previous.script !== script) return;
    if (!resetToNormalWhen || previous.value) return;
    lastCheckedAppearanceRef.current = null;
    lastCheckedContentRef.current = null;
    setOptions((prev) =>
      prev[appearanceKey] === "normal"
        ? prev
        : { ...prev, [appearanceKey]: "normal" },
    );
  }, [resetToNormalWhen, script, appearanceKey, setOptions]);

  // Reset detection when script changes
  useEffect(() => {
    lastCheckedAppearanceRef.current = null;
    lastCheckedDimensionsRef.current = null;
    lastCheckedContentRef.current = null;
    isAdjustingRef.current = false;
  }, [script]);

  useEffect(() => {
    if (!script) return;

    // Debounce to allow DOM to settle after appearance changes
    const timeoutId = setTimeout(() => {
      const currentDimensions = options.dimensions;

      // Prevent re-checking the same appearance level
      if (
        lastCheckedAppearanceRef.current === currentAppearance &&
        lastCheckedDimensionsRef.current === currentDimensions &&
        lastCheckedContentRef.current === contentKey
      ) {
        return;
      }

      const hasOverflow = isOverflowing();
      // Sheet isn't rendered (e.g. night sheet turned off)
      if (hasOverflow === null) return;

      if (hasOverflow && !isAdjustingRef.current) {
        const currentIndex = APPEARANCE_LEVELS.indexOf(currentAppearance);
        const nextIndex = currentIndex + 1;

        // If there's a next compactness level, switch to it
        if (nextIndex < APPEARANCE_LEVELS.length) {
          isAdjustingRef.current = true;
          const nextAppearance = APPEARANCE_LEVELS[nextIndex];

          setOptions((prev) => ({
            ...prev,
            [appearanceKey]: nextAppearance,
          }));

          // Allow the next check after appearance has changed
          setTimeout(() => {
            isAdjustingRef.current = false;
          }, 100);
        } else {
          // We're at the smallest level and still overflowing - nothing more we can do
          lastCheckedAppearanceRef.current = currentAppearance;
          lastCheckedDimensionsRef.current = currentDimensions;
          lastCheckedContentRef.current = contentKey;
        }
      } else if (!hasOverflow) {
        // No overflow, mark this appearance as checked
        lastCheckedAppearanceRef.current = currentAppearance;
        lastCheckedDimensionsRef.current = currentDimensions;
        lastCheckedContentRef.current = contentKey;
      }
    }, 300); // 300ms debounce to allow rendering to complete

    return () => clearTimeout(timeoutId);
  }, [
    currentAppearance,
    script,
    setOptions,
    options.dimensions,
    options.showNightSheet,
    appearanceKey,
    isOverflowing,
    contentKey,
  ]);
}
