import { useEffect } from "preact/hooks";
import type { Script } from "botc-script-checker";
import type { ParsedScript, ScriptOptions } from "botc-character-sheet";
import { DEFAULT_OPTIONS, randomColor } from "../types/options";
import { hasUrlParam } from "../utils/urlOptions";
import { updateScriptMeta } from "../utils/scriptMetadata";
import {
  appendColor,
  removeColorAt,
  replaceColorAt,
  type ScriptColor,
} from "../utils/colorList";
import type { UpdateOption } from "./useScriptOptions";

interface UseScriptMetadataOptionsProps {
  script: ParsedScript | null;
  rawScript: Script | null;
  options: ScriptOptions;
  updateOption: UpdateOption;
  updateScriptMetadata: (script: Script) => void;
}

/** The script's `_meta` value for a logo option ("" means no logo) */
const metaLogo = (logo: string) => logo || undefined;

/**
 * Keeps the options that are also stored in the script's metadata (colour,
 * logo and icon URL template) in step with it. Loading a script takes them
 * from its metadata, unless a URL parameter set them, in which case the URL's
 * value is written into the metadata instead. Changing them writes them into
 * the metadata too, so they travel with the script JSON.
 */
export function useScriptMetadataOptions({
  script,
  rawScript,
  options,
  updateOption,
  updateScriptMetadata,
}: UseScriptMetadataOptionsProps) {
  const writeMeta = (changes: Record<string, unknown>) => {
    if (rawScript) updateScriptMetadata(updateScriptMeta(rawScript, changes));
  };

  useEffect(() => {
    if (!script) return;
    const metaChanges: Record<string, unknown> = {};

    // sanitizeScript() has already guaranteed metadata.colour is a valid hex
    // value; this check is only for TS narrowing (colour isn't a declared
    // ScriptMetadata field, so its static type is `unknown`)
    if (hasUrlParam("color")) {
      metaChanges.colour = options.color;
    } else {
      const colour = script.metadata?.colour;
      if (typeof colour === "string" || Array.isArray(colour)) {
        updateOption("color", colour);
      }
    }

    if (hasUrlParam("logo")) {
      metaChanges.logo = metaLogo(options.logo);
    } else {
      updateOption("logo", script.metadata?.logo || "");
    }

    // Icon URL template: only active when explicitly set in script metadata
    const metaIconUrl = script.metadata?.iconUrlTemplate;
    updateOption(
      "iconUrlTemplate",
      typeof metaIconUrl === "string"
        ? metaIconUrl
        : DEFAULT_OPTIONS.iconUrlTemplate,
    );

    // Written together: each write starts from the same rawScript, so
    // separate writes would undo each other
    if (Object.keys(metaChanges).length > 0) writeMeta(metaChanges);
  }, [script]);

  const handleColorChange = (color: ScriptColor) => {
    updateOption("color", color);
    writeMeta({ colour: color });
  };

  const handleLogoChange = (logo: string) => {
    updateOption("logo", logo);
    writeMeta({ logo: metaLogo(logo) });
  };

  return {
    handleColorChange,
    handleColorArrayChange: (index: number, color: string) => {
      if (Array.isArray(options.color)) {
        handleColorChange(replaceColorAt(options.color, index, color));
      }
    },
    handleAddColor: () =>
      handleColorChange(appendColor(options.color, randomColor())),
    handleRemoveColor: (index: number) => {
      if (Array.isArray(options.color) && options.color.length > 1) {
        handleColorChange(removeColorAt(options.color, index));
      }
    },
    handleLogoChange,
  };
}
