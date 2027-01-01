import {clearance,sampleMaskedPixel,ripplePoolPixel} from './water-ripple.mjs';
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
// Native 1536x870 master registrations. Each waterfall curtain and tier has
// its own polygon; no ellipse over the rock, path, plants, or sky.
const upper=[
 [[384,160],[407,144],[429,145],[433,163],[426,209],[411,254],[409,302],[407,348],[411,391],[418,413],[402,421],[389,397],[387,351],[390,292],[390,228]],
 [[503,144],[522,137],[547,129],[552,149],[539,195],[532,245],[531,280],[536,324],[547,365],[555,401],[546,425],[530,417],[517,382],[505,344],[503,294],[500,241]],
 [[562,128],[581,111],[608,108],[615,127],[610,160],[590,203],[583,246],[584,290],[596,337],[607,380],[606,419],[593,454],[577,454],[562,409],[559,366],[555,324],[551,278],[553,237],[560,186]],
 [[615,110],[644,104],[671,111],[690,111],[704,119],[706,174],[702,227],[700,278],[694,326],[693,364],[700,403],[686,444],[659,463],[628,454],[615,430],[615,390],[621,345],[620,302],[614,263],[612,216]]
];
const lower=[
 [[456,478],[476,480],[491,500],[493,523],[493,548],[486,570],[470,577],[460,559],[461,535],[454,510]],
 [[555,479],[581,478],[600,490],[610,508],[604,533],[615,558],[610,574],[585,577],[563,565],[550,545],[548,515]],
 [[618,481],[647,479],[676,482],[694,495],[689,522],[694,550],[687,575],[658,578],[631,570],[621,551],[622,528],[612,510]],
 [[704,481],[726,484],[747,486],[770,491],[791,508],[806,527],[800,553],[785,575],[749,578],[721,567],[706,547],[700,522]]
];
const basin=[
 [[412,588],[558,583],[690,583],[830,582],[947,578],[1111,579],[1112,607],[1070,631],[1037,648],[1005,668],[985,676],[973,704],[866,720],[853,683],[814,665],[764,675],[733,681],[735,665],[718,633],[676,628],[631,639],[585,651],[563,624],[518,614],[475,612],[413,610]],
 [[668,713],[685,697],[714,698],[734,713],[775,727],[793,737],[784,758],[767,784],[736,798],[708,791],[686,771],[670,747]]
];
export const rebootWaterPatches=Object.freeze([
 {id:'curtain',type:'fall',x:370,y:96,w:348,h:375,polygons:upper},
 {id:'tiers',type:'fall',x:445,y:465,w:370,h:120,polygons:lower},
 {id:'basin',type:'pool',x:401,y:573,w:721,h:230,polygons:basin}
]);
function contains(poly,x,y){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;}return inside;}
export function rebootWaterAlpha(patch,phase,r,g,b){
 if(patch.type==='pool'){
  const blue=smooth((Math.min(g,b)-r-(phase==='night'?5:10))/32)*smooth((Math.max(g,b)-(phase==='night'?27:45))/45);
  const foam=smooth((Math.min(r,g,b)-(phase==='night'?100:145))/50)*smooth((b-r+16)/24);
  return Math.max(blue,foam)*.87;
 }
 // White/blue falling water only. At night, moonlit blue water has lower
 // luminance than white day foam, but surrounding black rock stays excluded.
 const lit=phase==='night'?smooth((g-40)/44)*smooth((b-73)/40):smooth((Math.min(r,g,b)-88)/56);
 return lit*smooth((b-r+(phase==='night'?0:20))/27)*.90;
}
export function createRebootWater(source,phase,makeCanvas=canvas){
 if(!['day','night'].includes(phase)||source.naturalWidth!==1536||source.naturalHeight!==870)return null;
 const layer=makeCanvas(1536,870),target=layer.getContext('2d');
 const patches=rebootWaterPatches.map(p=>{
  const c=makeCanvas(p.w,p.h),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(source,p.x,p.y,p.w,p.h,0,0,p.w,p.h);const rgb=g.getImageData(0,0,p.w,p.h).data;
  const mask=g.createImageData(p.w,p.h),out=g.createImageData(p.w,p.h),indices=[];
  for(let i=0;i<p.w*p.h;i++){
   const k=i*4,x=i%p.w,y=Math.floor(i/p.w);
   if(!p.polygons.some(poly=>contains(poly,p.x+x+.5,p.y+y+.5)))continue;
   const a=rebootWaterAlpha(p,phase,rgb[k],rgb[k+1],rgb[k+2]);if(a<.06)continue;
   // Clearance uses unscaled mask, then final alpha preserves the original
   // image underneath. No displaced sample crosses into an opaque object.
   mask.data[k+3]=Math.min(255,Math.round(a/(p.type==='pool'?.87:.90)*255));
   indices.push(i);
  }
  const dist=clearance(mask.data,p.w,p.h);
  for(const i of indices){const k=i*4;out.data[k+3]=Math.round(mask.data[k+3]*(p.type==='pool'?.87:.90)*smooth(dist[i]/6));}
  return {p,c,g,rgb,out,dist,indices:Int32Array.from(indices)};
 });
 function draw(t){
  target.clearRect(0,0,1536,870);
  for(const {p,c,g,rgb,out,dist,indices} of patches){
   const d=out.data;
   for(const i of indices){
    const k=i*4,x=i%p.w,y=Math.floor(i/p.w);
    // Exact Siestodrome pool sampler; bounded displacement and a gentle
    // animated highlight, slightly larger on the higher-resolution master.
    const fade=smooth(dist[i]/(p.type==='pool'?17:8)),limit=Math.max(0,dist[i]-2)*.60;
    d[k]=rgb[k];d[k+1]=rgb[k+1];d[k+2]=rgb[k+2];
    if(p.type==='pool')ripplePoolPixel(rgb,p.w,p.h,x,y,t,fade,limit,d,k,1.35,phase==='night'?.85:1.12);
    else{
     // Advected vertical ribbons: phase increases down the REAL curtain.
     // Existing photographic white water leads; no invented luminous bars.
     const a=y*.080-t*7.3+Math.sin(x*.13)*1.6,b=y*.142-t*11.1+x*.12;
     sampleMaskedPixel(rgb,p.w,p.h,x,y,Math.sin(b)*.75*fade,(Math.sin(a)*2.8+Math.sin(b)*1.1)*fade,limit,d,k);
     const lum=(d[k]+d[k+1]+d[k+2])/765;
     const crest=(Math.cos(a)*.5+.5)**5*(.4+.6*Math.sin(x*.15+b*.12)**2)*fade*lum*(phase==='night'?18:24);
     d[k]=Math.min(255,d[k]+crest*.76);d[k+1]=Math.min(255,d[k+1]+crest*.92);d[k+2]=Math.min(255,d[k+2]+crest);
    }
   }
   g.putImageData(out,0,0);target.drawImage(c,p.x,p.y);
  }
 }
 return {layer,patches:rebootWaterPatches,draw,counts:Object.fromEntries(patches.map(p=>[p.p.id,p.indices.length]))};
}
