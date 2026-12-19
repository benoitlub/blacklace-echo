const planes=['far','back','middle','front','near'];
const speeds=[-3,-1.5,0,2,4.5];
export function createGenericCoastalParallax(world){
 const box=document.createElement('div');box.hidden=true;
 box.style.cssText='position:absolute;inset:0;pointer-events:none';
 world.insertBefore(box,world.querySelector('#living-air'));
 let revision=0,dimensions=null;
 const fit=()=>{if(dimensions)box.style.setProperty('--delivery-scale',String(Math.max(world.clientWidth*1.1/dimensions[0],world.clientHeight*1.1/dimensions[1])));};
 const observer=new ResizeObserver(fit);observer.observe(world);
 async function show(scene,phase,current){
  const run=++revision;box.hidden=true;box.replaceChildren();dimensions=null;
  if(scene==='lantern-path'||!/^[a-z0-9-]+$/.test(scene)||!['day','night'].includes(phase))return false;
  const base=new URL('./assets/coastal-walk/'+scene+'/'+phase+'/parallax-v1/',import.meta.url);
  try{
   const response=await fetch(new URL('delivery.json',base),{signal:AbortSignal.timeout(8000)});
   if(!response.ok)return false;
   const m=await response.json();
   if(m.scene!==scene||m.phase!==phase||m.contract!=='parallax-five-plane-v1'||m.visualReview!==true||m.neutralRecompositionExact!==true||!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<1||m.height<1||m.width*m.height>24000000||m.files?.length!==5)return false;
   const images=await Promise.all(planes.map(async(plane,i)=>{
    const name='0'+(i+1)+'-layer.webp',f=m.files[i];
    if(f.file!==name||f.depth!==i||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Invalid layer');
    const image=new Image();image.alt='';image.className='layer';image.dataset.layer=plane;
    image.style.setProperty('--dx','calc(var(--delivery-scale) * '+speeds[i]+'px)');
    image.style.setProperty('--dy','calc(var(--delivery-scale) * '+speeds[i]*.55+'px)');
    image.src=new URL(name,base).href;await image.decode();
    if(image.naturalWidth!==m.width||image.naturalHeight!==m.height)throw Error('Unaligned layer');
    return image;
   }));
   if(run!==revision||!current())return false;
   dimensions=[m.width,m.height];fit();box.replaceChildren(...images);box.hidden=false;return true;
  }catch{return false;}
 }
 return {show,destroy(){revision++;observer.disconnect();box.remove();}};
}
