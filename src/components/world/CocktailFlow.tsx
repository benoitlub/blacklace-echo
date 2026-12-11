export function CocktailFlow({ id, active, normal }: { id: string; active: boolean; normal: boolean }) {
  if (!active) return null;
  const scale = normal ? 13 : 7;
  return <svg className="bl-cocktail-defs" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <filter id={id} x="-7%" y="-7%" width="114%" height="114%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".009 .013" numOctaves="1" seed="12" result="waves">
          <animate attributeName="baseFrequency" values=".009 .013;.013 .017;.009 .013" dur="8s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="waves" scale={scale} xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
  </svg>;
}
