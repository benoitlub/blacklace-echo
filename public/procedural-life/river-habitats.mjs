import {createShallowShoal} from './habitats.mjs';
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
// Both master phases share the same photographic geometry. Keep bright foam,
// specular reflections, dark roots and warm rocks in front of the fish.
const day=(r,g,b)=>smooth((Math.min(g,b)-r-13)/35)*smooth((Math.min(g,b)-32)/36)*(1-smooth((Math.max(r,g,b)-199)/40));
const night=(r,g,b)=>smooth((Math.min(g,b)-r-8)/28)*smooth((g-21)/38)*(1-smooth((Math.max(r,g,b)-172)/70));
const paletteDay={body:[104,184,164],fin:[62,136,135],shadow:[9,39,53]},paletteNight={body:[109,192,185],fin:[70,150,155],shadow:[13,47,70]};
const profile=(x,y,w,h,water,count,seed,scale,opacity,mode,waterAlpha)=>({x,y,w,h,water,count,seed,scale,opacity,mode,waterAlpha,strictMask:true,palette:waterAlpha===night?paletteNight:paletteDay});
const poolLeft=[[442,592],[779,591],[787,624],[773,652],[752,673],[735,668],[730,647],[713,630],[679,626],[632,638],[590,639],[568,621],[520,610],[478,609]];
const poolRight=[[785,589],[1110,589],[1102,620],[1042,643],[1012,661],[980,678],[970,707],[869,716],[851,682],[814,665],[785,656]];
const roots=[[701,685],[731,660],[782,654],[816,650],[866,667],[867,690],[841,717],[842,748],[859,766],[809,780],[765,777],[736,767],[694,757]];
const channel=[[970,570],[1010,553],[1060,548],[1100,546],[1093,585],[1063,622],[1064,651],[1080,685],[1092,713],[1082,760],[1018,766],[975,741],[964,698],[977,669],[961,633]];
const inside=[[1188,568],[1250,560],[1303,580],[1334,607],[1308,627],[1284,661],[1265,689],[1268,720],[1242,739],[1198,733],[1178,688],[1169,638]];
export const riverHabitats=Object.freeze({
 waterfall:{
  day:[profile(437,579,355,105,poolLeft,10,671,1.65,.88,'current',day),profile(780,578,340,154,poolRight,10,672,1.35,.86,'current',day)],
  night:[profile(437,579,355,105,poolLeft,8,671,1.48,.68,'current',night),profile(780,578,340,154,poolRight,8,672,1.24,.62,'current',night)]
 },
 mangrove:{
  day:[profile(680,645,200,148,roots,5,825,1.13,.77,'calm',day),profile(953,540,153,242,channel,6,826,1.14,.69,'calm',day)],
  night:[profile(680,645,200,148,roots,4,825,1.05,.55,'calm',night),profile(953,540,153,242,channel,5,826,1.0,.48,'calm',night)]
 },
 'mangrove-inner':{
  day:[profile(1165,550,181,197,inside,7,827,1.1,.72,'calm',day)]
 }
});
export function createRiverShoals(source,scene,phase,makeCanvas){
 const profiles=riverHabitats[scene]?.[phase];if(!profiles||source.naturalWidth!==1536||source.naturalHeight!==870)return null;
 const shoals=profiles.map(p=>createShallowShoal(source,p,makeCanvas));
 return {profiles,draw(ctx,time,active=true){shoals.forEach(s=>s.draw(ctx,time,{active}))},pause(){shoals.forEach(s=>s.pause())}};
}
// Map a transparent native pixel texture through the VERY SAME camera/depth
// as the background. Subdivide only occupied water patches, not the landscape.
function triangle(g,source,a,b,c,A,B,C,crop){
 const det=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
 if(!Number.isFinite(det)||Math.abs(det)<.01)return;
 const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
 const sx=B[0]-A[0],sy=B[1]-A[1],tx=C[0]-A[0],ty=C[1]-A[1];
 const m=(sx*vy-tx*uy)/det,n=(sy*vy-ty*uy)/det,o=(tx*ux-sx*vx)/det,p=(ty*ux-sy*vx)/det;
 if(![m,n,o,p,...A].every(Number.isFinite))return;
 g.save();g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...C);g.closePath();g.clip();
 g.transform(m,n,o,p,A[0]-m*a[0]-o*a[1],A[1]-n*a[0]-p*a[1]);
 if(crop){const x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))-2),y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))-2),w=Math.min(source.width,Math.ceil(Math.max(a[0],b[0],c[0]))+2)-x,h=Math.min(source.height,Math.ceil(Math.max(a[1],b[1],c[1]))+2)-y;if(w>0&&h>0)g.drawImage(source,x,y,w,h,x,y,w,h);}
 else g.drawImage(source,0,0);g.restore();
}
export function projectRiverTexture(ctx,source,profiles,project,{crop=false}={}){
 for(const {x,y,w,h} of profiles){
  const nx=Math.ceil(w/55),ny=Math.ceil(h/51);
  const pts=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{
   const u=x+w*i/nx,v=y+h*j/ny;return [[u,v],project(u/1536,v/870)]
  }));
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const [a,A]=pts[j][i],[b,B]=pts[j][i+1],[c,C]=pts[j+1][i],[d,D]=pts[j+1][i+1];
   triangle(ctx,source,a,b,c,A,B,C,crop);triangle(ctx,source,b,d,c,B,D,C,crop);
  }
 }
}
