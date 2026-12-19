import { useEffect, useState } from "preact/hooks";
import type { ParsedScript, ScriptOptions } from "botc-character-sheet";
import type { ScriptColor } from "../utils/colorList";
import { logTransFlag } from "../utils/logger";
import { darknessToGrey } from "../utils/shadowDarkness";
import type { UpdateOption } from "./useScriptOptions";

/** Blue, white and pink from the trans pride flag */
export const TRANS_FLAG_COLORS = ["#5bcefa", "#ffffff", "#f5a9b8"];
/** Title shadow at 85% on the darkness slider (#262626) */
export const TRANS_FLAG_SHADOW = darknessToGrey(85);

type PrideSnapshot = Pick<
  ScriptOptions,
  "color" | "solidTitle" | "titleShadowColor"
>;

interface UseTransPrideProps {
  script: ParsedScript | null;
  options: ScriptOptions;
  updateOption: UpdateOption;
  /** Sets the colour option and the script's `_meta` colour together */
  onColorChange: (color: ScriptColor) => void;
}

/**
 * Easter egg: the trans flag button restyles the sheet in the flag's colours,
 * remembering the styling from before so it can be undone. Loading another
 * script forgets it, since undoing would apply the old script's colours.
 */
export function useTransPride({
  script,
  options,
  updateOption,
  onColorChange,
}: UseTransPrideProps) {
  const [before, setBefore] = useState<PrideSnapshot | null>(null);

  useEffect(() => setBefore(null), [script]);

  const restyle = ({ color, solidTitle, titleShadowColor }: PrideSnapshot) => {
    onColorChange(color);
    updateOption("solidTitle", solidTitle);
    updateOption("titleShadowColor", titleShadowColor);
  };

  const apply = () => {
    logTransFlag(script);
    // Clicking again keeps the original styling to undo back to
    if (!before) {
      const { color, solidTitle, titleShadowColor } = options;
      setBefore({ color, solidTitle, titleShadowColor });
    }
    restyle({
      color: TRANS_FLAG_COLORS,
      solidTitle: true,
      titleShadowColor: TRANS_FLAG_SHADOW,
    });
  };

  const undo = () => {
    if (!before) return;
    restyle(before);
    setBefore(null);
  };

  return { apply, undo, canUndo: before !== null };
}
