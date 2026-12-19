import type { ScriptCharacter, ScriptMetadata } from "botc-script-checker";

// Character types needed by the component
export type CharacterTeam =
  | "townsfolk"
  | "outsider"
  | "minion"
  | "demon"
  | "traveller"
  | "fabled";

export type ResolvedCharacter = ScriptCharacter & {
  edition?: string;
  isCustom?: boolean;
};

export interface GroupedCharacters {
  townsfolk: ResolvedCharacter[];
  outsider: ResolvedCharacter[];
  minion: ResolvedCharacter[];
  demon: ResolvedCharacter[];
  traveller: ResolvedCharacter[];
  fabled: ResolvedCharacter[];
  loric: ResolvedCharacter[];
}

export interface Jinx {
  characters: [string, string];
  jinx: string;
  oldJinx?: string;
}

export type NightMarker = "dawn" | "dusk" | "minioninfo" | "demoninfo";
export type NightOrderEntry = ResolvedCharacter | NightMarker;

export interface NightOrders {
  first: NightOrderEntry[];
  other: NightOrderEntry[];
}

export interface TitleStyle {
  font: string;
  /** Percentage of the title font size, so it scales with each title. */
  letterSpacingPercent: number;
  /** Percentage of the title font size, so it scales with each title. */
  wordSpacingPercent: number;
  lineHeight: number;
  backLineHeight: number;
  marginTop: number;
  marginBottom: number;
  customFontUrl: string;
}

export interface LogoStyle {
  /** Multiplier on the logo's default height (which matches the title band). */
  scale: number;
  /** Horizontal nudge in mm (positive moves right). Doesn't affect layout, so
   *  the title never reflows. */
  offsetX: number;
  /** Vertical nudge in mm (positive moves down). Doesn't affect layout. */
  offsetY: number;
  /** Take the logo out of the layout: it sits just left of the title, drawn
   *  over the swirls, and the title stays centred on its own. */
  floating: boolean;
}

export type AppearanceLevel =
  | "normal"
  | "compact"
  | "super-compact"
  | "mega-compact";

export interface ScriptOptions {
  color: string | string[];
  logo: string;
  showLogo: boolean;
  logoStyle: LogoStyle;
  showTitle: boolean;
  showAuthor: boolean;
  showJinxes: boolean;
  showFabledAndLoric: boolean;
  useOldJinxes: boolean;
  showSwirls: boolean;
  includeMargins: boolean;
  solidTitle: boolean;
  /** Hex colour of the character sheet title's drop shadow (drawn at 73% opacity). */
  titleShadowColor: string;
  appearance: AppearanceLevel;
  /** Compactness of the night sheet, independent of the character sheet. */
  nightSheetAppearance: AppearanceLevel;
  /** Night sheet side column: travellers in the script. */
  nightSheetTravellers: boolean;
  /** Night sheet side column: fabled and loric in the script. */
  nightSheetFabledAndLoric: boolean;
  /** Night sheet side column: jinxes between characters in the script. */
  nightSheetJinxes: boolean;
  overleaf: "backingSheet" | "infoSheet" | "none";
  showNightSheet: boolean;
  iconScale: number;
  formatMinorWords: boolean;
  displayNightOrder: boolean;
  displayPlayerCounts: boolean;
  numberOfCharacterSheets: number;
  inlineJinxIcons: "none" | "primary" | "both";
  iconUrlTemplate: string;
  titleStyle: TitleStyle;
  dimensions: PageDimensions;
  teensy: boolean;
  /** Language pack code for printed text (see `i18n/`). */
  language: string;
}

export interface ParsedScript {
  metadata: ScriptMetadata | null;
  characters: ScriptCharacter[];
}

export type NetworkPayload = {
  script: ParsedScript;
  options: ScriptOptions;
  nightOrders: NightOrders;
  filename: string;
};

export type PageDimensions = {
  width: number;
  height: number;
  margin: number;
  bleed: number;
};
