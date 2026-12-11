// Registered UV assets are optional. Never fetch guessed filenames.
// Manifest paths are relative to public/ and confined to the UV asset directory.
export function uvOpacity({amount=0,level=0,x=0,y=0,bass=0},entry){
 const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
 if(level<entry.level)return 0;
 const angle=entry.direction==='left'?-x:entry.direction==='right'?x:entry.direction==='up'?-y:entry.direction==='down'?y:1;
 const reveal=entry.direction==='any'?1:clamp((angle-.12)/.65);
 return clamp(amount)*reveal*(.8+.2*clamp(bass));
}
export function validateUVManifest(value){
 if(value?.version!==1||!Array.isArray(value.layers))return [];
 return value.layers.filter(e=>e&&typeof e.scene==='string'&&/^[a-z0-9-]+$/.test(e.scene)&&typeof e.parent==='string'&&/^[a-zA-Z0-9_.-]+$/.test(e.parent)&&[1,2,3].includes(e.level)&&['any','left','right','up','down'].includes(e.direction)&&typeof e.file==='string'&&/^assets\/uv\/[a-z0-9/_-]+\.(webp|png)$/.test(e.file)&&!e.file.includes('//')&&[0,1,2,3,4].includes(e.depth)).slice(0,180);
}
export function mountRegisteredUV(doc){
 const win=doc.defaultView,abort=new AbortController(),nodes=new Map();
 let entries=[],alive=true;
 const sourceParents=new WeakMap();
 const base=new URL('.',import.meta.url);
 const mobile=win.matchMedia('(pointer:coarse),(max-width:720px),(max-height:500px)');
 fetch(new URL('uv-manifest.json',base),{signal:abort.signal}).then(r=>r.ok?r.json():null).then(v=>{if(alive)entries=validateUVManifest(v)}).catch(()=>{});
 function clear(){for(const img of nodes.values())img.remove();nodes.clear();}
 function update(root,state){
  if(!root||state.amount<=.001||!entries.length){clear();return;}
  const scene=root.dataset.scene|| (root.matches('.max-world--bar')?'max':root.matches('.max-world--plage')?'max-beach':root.id==='port'?'port':'');
  const css=win.getComputedStyle(root);
  const pose=axis=>{for(const prefix of ['--max-look-','--rv-look-','--','--p']){const n=parseFloat(css.getPropertyValue(prefix+axis));if(Number.isFinite(n))return n;}return 0;};
  const parents=[...root.querySelectorAll('img:not([data-registered-uv])')];
  const wanted=new Set();
  for(const entry of entries.filter(e=>e.scene===scene&&e.level<=state.level).slice(0,mobile.matches?3:8)){
   const parent=parents.find(img=>!img.hidden&&img.getAttribute('src')?.split('/').pop()===entry.parent);
   if(!parent||!parent.complete||!parent.naturalWidth)continue;
   const key=entry.file+'|'+entry.parent;wanted.add(key);
   let img=nodes.get(key);
   if(!img||sourceParents.get(img)!==parent||img.parentNode!==parent.parentNode){
    img?.remove();img=doc.createElement('img');img.dataset.registeredUv='';img.alt='';img.setAttribute('aria-hidden','true');img.decoding='async';img.src=new URL(entry.file,base).href;
    img.onerror=()=>{img.style.visibility='hidden';};parent.after(img);sourceParents.set(img,parent);nodes.set(key,img);
   }
   const p=win.getComputedStyle(parent);
   Object.assign(img.style,{position:p.position,gridArea:p.gridArea,inset:p.inset,width:p.width,height:p.height,maxWidth:p.maxWidth,objectFit:p.objectFit,objectPosition:p.objectPosition,transform:p.transform,transformOrigin:p.transformOrigin,margin:p.margin,alignSelf:p.alignSelf,justifySelf:p.justifySelf,filter:p.filter,pointerEvents:'none',mixBlendMode:'screen',zIndex:p.zIndex,opacity:String(uvOpacity({...state,x:pose('x'),y:pose('y'),bass:state.bass??0},entry))});
   if(img.complete&&img.naturalWidth&&(img.naturalWidth!==parent.naturalWidth||img.naturalHeight!==parent.naturalHeight))img.style.visibility='hidden';
  }
  for(const [key,img] of nodes)if(!wanted.has(key)){img.remove();nodes.delete(key);}
 }
 return {update,destroy(){alive=false;abort.abort();clear();}};
}
