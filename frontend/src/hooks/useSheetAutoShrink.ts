import { hasNightSheetSideColumn } from "botc-character-sheet";
import type { ParsedScript, ScriptOptions } from "botc-character-sheet";
import {
  useOverflowDetection,
  characterSheetOverflows,
  nightSheetOverflows,
} from "./useOverflowDetection";

type SetOptions = (updater: (prev: ScriptOptions) => ScriptOptions) => void;

interface UseSheetAutoShrinkProps {
  script: ParsedScript | null;
  options: ScriptOptions;
  setOptions: SetOptions;
  /** setOptions with derived changes, so shrinking also shrinks icons */
  setOptionsWithDerived: SetOptions;
}

/** Steps each sheet's sizing down until it fits on its page */
export function useSheetAutoShrink({
  script,
  options,
  setOptions,
  setOptionsWithDerived,
}: UseSheetAutoShrinkProps) {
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
}
