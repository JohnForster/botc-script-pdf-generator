import { IconButton, Slider } from "../ui";
import { DEFAULT_OPTIONS } from "../../types/options";
import { colorDarkness, darknessToGrey } from "../../utils/shadowDarkness";

interface TitleShadowSliderProps {
  color: string;
  onChange: (color: string) => void;
}

/**
 * How dark the title's drop shadow is. The default shadow is gold; moving
 * the slider makes it grey, and the reset button brings the gold back.
 */
export function TitleShadowSlider({ color, onChange }: TitleShadowSliderProps) {
  const isDefault = color === DEFAULT_OPTIONS.titleShadowColor;
  const darkness = colorDarkness(color);
  return (
    <Slider
      label="Title shadow"
      value={darkness}
      min={0}
      max={100}
      step={1}
      displayValue={isDefault ? "Gold" : `${darkness}%`}
      onChange={(value) => onChange(darknessToGrey(value))}
    >
      {!isDefault && (
        <IconButton
          title="Reset to the gold shadow"
          onClick={() => onChange(DEFAULT_OPTIONS.titleShadowColor)}
        >
          ↺
        </IconButton>
      )}
    </Slider>
  );
}
