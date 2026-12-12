import type { CocktailVision } from "./cocktail-visions";

const star = "M0 -5 1.4 -1.4 5 0 1.4 1.4 0 5 -1.4 1.4 -5 0 -1.4 -1.4Z";
const petals = "M0 0Q-16 -23 0 -20Q16 -23 0 0M0 0Q15 -15 20 -4Q21 7 0 0M0 0Q23 11 15 18Q6 26 0 0M0 0Q-7 25 -15 18Q-22 12 0 0M0 0Q-20 8 -20 -4Q-16 -15 0 0";
const jelly = "M-16 0q1 -16 16 -14q15 -1 16 14q-15 5 -32 0 M-9 2q-4 5 0 10t0 10 M0 3q4 5 0 10t0 13 M9 2q-4 7 0 13t0 9";

export function CocktailMotif({ vision }: { vision: CocktailVision | undefined }) {
  if (!vision) return null;
  return <svg className="bl-cocktail-motif" data-vision-motif={vision} aria-hidden="true" focusable="false" viewBox="0 0 260 360">
    <g className="bl-motif-art" fill="none" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      {vision === "violette" && <>
        <path className="bl-motif-accent" opacity=".8" d="M66 248q18 -35 15 -67m3 32q23 -16 15 -32m31 92q-14 -36 2 -71m38 42q13 -19 11 -43m-113 -22q-9 -16 -18 -6q-8 9 10 16m132 -17q3 -23 16 -14q9 7 -8 19"/>
        <path d={petals} transform="translate(82 179) scale(.8)"/>
        <path d={petals} transform="translate(132 202) scale(.54)"/>
        <path d={petals} transform="translate(181 194) scale(.68)"/>
        <path className="bl-motif-accent" d="M151 128q-18 -26 -23 -12q-5 12 23 12q14 -28 21 -20q8 11 -21 20m0 0q-10 10 -16 9q-3 -6 16 -9q16 9 20 4q2 -6 -20 -4"/>
      </>}
      {vision === "cosmique" && <>
        <path className="bl-motif-accent" opacity=".72" d="M63 216q37 -63 137 -30 M66 226q56 20 135 -29"/>
        <path d={jelly} transform="translate(155 165) scale(1.34)"/>
        <path d={jelly} transform="translate(100 202) scale(.64)"/>
        {[[67,157],[118,146],[190,204],[202,163],[171,239],[72,225]].map(([x,y])=><path key={x} className="bl-motif-accent" d={star} transform={`translate(${x} ${y})`}/>)}
      </>}
      {vision === "floraison" && [[79,169,10],[127,148,19],[178,178,11],[104,211,15],[149,222,10],[77,233,6],[181,238,18],[138,184,6]].map(([x,y,r],i)=><g key={x+":"+y} opacity={i % 3 === 1 ? .9 : .65}>
        <circle cx={x} cy={y} r={r}/><circle className="bl-motif-accent" cx={x-r*.36} cy={y-r*.44} r={r*.17}/>
      </g>)}
      {vision === "feuch" && <>
        <path opacity=".8" d="M52 204h24l10-17 13 40 14-67 13 45h11l10-16 11 30 9-17 12 1 11-27 12 28h10"/>
        <path className="bl-motif-accent" opacity=".72" d="M59 219h17m21 0h8m26 0h18m39 0h20M76 190v-21m14 11v-17m99 5v-17m11 31v-13M64 248h29m48 0h9m38 0h17"/>
        <path d="M51 239l31-5m13 4h26m25-3h39l26 7"/>
      </>}
      {vision === "reboot" && <>
        <path className="bl-motif-accent" opacity=".6" d="M108 154h66v66h-66zM85 176h67v66H85z"/>
        <circle cx="130" cy="199" r="44"/><circle className="bl-motif-accent" opacity=".71" cx="139" cy="197" r="43" strokeDasharray="1 6"/>
        <path d="M130 160v8m38 31h-8m-30 38v-8m-38-30h8m30 0-22-20m22 20 3-29"/>
        <text className="bl-motif-lettering" x="130" y="259" textAnchor="middle">SATOR</text>
      </>}
    </g>
  </svg>;
}
