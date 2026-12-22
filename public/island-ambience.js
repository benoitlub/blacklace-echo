// One resolution rule for light and localized living decor.
const phases=['phase-signal','phase-feuch','phase-reboot','phase-sator'];
const zones={
  port:'port',rotas:'rotas','tea-interior':'rotas','eye-interior':'rotas','lantern-path':'rotas','lantern-return':'rotas',
  max:'max',coast:'max','coast-forest':'sator',sator:'sator','sator-hidden':'sator',forest:'sator','hanging-forest':'sator',refuge:'sator',gateway:'sator',mangrove:'sator','mushroom-garden':'sator',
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
