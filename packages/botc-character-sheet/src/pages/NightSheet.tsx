import { NightMarker, NightOrderEntry, ScriptOptions } from "../types";
import { getImageSrc } from "../utils/nightOrder";
import "./NightSheet.css";
import { teamColours } from "../utils/colours";
import { BottomTrimSheet } from "../components/BottomTrimSheet";
import { getLabels, SheetLabels } from "../i18n";

export type NightSheetProps = {
  title: string;
  firstNightOrder?: NightOrderEntry[];
  otherNightOrder?: NightOrderEntry[];
  options: ScriptOptions;
};

export const NightSheet = ({
  title,
  firstNightOrder,
  otherNightOrder,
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
  return (
    <>
      {firstNightOrder && (
        <BottomTrimSheet options={options} className={className}>
          <div className="night-sheet-heading">
            <h3 className="night-title">{labels.firstNight}</h3>
            <h3 className="script-title">{title}</h3>
          </div>
          <div className="night-sheet-order">
            {firstNightOrder.map((reminder) => (
              <NightSheetEntry
                entry={reminder}
                night="first"
                iconUrlTemplate={options.iconUrlTemplate}
                labels={labels}
              />
            ))}
          </div>
        </BottomTrimSheet>
      )}
      {otherNightOrder && (
        <BottomTrimSheet options={options} className={className}>
          <div className="night-sheet-heading">
            <h3 className="night-title">{labels.otherNights}</h3>
            <h3 className="script-title">{title}</h3>
          </div>
          <div className="night-sheet-order">
            {otherNightOrder.map((reminder) => (
              <NightSheetEntry
                entry={reminder}
                night="other"
                iconUrlTemplate={options.iconUrlTemplate}
                labels={labels}
              />
            ))}
          </div>
        </BottomTrimSheet>
      )}
    </>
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
