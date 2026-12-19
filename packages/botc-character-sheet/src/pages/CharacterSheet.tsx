import { type CSSProperties } from "preact";
import {
  teamColours,
  titleShadow,
  normalizeColors,
  createGradient,
  createOverlayBackground,
} from "../utils/colours";
import "./CharacterSheet.css";
import { GroupedCharacters, Jinx, LogoStyle, ScriptOptions } from "../types";
import { FabledOrLoric } from "../utils/fabledOrLoric";
import { JinxesAndSpecial } from "../components/JinxesAndSpecial";
import { CharacterSection } from "./CharacterSection";
import { PrintablePage } from "../components/PrintablePage";
import { formatLabel, getLabels, SheetLabels } from "../i18n";
import { titleStyleVars } from "../utils/titleStyleVars";

interface CharacterSheetProps {
  title: string;
  author?: string;
  characters: GroupedCharacters;
  jinxes: Jinx[];
  fabledOrLoric?: FabledOrLoric[];
  bootleggerRules?: string[];
  options: ScriptOptions;
}

export function CharacterSheet({
  title,
  author,
  characters,
  jinxes = [],
  fabledOrLoric = [],
  bootleggerRules = [],
  options,
}: CharacterSheetProps) {
  const {
    color,
    logo,
    showLogo,
    logoStyle,
    showTitle,
    showSwirls,
    includeMargins,
    solidTitle,
    titleShadowColor,
    iconScale,
    appearance,
    inlineJinxIcons,
    iconUrlTemplate,
    dimensions,
  } = options;
  const labels = getLabels(options.language);
  const sections = [
    {
      key: "townsfolk",
      title: labels.townsfolk,
      chars: characters.townsfolk,
      color: teamColours["townsfolk"],
    },
    {
      key: "outsider",
      title: labels.outsiders,
      chars: characters.outsider,
      color: teamColours["outsider"],
    },
    {
      key: "minion",
      title: labels.minions,
      chars: characters.minion,
      color: teamColours["minion"],
    },
    {
      key: "demon",
      title: labels.demons,
      chars: characters.demon,
      color: teamColours["demon"],
    },
  ].filter((section) => section.chars.length > 0);

  // Older saved options / share links predate logoStyle.
  const logoVars = { ...DEFAULT_LOGO_STYLE, ...logoStyle };

  const colors = normalizeColors(color);
  const gradient = createGradient(colors, 20);

  const appearanceClass =
    appearance !== "normal" ? `appearance-${appearance}` : "";
  const sheetClassName = ["character-sheet", appearanceClass]
    .filter(Boolean)
    .join(" ");

  return (
    <PrintablePage dimensions={dimensions}>
      <div
        className={sheetClassName}
        id="character-sheet"
        style={
          {
            "--header-gradient": gradient,
            "--title-shadow": titleShadow(titleShadowColor),
            "--sidebar-width": options.teensy ? "10mm" : "15mm",
            ...titleStyleVars(options.titleStyle),
            "--icon-scale": (iconScale / 1.7).toString(),
            "--logo-scale": logoVars.scale.toString(),
            // Offsets are applied as a translate so they never change how much
            // room the title has — otherwise the title could suddenly unwrap
            // onto one line and overlap the logo.
            "--logo-offset-x": `${logoVars.offsetX}mm`,
            "--logo-offset-y": `${logoVars.offsetY}mm`,
            transform: includeMargins ? "scale(0.952)" : undefined,
          } as CSSProperties
        }
      >
        <img
          className="character-sheet-background"
          src="/images/parchment_texture_a4_lightened.jpg"
        ></img>
        <Sidebar color={color} />
        <div className="sheet-content">
          <Header
            showSwirls={showSwirls}
            showTitle={showTitle}
            title={title}
            author={author}
            logo={showLogo ? logo : undefined}
            logoFloating={logoVars.floating}
            solidHeader={solidTitle}
            labels={labels}
          />

          <div className="characters-grid">
            {sections.map((section, i) => (
              <>
                <CharacterSection
                  key={section.key}
                  title={section.title.toUpperCase()}
                  characters={section.chars}
                  charNameColor={section.color}
                  jinxes={jinxes}
                  allCharacters={[
                    ...characters.townsfolk,
                    ...characters.outsider,
                    ...characters.minion,
                    ...characters.demon,
                  ]}
                  inlineJinxIcons={inlineJinxIcons}
                  iconUrlTemplate={iconUrlTemplate}
                  jinxedWithLabel={labels.jinxedWith}
                />
                {i < sections.length - 1 && (
                  <img src="/images/divider.png" className="section-divider" />
                )}
              </>
            ))}
            {(jinxes.length > 0 || fabledOrLoric.length > 0) && (
              <>
                <img src="/images/divider.png" className="section-divider" />
                <JinxesAndSpecial
                  fabledAndLoric={fabledOrLoric}
                  jinxes={jinxes}
                  allCharacters={[
                    ...characters.townsfolk,
                    ...characters.outsider,
                    ...characters.minion,
                    ...characters.demon,
                  ]}
                  bootleggerRules={bootleggerRules}
                  iconUrlTemplate={iconUrlTemplate}
                />
              </>
            )}
          </div>

          <div className="sheet-footer">
            <span className="asterisk">*</span>
            {labels.notFirstNight}
          </div>
          <img
            className="ccc-logo"
            src="/images/ccc-parchment.png"
            alt="Community Created Content"
          />
          <div className="author-credit">
            <p>© Steven Medway bloodontheclocktower.com</p>
            <p>{labels.scriptTemplateBy} John Forster ravenswoodstudio.xyz</p>
          </div>
        </div>
      </div>{" "}
    </PrintablePage>
  );
}

const DEFAULT_LOGO_STYLE: LogoStyle = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  floating: false,
};

function Header({
  showSwirls,
  showTitle,
  title,
  author,
  logo,
  logoFloating = false,
  solidHeader = false,
  labels,
}: {
  showSwirls: boolean;
  showTitle: boolean;
  title: string;
  author?: string;
  logo?: string;
  logoFloating?: boolean;
  solidHeader?: boolean;
  labels: SheetLabels;
}) {
  // If showTitle is false and there's no logo and no swirls, hide header entirely
  if (!showTitle && !logo && !showSwirls) {
    return null;
  }

  // A floating logo hangs off the title, so it needs a title to anchor to.
  const floating = Boolean(logo) && logoFloating && showTitle;

  return (
    <>
      <h1 className="sheet-header">
        {showSwirls && (
          <img
            src="/images/black-swirl-divider.png"
            className="swirl-divider"
          ></img>
        )}

        {logo && !floating && <img className="script-logo" src={logo}></img>}
        {showTitle && (
          <div className="sheet-title-anchor">
            {floating && (
              <img className="script-logo script-logo-floating" src={logo} />
            )}
            <span
              style={{
                mixBlendMode: solidHeader ? "normal" : "multiply",
              }}
            >
              {title}
            </span>
          </div>
        )}
        {showSwirls && (
          <img
            src="/images/black-swirl-divider.png"
            className="swirl-divider flip"
          ></img>
        )}
      </h1>
      {author && (
        <h2 className="sheet-author">
          {formatLabel(labels.byAuthor, { author })}
        </h2>
      )}
    </>
  );
}

function Sidebar({ color }: { color: string | string[] }) {
  const overlayBackground = createOverlayBackground(color, 190);
  return (
    <div className="sidebar-container">
      <div className="sidebar-background"></div>
      <div
        className="sidebar-overlay"
        style={{ background: overlayBackground }}
      ></div>
    </div>
  );
}
