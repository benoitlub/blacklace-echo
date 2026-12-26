// Six unchanged, reviewed masters; the following is a conservative authored 2.5D depth field, not a reconstruction.
const ease=n=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const band=(v,a,b,w=.05)=>ease((v-a)/w)*(1-ease((v-b)/w));
const spot=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
const lerp=(a,b,t)=>a+(b-a)*t;
export function porsaDepth(art,x,y){
 const ground=ease((y-.4)/.59);let depth=.042+.105*ground,wind=0;
 if(art==='quai'){
  depth+=.072*band(y,.05,.80,.14)*(1-ease((x-.10)/.49));
  depth=lerp(depth,.055+.026*ground,ease((x-.69)/.24)*band(y,.39,.86,.08));
  depth+=.078*spot(x,y,.76,.80,.13,.14)+.027*spot(x,y,.91,.72,.10,.10);
  wind=.62*spot(x,y,.17,.03,.22,.11)+.34*spot(x,y,.53,.20,.12,.12);
 }else if(art==='rond-point'){
  depth+=.045*spot(x,y,.49,.59,.22,.13)+.061*spot(x,y,.095,.85,.11,.14)+.059*spot(x,y,.92,.89,.13,.14);
  depth+=.028*band(y,.09,.55,.13)*(1-ease((x-.09)/.28));
  depth=lerp(depth,.063,ease((x-.82)/.15)*band(y,.38,.54,.07));
  wind=.65*spot(x,y,.08,.08,.19,.15)+.37*spot(x,y,.46,.39,.27,.12);
 }else if(art==='plage-max'){
  depth+=.068*band(y,.08,.92,.16)*(1-ease((x-.10)/.31));
  depth=lerp(depth,.045+.022*ground,ease((x-.59)/.34)*band(y,.36,.77,.10));
  depth+=.047*spot(x,y,.90,.93,.12,.11);
  wind=.71*spot(x,y,.15,.07,.29,.15)+.31*spot(x,y,.48,.18,.16,.12);
 }
 return [clamp(depth,.035,.171),clamp(wind,0,.8)];
}
// Follow visible paving or sand; no synthetic reverse image.
export const PORSA_GEOMETRY=Object.freeze({
 quai:{keys:[[748,730],[820,641],[913,548],[974,473],[1005,405]],z:3.35,time:19,walkTerrain:'paved',stride:1.12,waterMask:8,sea:.57,birds:.65},
 'rond-point':{keys:[[768,720],[976,682],[1150,600],[1260,510],[1320,438]],z:3.3,time:18,walkTerrain:'paved',stride:1.12,waterMask:9,sea:.25,birds:.7},
 'plage-max':{keys:[[800,715],[770,630],[730,555],[700,490],[735,438]],z:3.35,time:19,walkTerrain:'beach',stride:1.12,waterMask:10,sea:.9,birds:.48}
});
export const PORSA_BRANCHES=Object.freeze({
 institut:{keys:[[755,721],[554,667],[370,580],[278,510],[230,432]],z:3.28,time:18,walkTerrain:'paved',stride:1.12},
 rotas:{keys:[[768,729],[1030,698],[1160,590],[1018,484],[768,405]],z:3.38,time:21,walkTerrain:'paved',stride:1.12},
 'petit-port':{keys:[[768,722],[1037,685],[1201,606],[1330,513],[1370,448]],z:3.33,time:19,walkTerrain:'paved',stride:1.12},
 plage:{keys:[[771,727],[1010,735],[1165,677],[1291,589],[1366,526]],z:3.29,time:20,walkTerrain:'paved',stride:1.12}
});
export const porsaAsset=(art,phase='day')=>new URL('./assets/'+art+'-'+(phase==='night'?'nuit':'jour')+'.webp',import.meta.url).href;
const cache=new Map();
export function loadPorsaScene(art,phase='day'){
 if(!Object.hasOwn(PORSA_GEOMETRY,art))return Promise.reject(new Error('Unknown Porsa view'));
 const key=art+'|'+phase;
 if(!cache.has(key)){
  const image=new Image();image.src=porsaAsset(art,phase);
  cache.set(key,image.decode().then(()=>({id:'porsa-'+art,index:-1,depthSampler:(x,y)=>porsaDepth(art,x,y),image,...PORSA_GEOMETRY[art]})).catch(error=>{cache.delete(key);throw error}));
 }
 return cache.get(key);
}
