// These are the six unchanged images from Benoît's earlier Porsa Rotas promenade.
// The shared coastal camera works in a 1536 × 870 coordinate system.
export const PORSA_GEOMETRY=Object.freeze({
 quai:{keys:[[760,700],[840,584],[926,500],[984,447],[1010,406]],z:2.9,time:14,walkTerrain:'paved',stride:1.12},
 'rond-point':{keys:[[768,709],[978,665],[1130,562],[1210,487],[1280,433]],z:2.8,time:13,walkTerrain:'paved',stride:1.12},
 'plage-max':{keys:[[768,660],[800,605],[831,548],[840,485],[845,443]],z:2.85,time:14,walkTerrain:'beach',stride:1.12}
});
export const PORSA_BRANCHES=Object.freeze({
 institut:{keys:[[768,709],[565,650],[355,537],[273,460],[230,410]],z:2.8,time:13,walkTerrain:'paved',stride:1.12},
 rotas:{keys:[[768,709],[1074,640],[1120,525],[990,462],[768,400]],z:2.8,time:13,walkTerrain:'paved',stride:1.12}
});
export const porsaAsset=(art,phase='day')=>new URL('./assets/'+art+'-'+(phase==='night'?'nuit':'jour')+'.webp',import.meta.url).href;
const cache=new Map();
export function loadPorsaScene(art,phase='day'){
 if(!Object.hasOwn(PORSA_GEOMETRY,art))return Promise.reject(new Error('Unknown Porsa view'));
 const key=art+'|'+phase;
 if(!cache.has(key)){
  const image=new Image();image.src=porsaAsset(art,phase);
  cache.set(key,image.decode().then(()=>({id:'porsa-'+art,index:-1,stableGeometry:true,image,...PORSA_GEOMETRY[art]})).catch(error=>{cache.delete(key);throw error}));
 }
 return cache.get(key);
}
