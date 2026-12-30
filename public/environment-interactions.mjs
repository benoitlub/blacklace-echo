// Small, opt-in and entirely local scenery reactions. No character, collection,
// network, sound or weather updates. Coordinates refer to the real scene image.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=n=>{n=clamp(n,0,1);return n*n*(3-2*n)};
const plant=(id,label,u,v,rx,ry,layer='far')=>({id,label,kind:'plant',u,v,rx,ry,layer});
const bird=(id,label,u,v,size,species='gull',layer='far')=>({id,label,kind:'bird',u,v,size,species,layer});
const moth=(id,label,u,v,size,layer='middle')=>({id,label,kind:'bird',u,v,size,species:'moth',layer});
const both=(items)=>({day:items,night:items});
// Authored on the original day/night masters. Blank means deliberately no
// target; an off-camera point is not pulled back into view.
export const environmentProfiles=Object.freeze({
 port:{day:[bird('gull','Effaroucher le goéland posé sur le quai',.556,.672,.020)],night:[]},
 'porsa-quai':both([plant('window-flowers','Effleurer les fleurs de la jardinière',.42,.42,.033,.043),plant('quay-vine','Faire bouger les feuilles près de la jarre turquoise',.525,.46,.026,.037)]),
 'porsa-rond':both([plant('vase-flowers','Faire frémir les fleurs du pot',.603,.515,.034,.045),plant('arch-flowers','Effleurer les fleurs de l’arche',.49,.30,.034,.026)]),
 'porsa-plage':{day:[bird('beach-gull','Faire s’envoler le goéland du sable',.565,.595,.023)],night:[]},
 'rotas-square':both([plant('plaza-frond','Effleurer les feuilles à l’entrée de la place',.392,.871,.035,.038),plant('dome-ivy','Faire frémir le lierre du grand dôme',.59,.22,.025,.033)]),
 'rotas-market':both([plant('market-flowers','Effleurer les fleurs de la rue du marché',.215,.562,.055,.033)]),
 'rotas-tea':both([plant('tea-flowers','Effleurer les fleurs de la terrasse',.755,.550,.055,.029)]),
 'rotas-coast':both([plant('coastal-vine','Faire bouger la plante grimpante',.215,.505,.050,.037)]),
 coast:{day:[plant('coast-fern','Effleurer les fougères près du sentier',.56,.59,.040,.060,'middle'),bird('coast-bird','Faire s’envoler l’oiseau du rocher',.697,.680,.019,'gull','middle')],night:[plant('coast-fern','Effleurer les fougères près du sentier',.56,.59,.040,.060,'middle')]},
 'coast-forest':{day:[plant('orchid','Faire frémir les orchidées de la lisière',.64,.58,.038,.052,'middle')],night:[plant('orchid','Faire frémir les orchidées de la lisière',.64,.58,.038,.052,'middle'),moth('orchid-moth','Faire s’envoler le papillon de nuit',.61,.53,.013)]},
 sator:both([plant('sator-frond','Effleurer les petites feuilles au pied de la pierre',.67,.59,.028,.042,'middle')]),
 forest:{day:[plant('bridge-fern','Faire bouger les fougères du pont',.215,.58,.029,.045,'middle'),bird('bridge-bird','Faire s’envoler l’oiseau du garde-corps',.612,.704,.018,'canopy','far')],night:[plant('bridge-fern','Faire bouger les fougères du pont',.215,.58,.029,.045,'middle')]},
 waterfall:both([plant('falls-flowers','Effleurer les fleurs au-dessus du bassin',.68,.806,.035,.040,'middle')]),
 mangrove:both([plant('mangrove-leaves','Effleurer les feuilles suspendues',.39,.66,.032,.050,'middle')]),
 'volcanic-descent':{day:[plant('lava-leaves','Faire frémir les feuilles entre les roches',.315,.67,.029,.043)],night:[plant('lava-leaves','Faire frémir les feuilles entre les roches',.325,.66,.029,.043)]},
 'celestial-plateau':both([plant('plateau-vine','Effleurer la plante sur la roche du Plateau',.302,.735,.025,.042)]),
 furnace:both([plant('furnace-flowers','Effleurer les fleurs de la Fournaise',.17,.77,.033,.051,'near')]),
 'lantern-path':{day:[plant('lantern-leaves','Faire frémir les feuilles au pied des lanternes',.23,.72,.034,.048,'middle')],night:[plant('lantern-leaves','Faire frémir les feuilles au pied des lanternes',.23,.72,.034,.048,'middle')]},
});
export function profilesFor(scene,phase){return environmentProfiles[scene]?.[phase==='night'?'night':'day']||[]}
function axis(v,fallback=.5){if(!v)return fallback;if(v==='left'||v==='top')return 0;if(v==='right'||v==='bottom')return 1;if(v==='center')return .5;return v.endsWith('%')?clamp(parseFloat(v)/100,0,1):fallback}
export function imageGeometry(rect,origin,nw,nh,fit='cover',position='50% 50%'){
 if(!nw||!nh||!rect.width||!rect.height)return null;
 const scale=fit==='contain'?Math.min(rect.width/nw,rect.height/nh):Math.max(rect.width/nw,rect.height/nh);
 const w=fit==='fill'?rect.width:nw*scale,h=fit==='fill'?rect.height:nh*scale;
 const [x,y]=position.split(/\s+/);
 const left=rect.left-origin.left+(rect.width-w)*axis(x),top=rect.top-origin.top+(rect.height-h)*axis(y);
 return {point:(u,v)=>[left+w*u,top+h*v],width:w,height:h};
}
export function imageFrame(image,root){
 if(!image?.naturalWidth||!image.complete||image.hidden)return null;
 const css=getComputedStyle(image),box=image.getBoundingClientRect();
 const geom=imageGeometry(box,root.getBoundingClientRect(),image.naturalWidth,image.naturalHeight,css.objectFit==='cover'?'cover':css.objectFit==='contain'?'contain':'fill',css.objectPosition);
 return geom&&{project:geom.point,source:image,screen:false,filter:css.filter};
}
export function backgroundFrame(layer,root,{width,height}){
 if(!layer)return null;
 const css=getComputedStyle(layer);
 const geom=imageGeometry(layer.getBoundingClientRect(),root.getBoundingClientRect(),width,height,css.backgroundSize==='cover'?'cover':'fill',css.backgroundPosition);
 return geom&&{project:geom.point,source:null,screen:false};
}
function cvs(w,h){return Object.assign(document.createElement('canvas'),{width:w,height:h})}
function path(g,points,fill){g.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(i===0)g.moveTo(...p);else if(p.length===2)g.lineTo(...p);else if(p.length===4)g.quadraticCurveTo(...p);else g.bezierCurveTo(...p)}g.closePath();g.fillStyle=fill;g.fill()}
function ellipse(g,x,y,w,h,fill,angle=0){g.beginPath();g.ellipse(x,y,w,h,angle,0,Math.PI*2);g.fillStyle=fill;g.fill()}
function drawBird(g,species,fly,t,night){
 const gull=species==='gull',m=species==='moth';
 if(m){
  const flap=fly?.22+.78*Math.abs(Math.sin(t*21)):.86;
  for(const side of [-1,1]){g.save();g.scale(side*flap,1);path(g,[[0,0],[4,-9,12,-10,11,-4],[12,2,7,5,0,3]],'#665542');path(g,[[1,-.4],[5,-5,9,-4],[7,1,1,1]],'#c6a674');ellipse(g,6,-3,1.6,1.1,'#362f29');g.restore()}
  ellipse(g,0,0,1.2,4.6,'#3b3028');return;
 }
 if(!fly){ellipse(g,0,-1,11,2.4,'#1c201a66');g.strokeStyle=gull?'#b59a62':'#6c5340';g.lineWidth=.85;g.beginPath();g.moveTo(-2,-5);g.lineTo(-2,0);g.lineTo(-5,.2);g.moveTo(2,-5);g.lineTo(3,0);g.lineTo(6,.2);g.stroke()}
 const body=g.createLinearGradient(0,-17,0,-3);body.addColorStop(0,gull?'#dce0d4':'#355f59');body.addColorStop(.45,gull?'#b8c0bd':'#3f7b73');body.addColorStop(.8,gull?'#999e98':'#9b8563');body.addColorStop(1,gull?'#767c74':'#665b48');
 if(fly){
  const flap=Math.sin(t*(gull?14:22));
  for(const side of [-1,1]){g.save();g.scale(side,1);const tip=-14*flap-4;
   path(g,[[0,-10],[6,-17,18,tip-7,24,tip],[19,tip+3,12,-4,0,-5]],gull?'#b5c1bf':'#346960');
   path(g,[[24,tip],[19,tip+1,13,tip+2],[18,tip+4]],gull?'#454e51':'#223d3b');
   g.strokeStyle=gull?'#697679':'#28534d';g.lineWidth=.48;for(let i=0;i<5;i++){g.beginPath();g.moveTo(6+i*1.6,-10);g.quadraticCurveTo(13+i*1.2,tip*.60-3,18+i*.9,tip+2+i*.34);g.stroke()}g.restore()}
 }
 path(g,[[-11,-7],[-18,-9],[-12,-11],[-5,-10]],gull?'#828c8d':'#3b665f');
 ellipse(g,-1,-9,11,6,body,-.15);
 if(!fly){const wing=g.createLinearGradient(0,-16,0,-6);wing.addColorStop(0,gull?'#7b898a':'#2a5550');wing.addColorStop(.58,gull?'#aab5b4':'#35635c');wing.addColorStop(1,gull?'#5c6e71':'#274741');
  path(g,[[-12,-9],[-9,-15,2,-13,7,-9],[2,-7,-4,-7,-11,-8]],wing);path(g,[[-12,-9],[-8,-10,-2,-9],[-8,-6]],gull?'#454f53':'#1f3938');
  g.strokeStyle=gull?'#56686a':'#294a43';g.lineWidth=.40;
  for(let i=0;i<7;i++){g.beginPath();g.moveTo(-2+i*.7,-12.1+Math.sin(i)*.45);g.quadraticCurveTo(-6+i*.7,-10.7,-10+i*.7,-8.6);g.stroke()}
 }
 const head=g.createLinearGradient(7,-20,9,-10);head.addColorStop(0,gull?'#e0e0d1':'#527c6b');head.addColorStop(.76,gull?'#b8bdb4':'#37685e');head.addColorStop(1,gull?'#969e96':'#977550');
 ellipse(g,7.6,-14,4.35,4.7,head,.25);
 path(g,[[10.9,-15.1],[16.4,-13.7],[10.6,-13.2]],gull?'#b49a5b':'#9f8557');
 ellipse(g,9.1,-15.3,.72,.69,'#292d29');ellipse(g,9.15,-15.48,.20,.20,'#dbd9bc');
 if(!gull)ellipse(g,7.5,-11,2.8,3.8,'#ba7c4c',.38);
}
const css=`
.bl-environment-interactions{position:absolute;inset:0;pointer-events:none;z-index:5;overflow:hidden}
.bl-environment-interactions canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bl-environment-hit{position:absolute;min-width:44px!important;min-height:44px!important;width:44px;height:44px;transform:translate(-50%,-50%);background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;border-radius:50%!important;pointer-events:none!important;color:transparent;font-size:0!important}
.bl-environment-hit:focus-visible{outline:2px solid #fff0bc!important;outline-offset:3px}
.bl-environment-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none}
.bl-environment-hit[hidden]{display:none!important}
`;
const ignore='button,a,input,select,textarea,summary,dialog,[role=button],[role=dialog],.rv-note,.bl-resident-encounters[data-interacting],.bl-reader,#observatory-console,#brumeux-reading,#porsa-choices button';
export function mountEnvironmentInteractions(root,{staticFrame,redraw,eventRoot=root,enabled=()=>true}={}){
 const host=document.createElement('div');host.className='bl-environment-interactions';
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.dataset.environmentLayer='';
 const status=document.createElement('span');status.className='bl-environment-sr';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 host.append(canvas,status);root.append(host);
 if(!document.querySelector('[data-environment-style]')){const style=document.createElement('style');style.dataset.environmentStyle='';style.textContent=css;document.head.append(style)}
 const g=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const sample=cvs(104,104),sg=sample.getContext('2d'),warped=cvs(104,104),wg=warped.getContext('2d');
 if(!g||!sg||!wg){host.remove();return {select(){},projected(){},destroy(){}}}
 let items=[],scene='',phase='day',frame=null,pointer=null,raf=0,timer=0,dead=false,w=0,h=0,active=null,lastLayout=0;
 function resize(){w=root.clientWidth;h=root.clientHeight;const d=Math.min(devicePixelRatio||1,1.5);if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));g.setTransform(d,0,0,d,0,0)}}
 function eligible(){return !dead&&!document.hidden&&enabled()&&!root.querySelector('dialog[open],.rv-note,#mj-scene:not([hidden]),.bl-reader[data-open=true]')}
 function geometry(item){
  const f=frame||staticFrame?.(item);if(!f?.project)return null;
  const [x,y]=f.project(item.u,item.v);
  const a=f.project(item.u+(item.kind==='plant'?item.rx:item.size/2),item.v);
  const b=f.project(item.u,item.v+(item.kind==='plant'?item.ry:item.size/2));
  if(![x,y,...a,...b].every(Number.isFinite))return null;
  const rx=Math.abs(a[0]-x),ry=Math.abs(b[1]-y);
  if(rx<1||ry<1)return null;
  return {x,y,rx:Math.min(rx,w*.24),ry:Math.min(ry,h*.24),f};
 }
 function layout(){
  resize();const visible=eligible();
  for(const item of items){
   const b=visible?geometry(item):null;item.box=b;
   if(b){item.button.dataset.projectedX=b.x.toFixed(2);item.button.dataset.projectedY=b.y.toFixed(2)}else{delete item.button.dataset.projectedX;delete item.button.dataset.projectedY}
   const safe=Boolean(b&&b.x>=22&&b.x<=w-22&&b.y>=22&&b.y<=h-22&&!item.gone);
   item.button.hidden=!safe;
   if(safe){item.button.style.left=b.x+'px';item.button.style.top=b.y+'px'}
  }
 }
 function crop(item,forceFrame=null){
  const b=item.box,f=forceFrame||b?.f;if(!b||!f?.source)return false;
  const src=f.source;sg.setTransform(1,0,0,1,0,0);sg.clearRect(0,0,104,104);
  try{
   sg.filter=f.filter&&f.filter!=='none'?f.filter:'none';
   if(f.screen){const sw=src.width,sh=src.height;const kx=sw/w,ky=sh/h;
    sg.drawImage(src,(b.x-b.rx)*kx,(b.y-b.ry)*ky,b.rx*2*kx,b.ry*2*ky,0,0,104,104)
   }else{const sw=src.naturalWidth,sh=src.naturalHeight;if(!sw||!sh)return false;
    sg.drawImage(src,(item.u-item.rx)*sw,(item.v-item.ry)*sh,item.rx*2*sw,item.ry*2*sh,0,0,104,104)
   }
   sg.filter='none';
   // Check alpha/brightness, avoiding a cleared GPU buffer or missing cutout.
   const pixels=sg.getImageData(0,0,104,104).data;let count=0;for(let i=0;i<pixels.length;i+=16)if(pixels[i+3]>16&&(pixels[i]+pixels[i+1]+pixels[i+2]>12))count++;
   if(count>200){host.dataset.motionSample='true';return true}return false;
  }catch{return false}
 }
 function plantEffect(item,b,t){
  if(!active?.hasSample)return;
  wg.setTransform(1,0,0,1,0,0);wg.globalCompositeOperation='source-over';wg.globalAlpha=1;wg.clearRect(0,0,104,104);
  const pulse=reduced.matches?.18:Math.sin(t*12)*Math.exp(-t*1.6)*Math.min(1,t*9);
  for(let y=0;y<104;y+=2){
    const shift=pulse*(8.8*Math.sin(Math.PI*y/104)+2.5*Math.sin(y*.19));wg.drawImage(sample,0,y,104,2,shift,y,104,2.2);
  }
  wg.globalCompositeOperation='destination-in';const fade=wg.createRadialGradient(52,52,15,52,52,51);fade.addColorStop(0,'#fff');fade.addColorStop(.64,'#ffffffe6');fade.addColorStop(1,'#fff0');wg.fillStyle=fade;wg.fillRect(0,0,104,104);wg.globalCompositeOperation='source-over';
  g.drawImage(warped,b.x-b.rx,b.y-b.ry,b.rx*2,b.ry*2);
  // A faint moving vein-like glint makes the tactile response legible in
  // dark vegetation without changing the ambient lighting or the whole view.
  const a=(1-smooth(t/1.35))*(phase==='night'?.32:.18);g.save();g.globalAlpha=a;const glow=g.createRadialGradient(b.x,b.y,0,b.x,b.y,Math.max(4,b.rx*.7));glow.addColorStop(0,'#a8e8b6');glow.addColorStop(1,'#a8e8b600');g.fillStyle=glow;g.fillRect(b.x-b.rx,b.y-b.ry,2*b.rx,2*b.ry);g.restore();
 }
 function draw(now=performance.now()){
  raf=0;layout();g.clearRect(0,0,w,h);
  if(!eligible()){active=null;return}
  if(active){
   const elapsed=(now-active.start)/1000,limit=active.item.kind==='bird'?1.65:1.35;
   if(elapsed>limit){if(active.item.kind==='bird'){active.item.gone=true;active.item.button.hidden=true}active=null}
  }
  for(const item of items){
   const b=item.box;if(!b||item.gone||item.button.hidden)continue;
   if(item.kind==='bird'){
    const a=active?.item===item?active:null,t=a?(now-a.start)/1000:0;
    if(a&&t>1.65){item.gone=true;item.button.hidden=true;active=null;continue}
    const fly=!!a;const unit=clamp(b.rx/16,.48,1.8);
    if(fly&&reduced.matches){item.gone=true;item.button.hidden=true;active=null;continue}
    const flight=fly?smooth(Math.min(1,t/1.65)):0;const side=item.species==='moth'?-1:1;
    g.save();g.translate(b.x+side*flight*Math.min(w*.28,180),b.y-flight*Math.min(h*.52,190));g.scale(unit*(1-flight*.37),unit*(1-flight*.37));
    if(fly){g.globalAlpha=1-smooth((t-1.10)/.55);g.rotate(-flight*.15)}
    else if(phase==='night')g.globalAlpha=.88;
    drawBird(g,item.species,fly,t,phase==='night');g.restore();
   }else if(active?.item===item){
    const t=(now-active.start)/1000;if(t>1.35){active=null;continue}
    if(b.f.screen){if(!active.hasSample)redraw?.();}else active.hasSample=crop(item);
    plantEffect(item,b,t);
   }else{
    // One small natural sheen, visible on an actual leaf cluster, not a UI pin.
    g.save();g.globalAlpha=phase==='night'?.70:.42;ellipse(g,b.x,b.y,2.1,1.15,phase==='night'?'#d8f8b3':'#fff0c1',-.4);g.restore()
   }
  }
  if(active&&!raf)raf=requestAnimationFrame(draw);
 }
 function activate(item){
  if(!eligible()||item.gone||item.button.hidden||active)return;
  active={item,start:performance.now(),hasSample:false};host.removeAttribute('data-motion-sample');status.textContent=item.kind==='plant'?'Les feuilles frémissent puis retrouvent leur place.':item.species==='moth'?'Le papillon s’est envolé.':'L’oiseau s’est envolé.';
  if(item.kind==='plant'){
   if(item.box?.f.screen)redraw?.();else active.hasSample=crop(item);
  }
  host.dataset.reaction=item.id;host.dataset.reactionKind=item.kind;host.dataset.reactionCount=String(Number(host.dataset.reactionCount||0)+1);
  if(!raf)raf=requestAnimationFrame(draw);
 }
 function blocked(target){const hit=target?.closest?.(ignore);return !!hit&&hit!==root&&hit!==eventRoot}
 function down(event){
  if(!eligible()||!event.isPrimary||event.button!==0||blocked(event.target))return;
  const rect=root.getBoundingClientRect();const x=event.clientX-rect.left,y=event.clientY-rect.top;
  const candidates=items.filter(i=>!i.button.hidden&&i.box&&Math.abs(i.box.x-x)<=22&&Math.abs(i.box.y-y)<=22);
  if(candidates.length)pointer={id:event.pointerId,x:event.clientX,y:event.clientY,item:candidates.sort((a,b)=>Math.hypot(a.box.x-x,a.box.y-y)-Math.hypot(b.box.x-x,b.box.y-y))[0]};
 }
 function move(event){if(pointer?.id===event.pointerId&&Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>9)pointer=null}
 function up(event){if(pointer?.id!==event.pointerId)return;const p=pointer;pointer=null;if(Math.hypot(event.clientX-p.x,event.clientY-p.y)>9)return;
  const target=document.elementFromPoint(event.clientX,event.clientY);if(blocked(target))return;activate(p.item)
 }
 function clearPointer(){pointer=null}
 function select(next,dark){
  if(next===scene&&dark===phase)return;
  scene=next;phase=dark;frame=null;active=null;pointer=null;items.forEach(i=>i.button.remove());host.removeAttribute('data-reaction');host.removeAttribute('data-reaction-kind');host.removeAttribute('data-motion-sample');
  items=profilesFor(scene,phase).map(profile=>{const button=document.createElement('button');button.type='button';button.className='bl-environment-hit';button.dataset.environmentId=profile.id;button.setAttribute('aria-label',profile.label);button.hidden=true;host.append(button);const item={...profile,button,gone:false,box:null};button.onclick=()=>activate(item);return item});
  draw();host.dataset.environmentScene=scene;
 }
 function projected(next){
  frame=next;
  // Capture synchronously after the scene's existing painter. This is safe
  // even when a WebGL drawing buffer is discarded after compositing.
  if(active?.item.kind==='plant'&&next?.screen){active.item.box=geometry(active.item);active.hasSample=crop(active.item,next);}
  if(!active&&performance.now()-lastLayout>65){lastLayout=performance.now();draw()}
 }
 eventRoot.addEventListener('pointerdown',down,true);eventRoot.addEventListener('pointermove',move,true);eventRoot.addEventListener('pointerup',up,true);eventRoot.addEventListener('pointercancel',clearPointer,true);
 const observer=new ResizeObserver(()=>{if(!active)draw()});observer.observe(root);
 timer=setInterval(()=>{if(items.length&&!active&&!document.hidden)draw()},90);
 const visibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;active=null;g.clearRect(0,0,w,h)}else draw()};document.addEventListener('visibilitychange',visibility);
 return {select,projected,destroy(){dead=true;clearInterval(timer);cancelAnimationFrame(raf);observer.disconnect();document.removeEventListener('visibilitychange',visibility);eventRoot.removeEventListener('pointerdown',down,true);eventRoot.removeEventListener('pointermove',move,true);eventRoot.removeEventListener('pointerup',up,true);eventRoot.removeEventListener('pointercancel',clearPointer,true);host.remove()}}
}
