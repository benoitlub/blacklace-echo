// Add the five-plane delivery only when every file is decoded.
const DELIVERED = new URL('./assets/coastal-walk/lantern-path/day/lantern-v1/',import.meta.url);
const PLANES = ['far','back','middle','front','near'];
const SPEEDS = [-3,-1.5,0,2,4.5];
// Source-pixel anchors follow the same cover and parallax transforms as the art.
const AMBER_POOLS = [
  [228,129,265,300,4.5,.75],
  [452,249,150,185,2,.61],
  [695,378,185,155,0,.62],
  [849,560,270,205,2,.72],
  [1282,602,300,225,4.5,.7],
];
export function createLanternParallax(world, stage) {
  const box=document.createElement('div');
  box.hidden=true;
  box.dataset.lanternPlanes='true';
  box.style.cssText='position:absolute;inset:0;pointer-events:none';
  const glow=document.createElement('div');
  glow.setAttribute('aria-hidden','true');
  glow.style.cssText='position:absolute;border-radius:50%;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(ellipse,#ffe39ddd 0%,#ffb55488 35%,transparent 72%);opacity:0;z-index:1;transition:opacity 220ms;will-change:translate';
  const lighting=document.createElement('div');
  lighting.dataset.lanternWarmLight='true';
  lighting.setAttribute('aria-hidden','true');
  lighting.hidden=true;
  lighting.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:1';
  const shadows=document.createElement('div');
  shadows.style.cssText='position:absolute;inset:0;background:linear-gradient(180deg,#160f18a6 0%,#1d151c44 36%,transparent 72%)';
  lighting.append(shadows);
  const pools=AMBER_POOLS.map(([, , , , ,opacity])=>{
    const pool=document.createElement('div');
    pool.style.cssText='position:absolute;mix-blend-mode:screen;background:radial-gradient(ellipse,#ffb355a0 0%,#e9884644 43%,transparent 72%)';
    pool.style.opacity=String(opacity);
    lighting.append(pool);
    return pool;
  });
  box.append(lighting,glow);
  world.insertBefore(box,world.querySelector('#living-air'));
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let active=false, cache, requests=0, fired=false, timer;
  function fit() {
    const scale=Math.max(world.clientWidth*1.1/1536,world.clientHeight*1.1/871);
    box.style.setProperty('--lantern-scale',String(scale));
    AMBER_POOLS.forEach(([x,y,width,height,speed],index)=>{
      Object.assign(pools[index].style,{width:`${width*scale}px`,height:`${height*scale}px`,
        left:`calc(50% + ${(x-768-width/2)*scale}px)`,top:`calc(50% + ${(y-435.5-height/2)*scale}px)`,
        translate:motion.matches?'none':
          `calc(var(--x,0) * var(--lantern-scale) * ${speed}px) calc(var(--y,0) * var(--lantern-scale) * ${speed*.55}px)`});
    });
    // Same centered object-fit geometry as the five art layers. Position the glow at the lantern on the lower stair.
    Object.assign(glow.style,{width:`${88*scale}px`,height:`${106*scale}px`,
      left:`calc(50% + ${(851-768-44)*scale}px)`,top:`calc(50% + ${(524-435.5-53)*scale}px)`,
      translate:motion.matches?'none':'calc(var(--x,0) * var(--lantern-scale) * 2px) calc(var(--y,0) * var(--lantern-scale) * 1.1px)'});
  }
  const layout=new ResizeObserver(fit);layout.observe(world);
  motion.addEventListener('change',fit);
  function light() {
    if(!active)return;
    fired=true;
    clearTimeout(timer);
    glow.style.opacity=motion.matches?'0.55':'0.95';
    timer=setTimeout(()=>{glow.style.opacity=motion.matches?'0.30':'0.18';},1000);
  }
  function pointer(e) {
    if(!active||fired||!e.target.closest('#world'))return;
    light();
  }
  stage.addEventListener('pointermove',pointer,{passive:true});
  stage.addEventListener('pointerdown',pointer,{passive:true});
  function reset() {
    active=false;fired=false;box.hidden=true;lighting.hidden=true;
    delete world.dataset.lanternLighting;
    clearTimeout(timer);glow.style.opacity='0';
    delete world.dataset.lanternDelivered;
  }
  async function show(scene, stillCurrent, phase='day') {
    ++requests;
    reset();
    if(scene!=='lantern-path')return false;
    const run=requests;
    if(!cache){
      cache=fetch(new URL('delivery.json',DELIVERED)).then(async response=>{
        if(!response.ok)throw Error('No approved five-plane delivery');
        const manifest=await response.json();
        if(manifest.scene!=='lantern-path'||manifest.contract!=='parallax-five-plane-v1'||manifest.visualReview!==true||
           !Array.isArray(manifest.files)||manifest.files.length!==5)throw Error('Unexpected delivery');
        return Promise.all(PLANES.map(async(plane,index)=>{
          const image=new Image();
          image.alt='';
          image.className='layer lantern-depth';
          image.dataset.layer=plane;
          // Keep the full foreground/background displacement below the 12-pixel padding.
          image.style.setProperty('--dx',`calc(var(--lantern-scale) * ${SPEEDS[index]}px)`);
          image.style.setProperty('--dy',`calc(var(--lantern-scale) * ${SPEEDS[index]*.55}px)`);
          image.src=new URL(`0${index+1}-layer.webp`,DELIVERED).href;
          await image.decode();
          if(image.naturalWidth!==1536||image.naturalHeight!==871)throw Error('Unaligned layer');
          return image;
        }));
      }).catch(()=>{cache=null;return null;});
    }
    const images=await cache;
    if(!images||run!==requests||!stillCurrent())return false;
    // Keep the original static image as a fully functional fallback when assets are unavailable.
    for(const image of images)image.style.filter=phase==='night'?'brightness(.48) saturate(.86) sepia(.20)':'none';
    box.prepend(...images);
    fit();
    active=true;
    box.hidden=false;
    world.dataset.lanternDelivered='true';
    world.dataset.lanternLighting=phase;
    lighting.hidden=phase!=='night';
    glow.style.opacity=phase==='night'?'0.85':(motion.matches?'0.30':'0.18');
    return true;
  }
  return {show,destroy(){requests++;reset();layout.disconnect();motion.removeEventListener('change',fit);stage.removeEventListener('pointermove',pointer);stage.removeEventListener('pointerdown',pointer);box.remove();}};
}
