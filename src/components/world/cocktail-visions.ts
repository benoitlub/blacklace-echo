import type { CSSProperties } from "react";

export const COCKTAIL_DURATION = 25_000;
export const COCKTAIL_VISIONS = {
  violette:  { hue: 28, sat: .41, ink: "#e991ff", accent: "#b0a7ff", warp: 8,  freq: ".016 .012", seed: 3,  beat: 7.5 },
  cosmique:  { hue: -23, sat: .33, ink: "#70f5fb", accent: "#d7abfb", warp: 13, freq: ".009 .013", seed: 12, beat: 8 },
  floraison: { hue: -9, sat: .14, ink: "#ffda8b", accent: "#ffb5ab", warp: 5,  freq: ".021 .026", seed: 5,  beat: 9 },
  feuch:     { hue: -47, sat: .58, ink: "#ff528e", accent: "#ffe899", warp: 16, freq: ".015 .038", seed: 8,  beat: 5.5 },
  reboot:    { hue: 104, sat: .30, ink: "#a2fff0", accent: "#f6f7ff", warp: 10, freq: ".041 .008", seed: 21, beat: 11 },
} as const;
export type CocktailVision = keyof typeof COCKTAIL_VISIONS;
export type CocktailIntensity = "normal" | "soft" | "off";
export const DEFAULT_VISION: CocktailVision = "cosmique";

export function isCocktailVision(value: unknown): value is CocktailVision {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(COCKTAIL_VISIONS, value);
}

export function cocktailStyle(vision: CocktailVision | undefined, intensity: CocktailIntensity): CSSProperties & Partial<Record<"--bl-saturation", number>> {
  if (!vision || intensity === "off") return {};
  const {hue, sat, ink, accent, beat} = COCKTAIL_VISIONS[vision];
  const level = intensity === "soft" ? .48 : 1;
  return {
    "--bl-saturation": 1 + sat * level,
    "--bl-hue": `${hue * level}deg`,
    "--bl-rv-saturation": 1 + sat * level * .82,
    "--bl-rv-hue": `${hue * level * .78}deg`,
    "--bl-vision-ink": ink,
    "--bl-vision-accent": accent,
    "--bl-vision-beat": `${beat}s`,
  } as CSSProperties;
}
