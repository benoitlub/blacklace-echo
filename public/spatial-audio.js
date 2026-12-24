// Runtime stereo geometry for authorized existing recordings; no generation.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const anchors={
 'petit-port-sortie':{uv:[.26,.605],depth:.55,level:.29},
 'petit-port-quai':{uv:[.39,.665],depth:.55,level:.29},
 'petit-port-terrasse':{uv:[.065,.585],depth:.55,level:.21},
 'petit-port-retour':{uv:[.865,.735],depth:.55,level:.29},
 waterfall:{uv:[.35,.29],depth:.45,level:.43},
 'birdy-bay':{uv:[1060/1536,539/1024],depth:.65,level:.21}
};
export function walkListener(keys,f,approach=0){
 const n=clamp(f,0,1)*(keys.length-1),i=Math.min(keys.length-2,Math.floor(n)),t=n-i;
 const k=keys[i],next=keys[i+1];
 return {u:(k[0]+(next[0]-k[0])*t)/1536,v:(k[1]+(next[1]-k[1])*t)/870,approach:clamp(approach,0,1)};
}
export function spatialTarget(view,listener,screenX,{reduced=false,mono=false,level}={}){
 const a=anchors[view],base=level??a?.level??0;
 if(!a||!listener||!Number.isFinite(screenX))return {gain:base,pan:0,mode:'ambient'};
 const distance=Math.hypot(a.uv[0]-listener.u,a.uv[1]-listener.v,Math.max(0,a.depth-(listener.approach??0)));
 const attenuation=1/(1+1.5*Math.max(0,distance-.35));
 return {gain:base*attenuation,pan:reduced||mono?0:clamp((screenX-.5)*2,-.85,.85),distance,mode:'spatial'};
}
export function createSpatialVoice(ctx,output){
 const gain=ctx.createGain(),panner=ctx.createStereoPanner?.();
 gain.gain.value=0;
 if(panner)gain.connect(panner).connect(output);else gain.connect(output);
 let target={gain:0,pan:0,mode:'ambient'},lastGain=0,lastPan=0;
 return {input:gain,apply(next){const t=ctx.currentTime;
   if(Math.abs(next.gain-lastGain)>.001){gain.gain.setTargetAtTime(next.gain,t,.24);lastGain=next.gain}
   if(panner&&Math.abs(next.pan-lastPan)>.004){panner.pan.setTargetAtTime(next.pan,t,.24);lastPan=next.pan}
   target=next;
 },snapshot(){return {...target,actualGain:gain.gain.value,actualPan:panner?.pan.value??0,contextState:ctx.state}},disconnect(){gain.disconnect();panner?.disconnect()}};
}
