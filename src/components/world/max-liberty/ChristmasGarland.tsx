import type { CSSProperties } from "react";

// Registered to the original 1672×941 frontal master, on the roof structure
// (02 layer, not a HUD element), behind the bar fixtures and foreground foliage.
const bulbs = [
  [744,149],[766,158],[788,160],[810,158],[832,153],[854,142],[876,122],[892,103],
  [915,115],[937,118],[959,110],[981,94],[1003,77],[1021,56],
  [1042,66],[1063,65],[1084,52],[1104,33],
];
const stars = [[782,171,9],[822,176,7],[941,136,9],[982,112,7],[1060,82,8]];
function starPoints(r:number) {
  return Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5-Math.PI/2, d=i%2?r*.41:r;
    return (Math.cos(a)*d).toFixed(2)+","+(Math.sin(a)*d).toFixed(2);
  }).join(" ");
}
export function maxChristmasSeason(date:Date) {
  return (date.getMonth()===11 && date.getDate()>=21) ||
    (date.getMonth()===0 && date.getDate()<=6);
}
export default function ChristmasGarland({motion}:{motion:CSSProperties}) {
  if(!maxChristmasSeason(new Date()))return null;
  return <div className="max-noel-registration" style={motion} aria-hidden="true">
    <svg className="max-noel-decoration" viewBox="0 0 1672 941" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="max-noel-halo"><stop offset="0" stopColor="#ffe6aa" stopOpacity=".75"/><stop offset="1" stopColor="#ffba58" stopOpacity="0"/></radialGradient>
      </defs>
      <g fill="none" strokeLinecap="round">
        <path d="M731 139 Q812 198 892 103 Q949 145 1021 56 Q1065 91 1104 33" stroke="#432d1b" strokeWidth="3.1"/>
        <path d="M731 139 Q812 198 892 103 Q949 145 1021 56 Q1065 91 1104 33" stroke="#ad8050" strokeWidth="1.25"/>
      </g>
      {bulbs.map(([x,y],i)=><g key={i} className="max-noel-bulb" style={{animationDelay:-i*.37+"s"}}>
        <ellipse cx={x-4} cy={y-3} rx="6" ry="2.8" transform={"rotate(-28 "+(x-4)+" "+(y-3)+")"} fill="#687745" opacity=".8"/>
        <ellipse cx={x+3} cy={y+1} rx="5" ry="2.5" transform={"rotate(25 "+(x+3)+" "+(y+1)+")"} fill="#b99a50" opacity=".75"/>
        <circle className="max-noel-halo" cx={x} cy={y} r="12" fill="url(#max-noel-halo)"/>
        <circle cx={x} cy={y} r="3.1" fill="#ffd67d"/>
        <circle cx={x-.4} cy={y-.6} r="1.45" fill="#fffdf0"/>
      </g>)}
      {stars.map(([x,y,r],i)=><g key={i} className="max-noel-star">
        <path d={"M "+x+" "+(y-r-11)+" v 10"} stroke="#9e7246" strokeWidth="1.1"/>
        <circle className="max-noel-halo" cx={x} cy={y} r={r*2} fill="url(#max-noel-halo)"/>
        <polygon points={starPoints(r)} transform={"translate("+x+" "+y+")"} fill="#dbb66a" stroke="#ffedae" strokeWidth=".8" />
        <circle cx={x} cy={y} r="1.5" fill="#fff6d8"/>
      </g>)}
    </svg>
  </div>;
}
