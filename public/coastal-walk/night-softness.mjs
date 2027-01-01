// The two detours only have day masters. Do not invent a night variation.
// Attenuate added ambience locally, not the astronomy, source or navigation.
export function coastalNightGain(scene,phase){return phase==='night'&&(scene==='mangrove-inner'||scene==='sator-hidden')?.31:1;}
