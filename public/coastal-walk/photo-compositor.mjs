// Local souvenir photography. The scene's actual painted layers are frozen at
// shutter time; the browser recomposites the same CSS in an isolated SVG.
// No screen/camera permission, network, identifiers or hidden visit metadata.
const XHTML='http://www.w3.org/1999/xhtml';
const SVG='http://www.w3.org/2000/svg';
const styleKeys=[
 'display','visibility','position','inset','top','right','bottom','left','width','height',
 'min-width','min-height','max-width','max-height','box-sizing','padding','margin',
 'overflow','overflow-x','overflow-y','opacity','z-index','isolation','contain',
 'background-color','background-image','background-position','background-size','background-repeat',
 'background-origin','background-clip','border-radius','border-color','border-width','border-style',
 'object-fit','object-position','transform','transform-origin','translate','rotate','scale',
 'filter','mix-blend-mode','clip-path','mask-image','mask-size','mask-position','mask-repeat',
 'color','font-family','font-size','font-weight','line-height','text-align','text-shadow','white-space'
];
const mediaTags=new Set(['IMG','CANVAS']);
const containers=new Set(['DIV','SPAN']);
const safeCss=value=>!/(?:url\s*\(|-webkit-image-set\s*\(|image-set\s*\()/i.test(value);
function copyStyle(computed,out){
 for(const prop of styleKeys){const value=computed.getPropertyValue(prop);if(value){
  if(!safeCss(value))throw new Error('Une couche lumineuse ne peut pas être figée.');
  out.style.setProperty(prop,value);
 }}
}
function imageData(node,doc){
 if(node.tagName==='CANVAS')return node.toDataURL('image/png');
 if(!node.complete||!node.naturalWidth)throw new Error('Le paysage se charge encore.');
 const cv=doc.createElement('canvas');cv.width=node.naturalWidth;cv.height=node.naturalHeight;
 const ctx=cv.getContext('2d');ctx.drawImage(node,0,0);const data=cv.toDataURL('image/png');
 cv.width=cv.height=1;return data;
}
function pseudo(doc,original,which){
 const cs=doc.defaultView.getComputedStyle(original,which);
 if(cs.content==='none'||cs.content==='normal'||cs.display==='none'||Number(cs.opacity)===0)return null;
 if(!['""',"''"].includes(cs.content))throw new Error('Couche visuelle non prise en charge.');
 const el=doc.createElementNS(XHTML,'div');copyStyle(cs,el);return el;
}
function freezeNode(doc,node,provided,stats,root=false){
 const cs=doc.defaultView.getComputedStyle(node);
 if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0)return null;
 let out;
 if(mediaTags.has(node.tagName)){
  out=doc.createElementNS(XHTML,'img');
  const data=provided.get(node)||imageData(node,doc);
  if(!data.startsWith('data:image/png;base64,')||data.length<100)throw new Error('Couche raster vide.');
  out.setAttribute('src',data);stats.push(node.id||node.dataset.layer||(node.hasAttribute('data-aloisia-living')?'aloisia-living':'image'));
 }else if(containers.has(node.tagName)){
  out=doc.createElementNS(XHTML,'div');
  const before=pseudo(doc,node,'::before');if(before)out.append(before);
  for(const child of node.children){
   // The camera is for the landscape, not interface labels or visitor content.
   if(child.matches('button,a,input,dialog,[role=status]'))continue;
   const frozen=freezeNode(doc,child,provided,stats);if(frozen)out.append(frozen);
  }
  const after=pseudo(doc,node,'::after');if(after)out.append(after);
 }else throw new Error('Cette couche du décor nécessite un adaptateur photo.');
 copyStyle(cs,out);
 if(root){out.style.position='relative';out.style.inset='auto';out.style.margin='0';out.style.transform='none';out.style.isolation='isolate';out.style.zIndex='0';out.style.overflow='hidden'}
 return out;
}
export function cameraReady(world,walk){
 const far=world?.querySelector('img[data-layer=far]:not([hidden])');
 const surface=world?.querySelector('#walk-surface');
 return Boolean(world?.dataset.scene==='waterfall'&&far?.complete&&far.naturalWidth&&
  (!surface?.classList.contains('visible')||walk?.canSnapshot?.()));
}
export async function photographWorld(world,{walk,phase,ambience,worldTime}={}){
 if(!cameraReady(world,walk))throw new Error('Attends que la Cascade du Reboot soit visible.');
 const provided=new Map();
 if(world.querySelector('#walk-surface.visible')){
  const raster=walk.snapshot();
  if(!raster?.node||!raster.data)throw new Error('La vue en mouvement n’est pas disponible.');
  provided.set(raster.node,raster.data);
 }
 return {...await photographLayers(world,{provided,scene:'waterfall',title:'Cascade du Reboot',phase,ambience,worldTime}),returnUrl:'https://benoitlub.github.io/blacklace-echo/island/#coastal-walk%2F%23waterfall'};
}
// Shared raster pipeline: admission and canonical metadata belong to the scene and album.
export async function photographLayers(world,{provided=new Map(),scene,title,phase,ambience,worldTime}={}){
 const doc=world.ownerDocument,w=world.clientWidth,h=world.clientHeight,stats=[];
 if(!w||!h)throw new Error('Le décor n’est pas visible.');
 // All reads/copies are synchronous in this block: no RAF can change a layer
 // between the individual captures. Bitmap decoding happens only afterwards.
 const frozen=freezeNode(doc,world,provided,stats,true);
 if(!frozen||!stats.length)throw new Error('Le décor est vide.');
 const scale=Math.min(1,1280/Math.max(w,h)),width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
 const svg=doc.createElementNS(SVG,'svg');svg.setAttribute('width',String(width));svg.setAttribute('height',String(height));svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
 const box=doc.createElementNS(SVG,'foreignObject');box.setAttribute('width',String(w));box.setAttribute('height',String(h));box.append(frozen);svg.append(box);
 const xml=new XMLSerializer().serializeToString(svg);
 const raster=new Image();
 // Self-contained data URI, not a temporary external asset. Cross-origin
 // or unsupported rendering fails closed rather than returning a master.
 raster.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
 await raster.decode();
 const cv=doc.createElement('canvas');cv.width=width;cv.height=height;
 const ctx=cv.getContext('2d',{alpha:false,willReadFrequently:true});ctx.drawImage(raster,0,0,width,height);
 const data=ctx.getImageData(0,0,width,height).data;
 let min=255,max=0;for(let i=0;i<data.length;i+=Math.max(4,4*Math.floor(data.length/4000))){const y=(data[i]+data[i+1]+data[i+2])/3;min=Math.min(min,y);max=Math.max(max,y)}
 if(max-min<20)throw new Error('Le navigateur n’a pas rendu cette photographie.');
 const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/jpeg',.92));
 if(!blob?.size)throw new Error('La photo n’a pas été créée.');
 return {blob,scene,title,phase,ambience,worldTime,layers:stats};
}
