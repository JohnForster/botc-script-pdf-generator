import { LANGUAGE_PACKS, ScriptOptions } from "botc-character-sheet";
import { Select } from "../ui";
import { FEEDBACK_FORM_URL } from "../../utils/feedback";

interface LanguageSelectProps {
  options: ScriptOptions;
  onOptionChange: <K extends keyof ScriptOptions>(
    key: K,
    value: ScriptOptions[K],
  ) => void;
}

export function LanguageSelect({
  options,
  onOptionChange,
}: LanguageSelectProps) {
  return (
    <Select
      label="Language (beta)"
      value={options.language}
      options={LANGUAGE_PACKS.map((pack) => ({
        value: pack.code,
        label: pack.name,
      }))}
      onChange={(value) => onOptionChange("language", value)}
      hint={
        <>
          {options.language !== "en" && (
            <>
              <a
                href={FEEDBACK_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Improve translation
              </a>
              {" · "}
            </>
          )}
          <a href={FEEDBACK_FORM_URL} target="_blank" rel="noopener noreferrer">
            Suggest a language
          </a>
        </>
      }
    />
  );
}
