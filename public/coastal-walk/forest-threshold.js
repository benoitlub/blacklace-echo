// Verified five-plane delivery from the owner's actual four masters. Never move a complete building with an ambient animation.
const names=['far','back','middle','front','near'];
const depth=[-1,-3,-5,-7,-9];
const NS='http://www.w3.org/2000/svg';
const configs={
 'refuge-seuil/day':{lights:[[308,64,30,42,1,'#ffd174'],[406,124,23,29,1,'#ffd174'],[496,128,22,28,1,'#ffd174']],water:[0,'M787 220 Q809 216 815 231 L830 331 Q812 336 802 327 L795 290 Z',788,216,47,120]},
 'refuge-seuil/night':{lights:[[316,63,29,41,1,'#ffd174'],[412,123,24,30,1,'#ffd174'],[510,127,23,29,1,'#ffd174']],water:[0,'M806 222 Q824 222 827 238 L838 337 L820 343 L812 288 Z',803,221,36,125]},
 'gateway-seuil/day':{lights:[[190,208,10,17,0,'#53f4f3'],[349,208,12,19,0,'#53f4f3'],[649,140,8,12,0,'#53f4f3'],[661,243,8,11,0,'#53f4f3']],water:[0,'M812 409 L837 407 L840 444 L821 476 L808 473 Z',807,405,36,74]},
 'gateway-seuil/night':{lights:[[185,211,12,17,0,'#53f4f3'],[354,214,11,19,0,'#53f4f3'],[651,141,8,12,0,'#53f4f3'],[666,245,8,11,0,'#53f4f3'],[293,360,16,24,1,'#ffd174']],water:[0,'M819 412 L839 413 L826 471 L811 477 L806 466 Z',806,410,36,70]}
};
const node=(tag,attrs={})=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
export function createForestThreshold(world,stage){
 const box=document.createElement('div');box.className='forest-threshold-stack';box.hidden=true;box.setAttribute('aria-hidden','true');world.insertBefore(box,world.querySelector('#living-air'));
 let generation=0,active='',cache=new Map();
 function fit(){box.style.setProperty('--forest-scale',String(Math.max(world.clientWidth*1.1/1024,world.clientHeight*1.1/576)));}
 const layout=new ResizeObserver(fit);layout.observe(world);
 function setDepth(el,i){el.style.setProperty('--dx','calc(var(--forest-scale)*'+depth[i]+'px)');el.style.setProperty('--dy','calc(var(--forest-scale)*'+depth[i]*.5+'px)');}
 function overlay(conf,i,key){
  const lights=conf.lights.filter(x=>x[4]===i),water=conf.water[0]===i?conf.water:null;
  if(!lights.length&&!water)return null;
  const svg=node('svg',{viewBox:'0 0 1024 576',preserveAspectRatio:'xMidYMid slice',class:'forest-depth','aria-hidden':'true','data-motion-plane':i});
  setDepth(svg,i);const defs=node('defs');svg.append(defs);
  lights.forEach(([x,y,rx,ry,,color],j)=>{
   const id='forest-light-'+key+'-'+i+'-'+j;const grad=node('radialGradient',{id});grad.append(node('stop',{offset:'0%', 'stop-color':color,'stop-opacity':.8}),node('stop',{offset:'70%','stop-color':color,'stop-opacity':.18}),node('stop',{offset:'100%','stop-color':color,'stop-opacity':0}));defs.append(grad);
   svg.append(node('ellipse',{cx:x,cy:y,rx,ry,fill:'url(#'+id+')',class:'forest-light'}));
  });
  if(water){
   const [,path,x,y,w,h]=water,id='forest-water-'+key;const clip=node('clipPath',{id});clip.append(node('path',{d:path}));defs.append(clip);
   const grad=node('linearGradient',{id:id+'-grad',x1:'0%',y1:'0%',x2:'0%',y2:'100%'});grad.append(node('stop',{offset:'0%','stop-color':'#c9eeff','stop-opacity':0}),node('stop',{offset:'50%','stop-color':'#bdeaff','stop-opacity':.65}),node('stop',{offset:'100%','stop-color':'#c9eeff','stop-opacity':0}));defs.append(grad);
   const g=node('g',{'clip-path':'url(#'+id+')'});g.append(node('rect',{x,y:y-25,width:w,height:h/2,fill:'url(#'+id+'-grad)',class:'forest-water'}));svg.append(g);
  }
  return svg;
 }
 function reset(){active='';box.hidden=true;box.replaceChildren();delete world.dataset.forestThreshold;delete world.dataset.forestReady;}
 async function show(scene,phase,stillCurrent){
  const run=++generation;reset();const key=scene+'/'+phase,config=configs[key];if(!config)return false;
  world.dataset.forestThreshold='true';const root=new URL('../assets/coastal-walk/'+key+'/',import.meta.url);
  if(!cache.has(key))cache.set(key,Promise.all(names.map(async name=>{const image=new Image();image.src=new URL(name+'.webp',root).href;await image.decode();if(image.naturalWidth!==1024||image.naturalHeight!==576)throw Error('unaligned forest layer');image.alt='';image.className='layer forest-depth';image.dataset.forestPlane=name;return image})).catch(()=>{cache.delete(key);return null}));
  const images=await cache.get(key);if(!images||run!==generation||!stillCurrent())return false;
  const fragment=document.createDocumentFragment();images.forEach((image,i)=>{setDepth(image,i);fragment.append(image);const fx=overlay(config,i,key.replace('/','-'));if(fx)fragment.append(fx)});
  box.append(fragment);active=key;fit();box.hidden=false;world.dataset.forestReady='true';return true;
 }
 function setMotion(motion,off){box.dataset.motionOff=String(off);box.style.setProperty('--threshold-light',Math.max(.5,Math.min(1.4,motion.light||1)));box.dataset.phase=motion.phase;for(const el of box.querySelectorAll('.forest-water'))el.style.animationDuration=(6/Math.max(.5,Math.min(1.5,motion.particles||1))).toFixed(1)+'s';}
 return {show,setMotion,destroy(){generation++;reset();layout.disconnect();box.remove()}};
}
