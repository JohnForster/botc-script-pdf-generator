import enJson from "./packs/en.json";
import frJson from "./packs/fr.json";
import deJson from "./packs/de.json";
import esJson from "./packs/es.json";
import itJson from "./packs/it.json";
import ptPTJson from "./packs/pt-PT.json";

/** Every piece of fixed text printed on the sheets. Templates use `{name}`
 *  placeholders, filled in with `formatLabel`. */
export interface SheetLabels {
  townsfolk: string;
  outsiders: string;
  minions: string;
  demons: string;
  players: string;
  firstNight: string;
  otherNights: string;
  notFirstNight: string;
  byAuthor: string;
  defaultTitle: string;
  jinxes: string;
  jinxedWith: string;
  fabledAndLoric: string;
  recommendedTravellers: string;
  characterCounts: string;
  scriptTemplateBy: string;
  duskName: string;
  duskFirst: string;
  duskOther: string;
  dawnName: string;
  dawnFirst: string;
  dawnOther: string;
  minionInfoName: string;
  minionInfoFirst: string;
  demonInfoName: string;
  demonInfoFirst: string;
}
export type SheetLabelKey = keyof SheetLabels;

export interface LanguagePack {
  /** BCP 47 code, stored in `ScriptOptions.language`. */
  code: string;
  /** The language's name in that language, shown in the picker. */
  name: string;
  /** Keys with no official translation (written by us rather than taken from
   *  translation.botc.app), so they're the first to check on feedback. */
  unofficial?: string[];
  /** Missing keys fall back to English. */
  labels: Partial<SheetLabels>;
  /** Words shrunk on the backing-sheet title when "format minor words" is on. */
  minorWords?: string[];
}

export const DEFAULT_LANGUAGE = "en";

// English is the fallback, so it must define every label.
const en: LanguagePack & { labels: SheetLabels; minorWords: string[] } = enJson;

export const LANGUAGE_PACKS: LanguagePack[] = [
  en,
  frJson,
  deJson,
  esJson,
  itJson,
  ptPTJson,
];

const PACKS_BY_CODE = new Map(LANGUAGE_PACKS.map((p) => [p.code, p]));

export function isSupportedLanguage(code: unknown): code is string {
  return typeof code === "string" && PACKS_BY_CODE.has(code);
}

function getPack(code: string | undefined): LanguagePack {
  return PACKS_BY_CODE.get(code ?? DEFAULT_LANGUAGE) ?? en;
}

const labelCache = new Map<string, SheetLabels>();

/** Labels for a language, with English filling any gaps. Unknown codes
 *  (e.g. options saved before a pack was removed) get English. */
export function getLabels(code: string | undefined): SheetLabels {
  const pack = getPack(code);
  let labels = labelCache.get(pack.code);
  if (!labels) {
    const overrides = Object.fromEntries(
      Object.entries(pack.labels).filter(([, v]) => !!v?.trim()),
    );
    labels = { ...en.labels, ...overrides };
    labelCache.set(pack.code, labels);
  }
  return labels;
}

export function getMinorWords(code: string | undefined): string[] {
  return getPack(code).minorWords ?? en.minorWords;
}

/** Fills `{name}` placeholders. Unknown placeholders are left as-is. */
export function formatLabel(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? values[key] : match,
  );
}
