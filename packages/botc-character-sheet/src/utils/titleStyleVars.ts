import type { TitleStyle } from "../types";

/**
 * CSS custom properties for a sheet's title. Spacing is in `em` so it scales
 * with each title's font size; `lineHeight` is passed in because the sheet
 * back uses its own.
 */
export function titleStyleVars(
  titleStyle: TitleStyle,
  lineHeight = titleStyle.lineHeight,
) {
  return {
    "--title-font": titleStyle.font,
    "--title-letter-spacing": `${titleStyle.letterSpacingPercent / 100}em`,
    "--title-word-spacing": `${titleStyle.wordSpacingPercent / 100}em`,
    "--title-line-height": `${lineHeight}mm`,
    "--title-margin-top": `${titleStyle.marginTop}mm`,
    "--title-margin-bottom": `${titleStyle.marginBottom}mm`,
  };
}
