import { useId } from "react";

export type FindKind = "market" | "mosaic" | "fragment" | "copper" | "flyer" | "archive";
export function RotasFindVisual({kind, revealed = false, angle = 0}: {kind: FindKind; revealed?: boolean; angle?: number}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const url = (name:string) => "url(#"+id+name+")";
  const label = {market:"Carnet ouvert, croquis des auvents et de la fontaine du marché",mosaic:"Relevé de la spirale du bassin",fragment:"Éclat de céramique émaillée turquoise, gravure à la main",copper:"Théière de cuivre martelé et reflet de la baie",flyer:"Carte manuscrite de Pépin",archive:"Feuillet des archives de la Maison de l’Œil"}[kind];
  return <svg className="rv-find-art" viewBox="0 0 320 180" role="img" aria-label={label} data-find-kind={kind} data-revealed={revealed} preserveAspectRatio="xMidYMid meet">
    <defs>
      <linearGradient id={id+"paper"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff0bd"/><stop offset=".46" stopColor="#dec69a"/><stop offset="1" stopColor="#ad835a"/></linearGradient>
      <linearGradient id={id+"cover"} x2="0.8" y2="1"><stop stopColor="#41635a"/><stop offset=".5" stopColor="#1c3938"/><stop offset="1" stopColor="#142827"/></linearGradient>
      <linearGradient id={id+"ceramic"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d1e8c1"/><stop offset=".18" stopColor="#5c9483"/><stop offset=".45" stopColor="#2b827e"/><stop offset=".74" stopColor="#17616a"/><stop offset="1" stopColor="#173d42"/></linearGradient>
      <linearGradient id={id+"copper"} x1="0" y1=".1" x2="1" y2=".8"><stop stopColor="#643b26"/><stop offset=".16" stopColor="#af6840"/><stop offset=".32" stopColor="#ffd29a"/><stop offset=".43" stopColor="#d09255"/><stop offset=".68" stopColor="#8b472c"/><stop offset=".87" stopColor="#dc9d58"/><stop offset="1" stopColor="#46291e"/></linearGradient>
      <radialGradient id={id+"glow"}><stop stopColor="#ffe7ad" stopOpacity=".25"/><stop offset="1" stopColor="#ffe7ad" stopOpacity="0"/></radialGradient>
      <pattern id={id+"grain"} width="13" height="9" patternUnits="userSpaceOnUse"><path d="M1 1l3 2m5 3l2 1m-6 2l1-2" stroke="#512e1c" strokeOpacity=".14" strokeWidth=".7" fill="none"/></pattern>
      <pattern id={id+"hammer"} width="10" height="8" patternUnits="userSpaceOnUse"><ellipse cx="4" cy="3" rx="3.1" ry="1.8" fill="none" stroke="#ffd99d" strokeOpacity=".18"/><ellipse cx="8" cy="7" rx="2.8" ry="1.4" fill="none" stroke="#542f21" strokeOpacity=".32"/></pattern>
      <clipPath id={id+"pot"}><path d="M101 68Q97 48 129 44H183Q211 49 216 68L225 120Q218 147 159 149Q102 149 92 124Z"/></clipPath>
    </defs>
    <ellipse cx="160" cy="93" rx="151" ry="81" fill={url("glow")}/>
    <ellipse cx="160" cy="159" rx="115" ry="13" fill="#080f10" opacity=".42"/>
    {kind==="market" && <g transform="translate(6 1)">
      <path d="M27 27Q81 13 153 38Q225 13 292 27L292 150Q225 138 153 163Q81 139 27 150Z" fill={url("cover")} stroke="#a9814a" strokeWidth="2"/>
      <path d="M35 21Q90 8 153 35V156Q92 134 35 143ZM153 35Q224 10 284 21V143Q220 136 153 156Z" fill={url("paper")} stroke="#b59566"/>
      <path d="M35 21Q90 8 153 35V156Q92 134 35 143ZM153 35Q224 10 284 21V143Q220 136 153 156Z" fill={url("grain")}/>
      <path d="M153 35V156M149 35V154M39 146Q95 139 153 159Q221 140 280 146" stroke="#805b40" strokeOpacity=".65" fill="none"/>
      <text x="50" y="42" fontSize="10" fontFamily="Georgia,serif" fill="#56422c" fontStyle="italic">Rotas · le marché</text>
      <path d="M50 46Q100 43 139 49" stroke="#84694a" strokeWidth=".7" fill="none"/>
      <g transform="translate(44 52) scale(1 .84)" opacity={revealed?1:.30} stroke="#594a37" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 73L22 7 92 18 105 82M8 32L29 14 92 24 96 40L14 35Z" strokeWidth="1.4"/>
        <path d="M18 33L33 16M30 35L46 18M43 36L59 20M58 37L74 21M73 38L87 24M89 39L94 31" stroke="#397a76" strokeWidth="2.8"/>
        <path d="M22 37V68M91 42V77M21 57L88 62 91 67 20 62ZM24 63L24 72M83 69V79M33 53Q38 44 43 54Z M49 55l3 -12 7 1 4 12M69 56q-5-8 1-13 6 3 6 13" strokeWidth="1.2"/>
        <path d="M7 78Q50 64 107 84M3 88Q51 76 103 91M8 92l17-7 12 9m15-8 15 9 11-7m8 7 9-5" strokeWidth=".8"/>
        <path d="M5 32L20 13 23 5M98 44l6 18" stroke="#a36f35" strokeWidth=".8"/>
      </g>
      <g transform="translate(165 40) scale(1 .80)" opacity={revealed?1:.30} stroke="#65503a" fill="none" strokeLinecap="round">
        <ellipse cx="54" cy="68" rx="40" ry="12" strokeWidth="1.6"/><path d="M14 68v12q38 23 80 0V68M19 78q34 15 70 0M51 67l2-30 4 0 3 30M44 38q9 7 20 0l-4-9H48zM45 31q9-17 18 0M54 31V13M42 67Q46 26 54 13Q64 26 70 67" strokeWidth="1.2"/>
        <path d="M37 68q18 5 35 0M24 13q10 8 3 16M82 12q-10 10-7 20M12 97q22-10 31 0t33 1 26 5" stroke="#38716d" strokeWidth="1.4"/>
        <path d="M9 91Q26 80 29 94T9 103M82 94q15-9 20 3t-17 7M20 74l4 4m7-3 4 5m7-3 4 5m7-3 4 6m7-3 4 5m7-7 4 5m-18-39 4 2m-11 0-5 3" strokeWidth=".85"/>
      </g>
      {revealed && <g fontSize="8.5" fill="#51452f" fontFamily="Georgia,serif" fontStyle="italic"><text x="45" y="134">Auvents · cuivre · poteries</text><text x="165" y="130">La spirale revient toujours.</text></g>}
      <path d="M154 153l-3 15 8-4 6 3-5-14" fill="#a76b43"/>
      <path d="M278 29q4 6 3 18M42 25v10" stroke="#fff1cd" strokeOpacity=".8" fill="none"/>
    </g>}
    {(kind==="mosaic"||kind==="fragment") && <g transform={kind==="fragment"?"translate("+String(angle===3?0:3*angle)+" 0)":"translate(0 0)"}>
      {kind==="mosaic" && <g transform="rotate(-5 160 90)"><path d="M70 18L246 14 257 145 77 156Z" fill={url("paper")} stroke="#907654"/><path d="M70 18L246 14 257 145 77 156Z" fill={url("grain")}/><path d="M81 132L240 124" stroke="#977f59" strokeDasharray="2 4"/><text x="92" y="147" fontSize="9" fill="#524739" fontFamily="Georgia,serif" fontStyle="italic">Relevé du bassin · Rotas</text></g>}
      {kind==="fragment" && <><path d="M97 30L172 16 226 37 237 73 220 119 191 150 139 147 91 125 71 83Z" fill="#70513e" stroke="#ddba89" strokeWidth="2"/><path d="M97 24L172 10 226 31 237 67 220 113 191 144 139 141 91 119 71 77Z" fill={url("ceramic")} stroke="#b5b69a" strokeWidth="1.6"/><path d="M97 24L172 10 226 31 237 67 220 113 191 144 139 141 91 119 71 77Z" fill={url("grain")}/><path d="M105 29L172 18 218 37 228 68M82 79L99 115 143 133" fill="none" stroke="#dbe9c7" strokeOpacity=".45" strokeWidth="2"/><path d="M97 24l9 15 18-3 13 23M226 31l-13 13 6 12M91 119l15-14 3-20M191 144l-9-21 7-14" stroke="#244f52" strokeOpacity=".8" strokeWidth="1" fill="none"/></>}
      <g transform={revealed&&kind==="fragment"?"translate(320 0) scale(-1 1)":"translate(0 0)"} fill="none" stroke={kind==="mosaic"?"#4d736a":"#eed19c"} strokeLinecap="round" strokeLinejoin="round">
        <path d="M206 83C209 53 187 42 160 42C128 42 112 62 114 87C116 116 147 128 173 116C194 106 192 82 176 74C159 65 144 74 144 89C144 100 155 105 164 98C170 93 164 85 158 89" strokeWidth={kind==="mosaic"?5:7} opacity=".92"/>
        <path d="M206 83L220 89M114 87L101 84" strokeWidth="2" opacity=".65"/>
        {revealed&&kind==="fragment"&&<path d="M110 49C86 75 110 128 154 129M177 31l12 10" stroke="#a7fff5" strokeWidth="2" strokeDasharray="4 4"/>}
        {kind==="mosaic"&&<path d="M109 35L120 31m80 6 14 6m-112 73 13 8m93-12 8-11" strokeWidth="1" strokeDasharray="3 2"/>}
      </g>
    </g>}
    {kind==="copper" && <g>
      <path d="M107 74Q83 73 66 44L54 44Q56 92 97 111" stroke="#7e472d" strokeWidth="14" fill="none" strokeLinecap="round"/><path d="M107 74Q83 73 66 44L54 44Q56 92 97 111" stroke={url("copper")} strokeWidth="10" fill="none" strokeLinecap="round"/>
      <path d="M207 68Q274 35 279 86Q278 126 222 119" stroke="#4e2f23" strokeWidth="15" fill="none"/><path d="M207 68Q274 35 279 86Q278 126 222 119" stroke={url("copper")} strokeWidth="11" fill="none"/>
      <path d="M101 68Q97 48 129 44H183Q211 49 216 68L225 120Q218 147 159 149Q102 149 92 124Z" fill={url("copper")} stroke="#e1ae70" strokeWidth="1.3"/><rect x="88" y="43" width="145" height="110" fill={url("hammer")} clipPath={url("pot")}/>
      <path d="M103 65Q161 78 213 65M96 118Q162 132 222 118M105 132Q163 144 212 132" fill="none" stroke="#edba76" strokeWidth="2" opacity=".85"/>
      <path d="M110 51Q118 37 146 35L146 28Q146 22 161 22Q176 22 176 28L176 35Q202 37 210 51Q160 64 110 51Z" fill={url("copper")} stroke="#e5b678"/><ellipse cx="161" cy="24" rx="15" ry="5" fill="#a46d43" stroke="#f1ca8c"/>
      <g transform={"translate("+String((angle-1)*11)+" 0)"}><ellipse cx="149" cy="95" rx="23" ry="22" fill={revealed?"#38585b":"#ffe7b0"} opacity={revealed ? .8 : .25}/>{revealed&&<g><path d="M130 105Q148 102 168 105M130 110Q150 107 170 110" stroke="#a0d6ca" fill="none"/><path d="M150 76L150 103 165 103Z M148 84L139 101 148 101Z" fill="#f3e3b2"/><path d="M137 106L169 106 163 112 145 112Z" fill="#ad8153"/></g>}</g>
      <path d="M119 77l6 2 4-6 4 7 5-2m42-2 5 4 5-6 5 5 7-2" stroke="#5d3925" strokeWidth="1.5" fill="none"/>
    </g>}
    {(kind==="flyer"||kind==="archive")&&<g transform="rotate(-4 160 90)">
      <path d="M77 21L242 16 247 141 235 151 80 154Z" fill={url("paper")} stroke="#aa865c" strokeWidth="1.2"/><path d="M77 21L242 16 247 141 235 151 80 154Z" fill={url("grain")}/><path d="M88 31L232 27 236 139 91 142Z" stroke="#846044" strokeWidth=".8" fill="none"/><path d="M99 48Q160 39 224 47M98 119Q164 124 228 117" stroke="#88694b" strokeWidth=".75" fill="none"/>
      <text x="160" y="67" textAnchor="middle" fill="#324d44" fontSize="21" fontFamily="Georgia,serif" fontStyle="italic">{kind==="flyer"?"Chez Pépin":"Maison de l’Œil"}</text>
      <text x="160" y="88" textAnchor="middle" fill="#65462c" fontFamily="Georgia,serif" fontSize="11">{kind==="flyer"?"FEUCH ROLLS · ROTAS":"Archives · RBS"}</text>
      {kind==="flyer"?<path d="M112 107l13-8 13 8 13-8 13 8 22-1m-8-7 8 7-8 7" stroke="#477f71" strokeWidth="1.6" fill="none"/>:<g fill="none" stroke="#37796c"><ellipse cx="160" cy="106" rx="21" ry="10"/><circle cx="160" cy="106" r="6"/><path d="M137 106h46m-23-15v29"/></g>}
      <circle cx="228" cy="136" r="12" fill="#995d44" stroke="#edbd80"/><path d="M222 136l6-6 6 6-6 6Z" fill="none" stroke="#e9b978"/>
    </g>}
  </svg>;
}

export function readRotasFind(key:string) {
  try { return localStorage.getItem("blacklace:rotas-find:"+key)==="1"; } catch { return false; }
}
export function saveRotasFind(key:string) {
  try { localStorage.setItem("blacklace:rotas-find:"+key,"1"); } catch { /* visit still works without storage */ }
}
