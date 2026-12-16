import { useState, useEffect, useCallback } from "preact/hooks";
import type { ScriptOptions } from "botc-character-sheet";
import { getInitialOptionsFromUrl } from "../utils/urlOptions";
import { mergeAndValidateOptions } from "../utils/optionsValidation";
import { withDerivedOptions } from "../utils/derivedOptions";
import type { ValidationIssue } from "../types/validation";

export type UpdateOption = <K extends keyof ScriptOptions>(
  key: K,
  value: ScriptOptions[K],
) => void;

/**
 * The editor's sheet options: starts from localStorage and URL parameters,
 * and is saved back to localStorage on every change.
 */
export function useScriptOptions() {
  const [initial] = useState(getInitialOptionsFromUrl);
  const [options, setOptions] = useState<ScriptOptions>(initial.options);
  const [optionsIssues, setOptionsIssues] = useState<ValidationIssue[]>(
    initial.issues,
  );

  useEffect(() => {
    localStorage.setItem("options", JSON.stringify(options));
  }, [options]);

  /** A change the user makes, with its knock-on effects on other options */
  const updateOption: UpdateOption = useCallback((key, value) => {
    setOptions((prev) => withDerivedOptions(prev, { ...prev, [key]: value }));
  }, []);

  /** Like setOptions, but as if the user made the change themselves */
  const setOptionsWithDerived = useCallback(
    (updater: (prev: ScriptOptions) => ScriptOptions) =>
      setOptions((prev) => withDerivedOptions(prev, updater(prev))),
    [],
  );

  /**
   * Replaces the options with saved or shared ones, which may come from an
   * older version or be hand-edited, so they're validated first. Saved
   * fine-tuning is kept as is, without derived changes.
   */
  const restoreOptions = useCallback((unvalidated: unknown) => {
    const { options: merged, issues } = mergeAndValidateOptions(unvalidated);
    setOptions(merged);
    setOptionsIssues(issues);
  }, []);

  return {
    options,
    optionsIssues,
    setOptions,
    setOptionsWithDerived,
    updateOption,
    restoreOptions,
  };
}
