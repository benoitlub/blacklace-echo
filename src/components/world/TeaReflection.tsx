import { useId } from "react";

/** The right-hand open cup is unchanged in both 1672×941 masters. The
 * ellipse is INSIDE the ceramic rim, not the size of the clickable target.
 * The upside-down window/lantern sample is from the actual current décor,
 * compressed into the grazing, horizontal view of the liquid (not a mirror
 * of the entire room or a new photograph). */
export function TeaReflection({ sceneArt, night }: { sceneArt:string; night:boolean }) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const url=(key:string)=>`url(#${id}-${key})`;
  return <svg className="rv-scene rv-feuline-brew rv-feuline-surface" viewBox="0 0 1672 941" preserveAspectRatio="none" aria-hidden="true" data-night={night}>
    <defs>
      <clipPath id={`${id}-edge`}><ellipse cx="757.5" cy="647.5" rx="23" ry="3.5"/></clipPath>
      <radialGradient id={`${id}-soft`}><stop offset="0" stopColor="white"/><stop offset=".8" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/></radialGradient>
      <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="734" y="643" width="47" height="9"><ellipse cx="757.5" cy="647.5" rx="23" ry="3.5" fill={url("soft")}/></mask>
      <linearGradient id={`${id}-liquid`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={night?"#a7794a":"#be9261"}/><stop offset=".52" stopColor={night?"#523226":"#795034"}/><stop offset="1" stopColor={night?"#84512f":"#a87648"}/></linearGradient>
      <filter id={`${id}-diffuse`} x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation=".65 .32"/></filter>
    </defs>
    <g clipPath={url("edge")} mask={url("mask")}>
      <ellipse data-liquid="true" cx="757.5" cy="647.5" rx="23" ry="3.5" fill={url("liquid")} opacity=".92"/>
      <g opacity={night ? .49 : .39} filter={url("diffuse")}>
        <svg x="729" y="642" width="57" height="11" viewBox="72 155 654 300" preserveAspectRatio="none">
          <image href={sceneArt} width="1672" height="941" transform="translate(0 610) scale(1 -1)"/>
        </svg>
      </g>
      <g className="rv-feuline-marble" opacity=".56" fill="none" strokeLinecap="round">
        <path d="M736 647.05 Q744 645.6 752 646.9 T768 647.1 T781 646.8 M743 649 Q751 648.4 757 649.15 T775 648.8" stroke={night?"#eeb571":"#e8c89a"} strokeWidth=".48"/>
        <path d="M739 645.8 Q748 645.25 753 645.85 T770 646" stroke={night?"#9c7060":"#c4c6a9"} strokeWidth=".48" opacity=".55"/>
      </g>
    </g>
    <path className="rv-feuline-steam" d="M752 643 C749 639 755 635 752 631 M764 642 C768 637 760 633 765 628" stroke={night?"#e1ba91":"#fff2d5"} strokeWidth=".75" strokeLinecap="round" fill="none" filter={url("diffuse")}/>
  </svg>;
}
