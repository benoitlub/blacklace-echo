import { useEffect, useId, useState } from "react";
import type { RotasSceneId } from "@/data/rotasLighting";
import "./rotas-new-year-banners.css";

// January 1–7 inclusive, Paris (CET, UTC+1 throughout this fixed season).
// Not the Aloisia lighting clock and not a resident/event presence signal.
const START = Date.parse("2026-12-31T23:00:00Z");
const END = Date.parse("2027-01-07T23:00:00Z");
export const newYearBannersActive = (now = Date.now()) => now >= START && now < END;

type Point = readonly [number, number];
type Layout = { height: number; left: Point; right: Point; width: number; drop: number; depth: string };
// Master art coordinates, width 1000. Ropes run from masonry/awning supports;
// keep the cloth away from the doors, paths, existing signage and lanterns.
const LAYOUTS: Partial<Record<RotasSceneId, Layout>> = {
  square: { height:750, left:[445,148], right:[600,152], width:130, drop:20, depth:"eye-roof-cornice" },
  market: { height:1777.778, left:[258,735], right:[852,745], width:260, drop:65, depth:"market-awning-supports" },
  shop: { height:1777.778, left:[475,920], right:[960,935], width:265, drop:51, depth:"shop-street-masonry-pillars" },
};

export default function RotasNewYearBanners({scene,night}:{scene:RotasSceneId;night:boolean}) {
  const layout=LAYOUTS[scene];
  return layout ? <SeasonalCloth key={scene} layout={layout} night={night}/> : null;
}
function SeasonalCloth({layout,night}:{layout:Layout;night:boolean}) {
  const [active,setActive]=useState(newYearBannersActive);
  const id=useId().replace(/:/g, "");
  useEffect(()=>{
    const update=()=>setActive(newYearBannersActive());
    const timer=window.setInterval(update,1000);
    window.addEventListener("focus",update);
    document.addEventListener("visibilitychange",update);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",update);document.removeEventListener("visibilitychange",update);};
  },[]);
  if(!active)return null;
  const {left:[lx,ly],right:[rx,ry],width,drop}=layout;
  const dx=rx-lx,dy=ry-ly,length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI;
  const scale=width/200, center=length/2;
  const ropeY=(x:number)=>2*(x/length)*(1-x/length)*drop*.65;
  const clothTop=ropeY(center)-11*scale;
  const cloth="M-100 0 Q-50 7 0 11 Q50 8 100 0 L98 38 Q70 45 45 42 Q15 48 -10 46 Q-40 44 -62 43 L-99 39Z";
  return <svg className="rv-new-year-banners" data-rotas-new-year="2027" data-attachment={layout.depth} data-night={night}
    viewBox={`0 0 1000 ${layout.height}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}-cloth`} x1="0" y1="0" x2="1" y2=".18" gradientUnits="objectBoundingBox">
        <stop offset="0" stopColor="#346b68"/><stop offset=".12" stopColor="#1f534f"/><stop offset=".24" stopColor="#5a9991"/>
        <stop offset=".38" stopColor="#286b66"/><stop offset=".53" stopColor="#488d81"/><stop offset=".68" stopColor="#1d514e"/>
        <stop offset=".82" stopColor="#4a9388"/><stop offset="1" stopColor="#30655d"/>
      </linearGradient>
      <pattern id={`${id}-weave`} width="1.7" height="1.7" patternUnits="userSpaceOnUse"><path d="M0 .4H1.7M.4 0V1.7" stroke="#ebd8a1" strokeWidth=".13" opacity=".16"/></pattern>
      <linearGradient id={`${id}-sun`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f3d9a1" stopOpacity=".23"/><stop offset="1" stopColor="#142d2e" stopOpacity=".27"/></linearGradient>
    </defs>
    <g transform={`translate(${lx} ${ly}) rotate(${angle})`}>
      <path d={`M0 0 Q${center} ${drop*.65} ${length} 0`} stroke="#3b3426" strokeWidth={Math.max(1.05,scale*1.1)} fill="none"/>
      <path d={`M0 -0.5 Q${center} ${drop*.65-.5} ${length} -0.5`} stroke="#c6ad77" strokeWidth={Math.max(.45,scale*.45)} fill="none"/>
      <g fill="#a29468" stroke="#40392a" strokeWidth=".5"><circle r={scale*1.9}/><circle cx={length} r={scale*1.9}/></g>
      <g transform={`translate(${center} ${clothTop}) scale(${scale})`}>
        <g opacity=".23" transform="translate(1 2)"><path d={cloth} fill="#243b35"/></g>
        <path className="rv-new-year-cloth" d={cloth} fill={`url(#${id}-cloth)`} stroke="#aa8c54" strokeWidth=".8"/>
        <path d={cloth} fill={`url(#${id}-sun)`}/>
        <path d={cloth} fill={`url(#${id}-weave)`}/>
        <path d="M-95 4Q0 24 95 4M-95 35Q0 51 95 35" fill="none" stroke="#bc9d5c" strokeWidth="1"/>
        <path d="M-76 21l4 -4 4 4 -4 4z M68 21l4 -4 4 4 -4 4z" fill="#d5b875"/>
        <text x="0" y="34" textAnchor="middle" fontFamily="Georgia,serif" fontSize="25" fontWeight="700" letterSpacing="3" stroke="#413d29" strokeWidth=".45" paintOrder="stroke" fill="#e6c786">2027</text>
        {[-92,-46,0,46,92].map((x,i)=><g key={x} transform={`translate(${x} ${[2,8,11,8,2][i]})`}>
          <path d={`M-2 2 L-2 ${(ropeY(center+x*scale)-clothTop)/scale-[2,8,11,8,2][i]-1} Q0 ${(ropeY(center+x*scale)-clothTop)/scale-[2,8,11,8,2][i]-4} 2 ${(ropeY(center+x*scale)-clothTop)/scale-[2,8,11,8,2][i]-1} L2 2`} fill="none" stroke="#c2a16b" strokeWidth="1.3"/>
          <circle r="1.25" cy="1" fill="#c6ab72" stroke="#463c2b" strokeWidth=".5"/>
        </g>)}
      </g>
    </g>
  </svg>;
}
