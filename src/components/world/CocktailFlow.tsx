import { COCKTAIL_VISIONS, type CocktailVision } from "./cocktail-visions";

export function CocktailFlow({ id, vision, normal }: { id: string; vision: CocktailVision | undefined; normal: boolean }) {
  if (!vision) return null;
  const {warp, freq, seed, beat} = COCKTAIL_VISIONS[vision];
  const scale = normal ? warp : Math.max(2, Math.round(warp * .52));
  return <svg className="bl-cocktail-defs" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <filter id={id} x="-7%" y="-7%" width="114%" height="114%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves="1" seed={seed} result="waves"/>
        <feDisplacementMap in="SourceGraphic" in2="waves" scale={scale} xChannelSelector="R" yChannelSelector="G">
          <animate attributeName="scale" values={`${scale};${scale * .76};${scale}`} dur={`${beat}s`} repeatCount="indefinite" />
        </feDisplacementMap>
      </filter>
    </defs>
  </svg>;
}
