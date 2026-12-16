import type { Script } from "botc-script-checker";

/**
 * Returns a copy of the script with `changes` merged into its `_meta`
 * element. A change to `undefined` drops that field when the script is
 * serialised. Scripts without a `_meta` element are returned unchanged.
 */
export function updateScriptMeta(
  script: Script,
  changes: Record<string, unknown>,
): Script {
  return script.map((element) =>
    typeof element === "object" &&
    element !== null &&
    "id" in element &&
    element.id === "_meta"
      ? { ...element, ...changes }
      : element,
  ) as Script;
}
