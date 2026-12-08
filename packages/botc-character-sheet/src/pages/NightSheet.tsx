import {
  NightMarker,
  NightOrderEntry,
  ResolvedCharacter,
  ScriptOptions,
} from "../types";
import { getImageSrc } from "../utils/nightOrder";
import "./NightSheet.css";
import { teamColours } from "../utils/colours";
import { BottomTrimSheet } from "../components/BottomTrimSheet";
import { JinxItem } from "../components/JinxesAndSpecial";
import { CharacterCard } from "./CharacterSection";
import {
  findJinxes,
  formatBootleggerRule,
  groupCharactersByTeam,
} from "../utils/scriptUtils";
import { getLabels, SheetLabels } from "../i18n";

export type NightSheetProps = {
  title: string;
  firstNightOrder?: NightOrderEntry[];
  otherNightOrder?: NightOrderEntry[];
  /** Every character in the script, for the side column. */
  characters?: ResolvedCharacter[];
  bootleggerRules?: string[];
  options: ScriptOptions;
};

export const NightSheet = ({
  title,
  firstNightOrder,
  otherNightOrder,
  characters = [],
  bootleggerRules = [],
  options,
}: NightSheetProps) => {
  const labels = getLabels(options.language);
  const appearance = options.nightSheetAppearance ?? "normal";
  const className = [
    "night-sheet",
    appearance !== "normal" ? `night-appearance-${appearance}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const sideColumn = (
    <NightSheetSideColumn
      characters={characters}
      bootleggerRules={bootleggerRules}
      options={options}
      labels={labels}
    />
  );

  const renderPage = (
    heading: string,
    order: NightOrderEntry[],
    night: "first" | "other",
  ) => (
    <BottomTrimSheet options={options} className={className}>
      <div className="night-sheet-heading">
        <h3 className="night-title">{heading}</h3>
        <h3 className="script-title">{title}</h3>
      </div>
      <div className="night-sheet-columns">
        <div className="night-sheet-order">
          {order.map((reminder) => (
            <NightSheetEntry
              entry={reminder}
              night={night}
              iconUrlTemplate={options.iconUrlTemplate}
              labels={labels}
            />
          ))}
        </div>
        {sideColumn}
      </div>
    </BottomTrimSheet>
  );

  return (
    <>
      {firstNightOrder &&
        renderPage(labels.firstNight, firstNightOrder, "first")}
      {otherNightOrder &&
        renderPage(labels.otherNights, otherNightOrder, "other")}
    </>
  );
};

type NightSheetSideColumnProps = {
  characters: ResolvedCharacter[];
  bootleggerRules: string[];
  options: ScriptOptions;
  labels: SheetLabels;
};

/**
 * What the night sheet's side column would show, given the toggles. Each list
 * is empty when its toggle is off or the script has none.
 */
export function getNightSheetSideContent(
  characters: ResolvedCharacter[],
  options: ScriptOptions,
) {
  const grouped = groupCharactersByTeam(characters);
  return {
    travellers: options.nightSheetTravellers ? grouped.traveller : [],
    // Fabled always come before loric, as on the other sheets
    fabledAndLoric: options.nightSheetFabledAndLoric
      ? [...grouped.fabled, ...grouped.loric]
      : [],
    jinxes: options.nightSheetJinxes
      ? findJinxes(characters, options.useOldJinxes)
      : [],
  };
}

/** Whether the side column is shown, or the night order takes the full width. */
export function hasNightSheetSideColumn(
  characters: ResolvedCharacter[],
  options: ScriptOptions,
) {
  const { travellers, fabledAndLoric, jinxes } = getNightSheetSideContent(
    characters,
    options,
  );
  return (
    travellers.length > 0 || fabledAndLoric.length > 0 || jinxes.length > 0
  );
}

/**
 * Travellers, fabled/loric and jinxes, styled as on the character sheet.
 * Renders nothing when every section is turned off or empty, so the night
 * order keeps the full page width.
 */
const NightSheetSideColumn = ({
  characters,
  bootleggerRules,
  options,
  labels,
}: NightSheetSideColumnProps) => {
  const { iconUrlTemplate } = options;
  if (!hasNightSheetSideColumn(characters, options)) return null;
  const { travellers, fabledAndLoric, jinxes } = getNightSheetSideContent(
    characters,
    options,
  );

  const charMap = new Map(
    characters.map((char) => [char.id.toLowerCase(), char]),
  );

  return (
    <div className="night-sheet-side">
      {travellers.length > 0 && (
        <section className="night-sheet-side-section">
          <h4 className="night-sheet-side-title">
            {labels.recommendedTravellers}
          </h4>
          {travellers.map((char) => (
            <CharacterCard
              key={char.id}
              character={char}
              color={teamColours.traveller}
              jinxedCharacters={[]}
              iconUrlTemplate={iconUrlTemplate}
              jinxedWithLabel={labels.jinxedWith}
            />
          ))}
        </section>
      )}
      {fabledAndLoric.length > 0 && (
        <section className="night-sheet-side-section">
          <h4 className="night-sheet-side-title">{labels.fabledAndLoric}</h4>
          {fabledAndLoric.map((char) => (
            <CharacterCard
              key={char.id}
              character={char}
              color={teamColours[char.team]}
              jinxedCharacters={[]}
              iconUrlTemplate={iconUrlTemplate}
              jinxedWithLabel={labels.jinxedWith}
              extraAbilities={
                char.id === "bootlegger"
                  ? bootleggerRules.map(formatBootleggerRule)
                  : undefined
              }
            />
          ))}
        </section>
      )}
      {jinxes.length > 0 && (
        <section className="night-sheet-side-section">
          <h4 className="night-sheet-side-title">{labels.jinxes}</h4>
          {jinxes.map((jinx, i) => (
            <JinxItem
              key={`jinx-${i}`}
              jinx={jinx}
              charMap={charMap}
              iconUrlTemplate={iconUrlTemplate}
            />
          ))}
        </section>
      )}
    </div>
  );
};

type NightSheetEntryProps = {
  entry: NightOrderEntry;
  night: "first" | "other";
  iconUrlTemplate?: string;
  labels: SheetLabels;
};

const ReminderIcon = () => (
  <img className="reminder-icon" src="/images/reminder.png"></img>
);

export const NightSheetEntry = (props: NightSheetEntryProps) => {
  const src = getImageSrc(props.entry, props.iconUrlTemplate);
  const { reminderText, name } = getReminderText(
    props.entry,
    props.night,
    props.labels,
  );
  const colour =
    typeof props.entry === "string" ? "#222" : teamColours[props.entry.team];
  if (!reminderText) {
    console.warn("No reminder text found for:", props.entry);
    return <></>;
  }

  const replaceReminders = (str: string) =>
    str
      .split(":reminder:")
      .flatMap((u, i) => (i === 0 ? [u] : [<ReminderIcon />, u]));

  const renderText = (text: string) => {
    const withBold = text
      .split("*")
      .map((t, i) => (i % 2 === 0 ? t : <strong>{t}</strong>))
      .map((t) => (typeof t === "string" ? replaceReminders(t) : t));
    return <>{withBold}</>;
  };

  const isMarker = typeof props.entry === "string";

  return (
    <div className="night-sheet-entry">
      <img src={src} className={isMarker ? "marker-icon" : undefined}></img>
      <div className="night-sheet-entry-text">
        <p className="reminder-name" style={{ color: colour }}>
          {name}
        </p>
        <p className="reminder-text">{renderText(reminderText)}</p>
      </div>
    </div>
  );
};

const getReminderText = (
  entry: NightOrderEntry,
  night: "first" | "other",
  labels: SheetLabels,
) => {
  if (typeof entry === "object") {
    const reminderText =
      night === "first" ? entry.firstNightReminder : entry.otherNightReminder;
    const name = entry.name;
    return { reminderText, name };
  } else {
    const reminder = getMarkerReminders(labels)[entry];
    const reminderText =
      night === "first" ? reminder.first : (reminder.other ?? "");
    const name = reminder.name;
    return { reminderText, name };
  }
};

const getMarkerReminders = (
  labels: SheetLabels,
): Record<NightMarker, { first: string; name: string; other?: string }> => ({
  dusk: {
    name: labels.duskName,
    first: labels.duskFirst,
    other: labels.duskOther,
  },
  dawn: {
    name: labels.dawnName,
    first: labels.dawnFirst,
    other: labels.dawnOther,
  },
  demoninfo: { name: labels.demonInfoName, first: labels.demonInfoFirst },
  minioninfo: { name: labels.minionInfoName, first: labels.minionInfoFirst },
});
