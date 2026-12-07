import "./PlayerCount.css";
import { SheetLabels } from "../i18n";

const PLAYER_COUNTS = {
  "5": [3, 0, 1, 1],
  "6": [3, 1, 1, 1],
  "7": [5, 0, 1, 1],
  "8": [5, 1, 1, 1],
  "9": [5, 2, 1, 1],
  "10": [7, 0, 2, 1],
  "11": [7, 1, 2, 1],
  "12": [7, 2, 2, 1],
  "13": [9, 0, 3, 1],
  "14": [9, 1, 3, 1],
  "15+": [9, 2, 3, 1],
};

export type PlayerCountProps = {
  background?: boolean;
  labels: SheetLabels;
};

export const PlayerCount = ({
  background = true,
  labels,
}: PlayerCountProps) => {
  return (
    <>
      <div
        className={`player-count-container ${
          background ? "with-background" : ""
        }`}
      >
        <div className="count-column titles">
          <div className="row-title">{labels.players}</div>
          <div className="row-title good-count">{labels.townsfolk}</div>
          <div className="row-title good-count">{labels.outsiders}</div>
          <div className="row-title evil-count">{labels.minions}</div>
          <div className="row-title evil-count">{labels.demons}</div>
        </div>
        {Object.entries(PLAYER_COUNTS).map(([playerCount, teamCounts]) => (
          <div className="count-column">
            <div className="player-count">{playerCount}</div>
            <div className="good-count">{teamCounts[0]}</div>
            <div className="good-count">{teamCounts[1]}</div>
            <div className="evil-count">{teamCounts[2]}</div>
            <div className="evil-count">{teamCounts[3]}</div>
          </div>
        ))}
      </div>
    </>
  );
};
