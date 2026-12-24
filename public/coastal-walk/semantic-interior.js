// Private Met' mission #106: source-aligned object masks, verified 20 exact files.
// No depth-band fallback: the original master remains visible until all five layers decode.
export const INTERIOR_VARIANTS = Object.freeze({
  "gateway": {
    "day": [
      {
        "file": "01-layer.webp",
        "sha256": "98e496bbd0336fa53ed2a03f19f6539003ee1802bae46155f78fe5bd250c3940"
      },
      {
        "file": "02-layer.webp",
        "sha256": "e66d7e8ecd0f561643572cc85f5b82749bf171e3cdb906ce38896c6d1a24bd57"
      },
      {
        "file": "03-layer.webp",
        "sha256": "77ed27d59c018d7b7b1249e22fc52b93620ef06d8f0feebef8772ad3a155dd82"
      },
      {
        "file": "04-layer.webp",
        "sha256": "2e3d69d733016bc3384316ca356f3205ee792b3c8cc7bb05b244a32f73e7cfd1"
      },
      {
        "file": "05-layer.webp",
        "sha256": "8b164e2f51c7dac8220a871c428cf875d2a15c9c3662f4f86bd4fc949b6f9909"
      }
    ],
    "night": [
      {
        "file": "01-layer.webp",
        "sha256": "3e107f892ac034b325f0c962a9ee074b08a276990323c9ea13e85042939a50c6"
      },
      {
        "file": "02-layer.webp",
        "sha256": "f820ee1a1def309cc3be0d57d08239f7e166cc22e15f681333a537d2b146008f"
      },
      {
        "file": "03-layer.webp",
        "sha256": "b6299303e468b738ba2e25902867921db590243114247e7f2abe6e6a76c45572"
      },
      {
        "file": "04-layer.webp",
        "sha256": "56ce8e0857ffe0dc29a6f0a10b98021f00c7e99f40d2fb3e8983ec46cfb782b6"
      },
      {
        "file": "05-layer.webp",
        "sha256": "7cd07bffe74274f0bb01d5d1c7174df2d51781a55228c6f0f4722f84c580ff4f"
      }
    ]
  },
  "refuge": {
    "day": [
      {
        "file": "01-layer.webp",
        "sha256": "6632de76a02738743262d9195b9b1978969c899673821b8a3c712795a68d4bf9"
      },
      {
        "file": "02-layer.webp",
        "sha256": "261d0b63bc886c1fa9371b4acad9ee735c1dbe0b74338f1ff5852fca52265a34"
      },
      {
        "file": "03-layer.webp",
        "sha256": "eaf42866a51377a0f14b80fa453cd3dd80b444aff14015990782b6600a817fac"
      },
      {
        "file": "04-layer.webp",
        "sha256": "717a75aab34f7b51f350c3f96ca1b136a5b3607da27cc868d472a88d16744970"
      },
      {
        "file": "05-layer.webp",
        "sha256": "f8c08164ea88c9675952619ee25f26bab10aba25076d5e0c2323f1d8a5f9c9ee"
      }
    ],
    "night": [
      {
        "file": "01-layer.webp",
        "sha256": "73b08caa0863d39f52e98a97dd9514dae0679498f3b7ae622f649c93461edc24"
      },
      {
        "file": "02-layer.webp",
        "sha256": "54b7e233979136768946717e7b43e5e2b12afed2729056358882eee5ea6e9d31"
      },
      {
        "file": "03-layer.webp",
        "sha256": "248bd0477b1f1de1a9c135a53fab3257e1567397536554ef965a57289c370998"
      },
      {
        "file": "04-layer.webp",
        "sha256": "2d08998c6a33e01c41c2c51882212252a870fb2090da68cde3d75f277f3d4496"
      },
      {
        "file": "05-layer.webp",
        "sha256": "1c0154c1c8706305b6d797c502dbafbf459603d5c139c6b3cc7881ceac743bb0"
      }
    ]
  }
});
export const INTERIOR_GEOMETRY=Object.freeze({width:1536,height:870,overscan:18,shifts:Object.freeze([0,4,6,9,12])});
export function interiorFit(w,h){
 const {width,height,overscan}=INTERIOR_GEOMETRY;
 return Math.max(w/(width-2*overscan),h/(height-2*overscan));
}
export function createSemanticInterior(world,stage){
 const box=document.createElement('div');box.className='semantic-interior-stack';box.hidden=true;
 box.setAttribute('aria-hidden','true');world.insertBefore(box,world.querySelector('#living-air'));
 let generation=0,disposed=false;
 function reset(){
  box.hidden=true;box.replaceChildren();delete world.dataset.semanticInterior;delete world.dataset.semanticPhase;
 }
 const fit=()=>{
  const {width,height,shifts}=INTERIOR_GEOMETRY;
  const scale=interiorFit(world.clientWidth,world.clientHeight);
  if(!Number.isFinite(scale)||scale<=0)return;
  box.style.setProperty('--interior-width',width*scale+'px');box.style.setProperty('--interior-height',height*scale+'px');
  box.style.setProperty('--interior-architecture-shift',(-shifts[1]*scale)+'px');
  for(const [i,img] of Array.from(box.querySelectorAll('img.semantic-interior-plane')).entries()){
   img.style.width=width*scale+'px';img.style.height=height*scale+'px';
   img.style.setProperty('--interior-shift',(-shifts[i]*scale)+'px');
  }
 };
 const layout=new ResizeObserver(fit);layout.observe(world);
 function setMotion(off){box.dataset.motionOff=String(Boolean(off));}
 async function show(scene,phase,stillCurrent){
  const token=++generation;reset();
  const files=INTERIOR_VARIANTS[scene]?.[phase];if(!Array.isArray(files)||files.length!==5)return false;
  const base=new URL('../metaverse/semantic-interiors/'+scene+'/'+phase+'/',import.meta.url);
  let images;
  try{
   images=await Promise.all(files.map(async (f,i)=>{
    const img=new Image();img.className='semantic-interior-plane';img.alt='';
    img.dataset.semanticPlane=String(i);img.decoding='async';
    // Legacy seasonal overlay recognizes the supporting middle/architecture plane.
    if(i===1)img.dataset.layer='middle';
    img.src=new URL(f.file+'?v='+f.sha256,base).href;
    await img.decode();
    if(img.naturalWidth!==INTERIOR_GEOMETRY.width||img.naturalHeight!==INTERIOR_GEOMETRY.height)throw Error('Unaligned semantic plane');
    return img;
   }));
  }catch{return false;}
  if(disposed||token!==generation||!stillCurrent())return false;
  box.replaceChildren(...images);fit();box.hidden=false;
  world.dataset.semanticInterior=scene;world.dataset.semanticPhase=phase;
  return true;
 }
 return {show,setMotion,destroy(){disposed=true;generation++;reset();layout.disconnect();box.remove();}};
}
