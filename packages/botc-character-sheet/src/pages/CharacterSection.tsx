import { ResolvedCharacter, Jinx } from "../types";
import {
  getJinxedCharacters,
  getImageUrl,
  getGenericIconUrl,
} from "../utils/scriptUtils";
import { formatLabel } from "../i18n";

interface CharacterSectionProps {
  title: string;
  characters: ResolvedCharacter[];
  charNameColor: string;
  jinxes: Jinx[];
  allCharacters: ResolvedCharacter[];
  inlineJinxIcons: "none" | "primary" | "both";
  iconUrlTemplate?: string;
  /** Tooltip template for inline jinx icons, with a `{character}` slot. */
  jinxedWithLabel: string;
}
// Threshold to switch from evenly spaced to space-between layout
const BALANCE_POINT = 8;
export function CharacterSection({
  title,
  characters,
  charNameColor,
  jinxes,
  allCharacters: allChars,
  inlineJinxIcons,
  iconUrlTemplate,
  jinxedWithLabel,
}: CharacterSectionProps) {
  const justifyContent =
    characters.length > BALANCE_POINT
      ? "space-between"
      : characters.length % 2 === 0
        ? "space-around"
        : "flex-start";

  const midpoint = calculateMidpoint(characters);

  return (
    <div className="character-section">
      <h2 className="section-title">{title}</h2>
      <div className="character-list">
        <div className="character-column" style={{ justifyContent }}>
          {characters.slice(0, midpoint).map((char) => (
            <CharacterCard
              key={char.id}
              character={char}
              color={charNameColor}
              iconUrlTemplate={iconUrlTemplate}
              jinxedWithLabel={jinxedWithLabel}
              jinxedCharacters={getJinxedCharacters(
                char,
                jinxes,
                allChars,
                inlineJinxIcons,
              )}
            />
          ))}
        </div>
        <div className="character-column" style={{ justifyContent }}>
          {characters.slice(midpoint, characters.length).map((char) => (
            <CharacterCard
              key={char.id}
              character={char}
              color={charNameColor}
              iconUrlTemplate={iconUrlTemplate}
              jinxedWithLabel={jinxedWithLabel}
              jinxedCharacters={getJinxedCharacters(
                char,
                jinxes,
                allChars,
                inlineJinxIcons,
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
interface CharacterCardProps {
  character: ResolvedCharacter;
  color: string;
  jinxedCharacters: ResolvedCharacter[];
  iconUrlTemplate?: string;
  jinxedWithLabel: string;
  /** Extra lines shown under the ability (e.g. Bootlegger rules). */
  extraAbilities?: string[];
}
export function CharacterCard({
  character,
  color,
  jinxedCharacters,
  iconUrlTemplate,
  jinxedWithLabel,
  extraAbilities = [],
}: CharacterCardProps) {
  const renderAbility = (ability: string) => {
    // Match square brackets at the end of the ability
    const match = ability.match(/^(.*?)(\[.*?\])$/);

    if (match) {
      const [, beforeBrackets, brackets] = match;
      return (
        <>
          {beforeBrackets}
          <strong className="setup-ability">{brackets}</strong>
        </>
      );
    }

    return ability;
  };

  const imageUrl = getImageUrl(character, iconUrlTemplate);
  return (
    <div className="character-card">
      <div className="character-icon-wrapper">
        <img
          src={imageUrl ?? getGenericIconUrl(character.team)}
          alt={character.name}
          className="character-icon"
        />
      </div>
      <div className="character-info">
        <h3 className="character-name" style={{ color: color }}>
          {character.name}
          {jinxedCharacters.length > 0 && (
            <span className="inline-jinx-icons">
              {jinxedCharacters.map((jinxedChar) => {
                const jinxImageUrl = getImageUrl(jinxedChar, iconUrlTemplate);
                return (
                  <img
                    key={jinxedChar.id}
                    src={jinxImageUrl ?? getGenericIconUrl(jinxedChar.team)}
                    alt={jinxedChar.name}
                    className="inline-jinx-icon"
                    title={formatLabel(jinxedWithLabel, {
                      character: jinxedChar.name,
                    })}
                  />
                );
              })}
            </span>
          )}
        </h3>
        <p className="character-ability">{renderAbility(character.ability)}</p>
        {extraAbilities.map((line, i) => (
          <p key={`extra-ability-${i}`} className="character-ability">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}
function calculateMidpoint(characters: ResolvedCharacter[]): number {
  const midpoint = Math.ceil(characters.length / 2);

  if (characters.length % 2 === 0 || characters.length <= BALANCE_POINT) {
    return midpoint;
  }
  const leftWeightedMidpoint = midpoint;
  const rightWeightedMidpoint = midpoint - 1;

  const largerFirstHalf = characters.slice(0, leftWeightedMidpoint);
  const largerSecondHalf = characters.slice(rightWeightedMidpoint - 1);

  const totalAbilityLengthFirstHalf = largerFirstHalf.reduce(
    (sum, char) => sum + char.ability.length,
    0,
  );
  const totalAbilityLengthSecondHalf = largerSecondHalf.reduce(
    (sum, char) => sum + char.ability.length,
    0,
  );

  // Return the midpoint that results in more balanced ability lengths
  return totalAbilityLengthFirstHalf < totalAbilityLengthSecondHalf
    ? leftWeightedMidpoint
    : rightWeightedMidpoint;
}
