import { ParsedScript } from "botc-character-sheet";

const FIREBASE_URL = "https://logusage-dvbaqkhwga-uc.a.run.app";

/** Posts a log entry to Firebase, in production only */
const sendLog = (body: { [key: string]: any }) => {
  if (import.meta.env.DEV) {
    return;
  }

  fetch(FIREBASE_URL, {
    method: "POST",
    body: JSON.stringify({ app: "script-pdf-maker", ...body }),
    headers: {
      "x-password": "dungeon-mister",
      "Content-Type": "application/json",
    },
  }).catch(console.error);
};

export const logUsage = async (
  script: ParsedScript,
  other: { [key: string]: any } = {},
) => {
  sendLog({
    title: script.metadata?.name || "Untitled",
    author: script.metadata?.author || "Unknown",
    characterCount: script.characters.length,
    characters: script.characters.map((c) => c.id).join(", "),
    characterDetails: script.characters,
    meta: script.metadata,
    ...other,
  });
};

/** Logs a click on the trans flag easter egg (works without a script) */
export const logTransFlag = async (script: ParsedScript | null) => {
  sendLog({
    method: "trans-flag",
    title: "Trans Flag Clicked",
    author: script?.metadata?.author || "Unknown",
  });
};
