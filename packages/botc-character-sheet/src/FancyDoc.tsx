import { CharacterSheet } from "./pages/CharacterSheet";
import { NightSheet } from "./pages/NightSheet";
import { SheetBack } from "./pages/SheetBack";
import { NightOrders, ParsedScript, ScriptOptions } from "./types";
import { getFabledOrLoric } from "./utils/fabledOrLoric";
import {
  groupCharactersByTeam,
  findJinxes,
  resolveJinxCharacters,
} from "./utils/scriptUtils";
import "./FancyDoc.css";
import { InfoSheet } from "./pages/InfoSheet";
import { CustomFontFace, CUSTOM_TITLE_FONT } from "./components/CustomFontFace";
import { getLabels } from "./i18n";

export type FancyDocProps = {
  script: ParsedScript;
  options: ScriptOptions;
  nightOrders: NightOrders;
};

export function FancyDoc({
  script,
  options: rawOptions,
  nightOrders,
}: FancyDocProps) {
  // If a custom font URL is provided, inject a @font-face and override titleStyle.font
  const hasCustomFont = !!rawOptions.titleStyle.customFontUrl;
  const options = hasCustomFont
    ? {
        ...rawOptions,
        titleStyle: { ...rawOptions.titleStyle, font: CUSTOM_TITLE_FONT },
      }
    : rawOptions;

  const title =
    script.metadata?.name || getLabels(options.language).defaultTitle;
  const groupedCharacters = groupCharactersByTeam(script.characters);
  const jinxes = options.showJinxes
    ? findJinxes(script.characters, options.useOldJinxes)
    : [];
  const resolvedJinxes = resolveJinxCharacters(jinxes, script.characters);
  const fabledAndLoric = options.showFabledAndLoric
    ? getFabledOrLoric(script.characters, options.iconUrlTemplate)
    : [];

  return (
    <div className="sheet-wrapper">
      {hasCustomFont && (
        <CustomFontFace url={rawOptions.titleStyle.customFontUrl} />
      )}
      {Array(options.numberOfCharacterSheets)
        .fill(true)
        .map((_, i) => (
          <div className={i === 0 ? "" : "print-only"}>
            <CharacterSheet
              title={title}
              author={options.showAuthor ? script.metadata?.author : undefined}
              characters={groupedCharacters}
              jinxes={jinxes}
              fabledOrLoric={fabledAndLoric}
              bootleggerRules={script.metadata?.bootlegger}
              options={options}
            />
            <div style="break-after:page;"></div>

            {options.overleaf === "backingSheet" && (
              <>
                <SheetBack
                  title={title}
                  nightOrders={nightOrders}
                  options={options}
                />
                <div style="break-after:page;"></div>
              </>
            )}

            {options.overleaf === "infoSheet" && (
              <>
                <InfoSheet
                  title={title}
                  firstNightOrder={nightOrders.first}
                  otherNightOrder={nightOrders.other}
                  bootleggerRules={script.metadata?.bootlegger}
                  jinxes={resolvedJinxes}
                  fabledOrLoric={fabledAndLoric}
                  travellers={groupedCharacters.traveller}
                  options={options}
                />
                <div style="break-after:page;"></div>
              </>
            )}
          </div>
        ))}

      {options.showNightSheet && (
        <>
          <NightSheet
            title={title}
            characters={script.characters}
            bootleggerRules={script.metadata?.bootlegger}
            firstNightOrder={nightOrders.first}
            otherNightOrder={nightOrders.other}
            options={options}
          />
        </>
      )}
    </div>
  );
}
