// Fixed receiver for approved masks; the original master is always rendered first.
export const NIGHT_SCENES = Object.freeze(['celestial-plateau','lantern-path','volcanic-descent']);
const depth = ['far','back','middle','front','near'];
const fileName = i => `0${i+1}-layer.webp`;
export function validNightManifest(m, scene) {
  return NIGHT_SCENES.includes(scene) && m?.version===1 && m.scene===scene &&
    m.phase==='night' && Number.isInteger(m.width) && m.width>0 && m.width<=4096 &&
    Number.isInteger(m.height) && m.height>0 && m.height<=4096 &&
    Number.isInteger(m.maxShiftPixels) && m.maxShiftPixels>0 && m.maxShiftPixels<=6 &&
    Array.isArray(m.files) && m.files.length===5 &&
    m.files.every((x,i)=>x?.file===fileName(i)&&/^[a-f0-9]{64}$/.test(x.sha256));
}
export function attachNightParallax(world, stage) {
  const far=world.querySelector('img[data-layer="far"]');
  const walk=world.querySelector('#walk-surface');
  if(!far||!walk)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const slot=document.createElement('div');
  slot.hidden=true;slot.setAttribute('aria-hidden','true');
  Object.assign(slot.style,{position:'absolute',inset:'0',pointerEvents:'none'});
  world.insertBefore(slot,walk);
  const style=document.createElement('style');
  style.textContent='#stage[data-walk=arrived][data-walk-leg=lantern-path] #world[data-night-parallax] #walk-surface.visible{opacity:0}';
  document.head.append(style);
  let generation=0,selection='',manifest=null;const cache=new Map();
  function scale() {
    if(!manifest)return;
    const k=Math.max(world.clientWidth*1.1/manifest.width,world.clientHeight*1.1/manifest.height);
    for(const [i,img] of Array.from(slot.children).entries()){
      const shift=(i/4)*manifest.maxShiftPixels*k;
      img.style.setProperty('--dx',`${shift}px`);
      img.style.setProperty('--dy',`${shift/2}px`);
    }
  }
  async function load(scene) {
    const base=new URL(`../metaverse/night-parallax/${scene}/`,import.meta.url);
    const response=await fetch(new URL('delivery.json',base),{cache:'no-cache'});
    if(!response.ok)throw Error('Missing layer delivery');
    const info=await response.json();
    if(!validNightManifest(info,scene))throw Error('Invalid layer delivery');
    const nodes=await Promise.all(info.files.map(async (f,i)=>{
      const img=new Image();
      img.src=new URL(f.file+`?v=${f.sha256}`,base);
      img.alt='';img.className='layer';img.dataset.layer=depth[i];
      await img.decode();
      if(img.naturalWidth!==info.width||img.naturalHeight!==info.height)throw Error('Layer size mismatch');
      return img;
    }));
    return {nodes,info};
  }
  function sync() {
    const scene=world.dataset.scene;
    const here=NIGHT_SCENES.includes(scene) && !reduced.matches && stage.dataset.orientation!=='port' &&
      !far.hidden && new URL(far.getAttribute('src')||'.',location.href).pathname.endsWith(`/assets/coastal-walk/${scene}/night/master.webp`);
    const key=here?scene:'';
    if(key===selection)return;
    selection=key;const check=++generation;
    slot.hidden=true;delete world.dataset.nightParallax;
    if(!key)return;
    if(!cache.has(key))cache.set(key,load(key).catch(()=>{cache.delete(key);return null;}));
    void cache.get(key).then(delivery=>{
      if(!delivery||check!==generation)return;
      manifest=delivery.info;slot.replaceChildren(...delivery.nodes);scale();slot.hidden=false;
      world.dataset.nightParallax=key;
    });
  }
  const changes=new MutationObserver(sync);
  changes.observe(world,{attributes:true,attributeFilter:['data-scene']});
  changes.observe(stage,{attributes:true,attributeFilter:['data-orientation']});
  changes.observe(far,{attributes:true,attributeFilter:['hidden','src']});
  const layout=new ResizeObserver(scale);layout.observe(world);
  reduced.addEventListener('change',sync);sync();
  window.addEventListener('pagehide',e=>{
    if(e.persisted)return;
    ++generation;changes.disconnect();layout.disconnect();style.remove();
    reduced.removeEventListener('change',sync);
  });
}
if(typeof document!=='undefined'){
  const world=document.querySelector('#world'),stage=document.querySelector('#stage');
  if(world&&stage)attachNightParallax(world,stage);
}
