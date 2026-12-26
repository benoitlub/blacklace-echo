// One resolution rule for light and localized living decor.
const phases=['phase-signal','phase-feuch','phase-reboot','phase-sator'];
const zones={
  port:'port',rotas:'rotas','tea-interior':'rotas','eye-interior':'rotas','lantern-path':'rotas','lantern-return':'rotas',
  max:'max',coast:'max','coast-forest':'sator',sator:'sator','sator-hidden':'sator',forest:'sator','hanging-forest':'sator',refuge:'sator','refuge-seuil':'sator',gateway:'sator','gateway-seuil':'sator',mangrove:'sator','mushroom-garden':'sator',
  cave:'fournaise',furnace:'fournaise','volcanic-descent':'fournaise',waterfall:'reboot',reboot:'reboot',
  'celestial-plateau':'observatoire',observatory:'observatoire',observatoire:'observatoire',institute:'institute',
};
export function resolveIslandAmbience(payload,hour=new Date().getHours(),scene='') {
  const phase=phases.includes(payload?.phase)?payload.phase:'phase-signal';
  const localNight=hour<7||hour>=19;
  // Autonomous interventions are local and never alter astronomical time.
  if(payload?.scope==='local'){
    const stamp=typeof payload.updatedAt==='string'?Date.parse(payload.updatedAt.replace(' ','T')+(payload.updatedAt.includes('T')?'':'Z')):NaN;
    const fresh=!Number.isFinite(stamp)||Date.now()-stamp<3*60*60*1000;
    return {phase:fresh&&scene&&zones[scene]===payload.zone?phase:'phase-signal',night:localNight};
  }
  const night=phase!=='phase-signal'&&typeof payload?.night==='boolean'?payload.night:localNight;
  return {phase,night};
}

// Art-direction only: derive motion knobs from the existing narrative phase.
// This is not a forecast and does not invent a separate autonomous state.
export const islandMotionProfiles=Object.freeze({
  'phase-signal':Object.freeze({wind:1,sea:1,cloud:1,light:1,particles:1}),
  'phase-feuch':Object.freeze({wind:1.55,sea:1.42,cloud:1.35,light:1.18,particles:1.45}),
  'phase-reboot':Object.freeze({wind:.55,sea:.62,cloud:.48,light:.85,particles:.65}),
  'phase-sator':Object.freeze({wind:.82,sea:.80,cloud:.65,light:1.28,particles:1.10}),
});
export function resolveIslandMotion(payload,hour=new Date().getHours(),scene=''){
  const {phase,night}=resolveIslandAmbience(payload,hour,scene);
  return {phase,night,...islandMotionProfiles[phase]};
}
// Consumers use the existing aggregate ambience endpoint and never send visits.
export function watchIslandMotion(scene,onMotion){
  let alive=true,controller=null,timer=0;
  async function sync(){
    if(!alive||document.hidden||controller)return;
    controller=new AbortController();let payload;
    const timeout=setTimeout(()=>controller?.abort(),6000);
    try{const r=await fetch('https://blacklace-sherlock.benoitlubert.workers.dev/api/aloisia/ambience',{cache:'no-store',signal:controller.signal});if(r.ok)payload=await r.json();}catch{}finally{clearTimeout(timeout);controller=null;}
    if(alive)onMotion(resolveIslandMotion(payload,undefined,typeof scene==='function'?scene():scene));
  }
  function resume(){if(!document.hidden)void sync();}
  onMotion(resolveIslandMotion(undefined,undefined,typeof scene==='function'?scene():scene));
  void sync();timer=setInterval(sync,30000);document.addEventListener('visibilitychange',resume);
  return ()=>{alive=false;clearInterval(timer);controller?.abort();document.removeEventListener('visibilitychange',resume);};
}
