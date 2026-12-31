// Forest wildlife: image-space anchors, organic canvas forms and true depth.
 // Decorative only; no PNJ, encounter, visitor record, network, or audio.
const zones=Object.freeze({
 sator:{
  day:{eyes:[{u:.585,v:.607,r:.007,kind:'pair',mask:[[.565,.612],[.573,.603],[.579,.611],[.584,.599],[.591,.607],[.598,.604],[.607,.616],[.62,.61],[.63,.65],[.565,.65]]},{u:.795,v:.724,r:.0135,kind:'single',mask:[[.766,.737],[.779,.722],[.790,.735],[.803,.721],[.812,.738],[.824,.725],[.84,.76],[.766,.76]]}],fly:[.37,.64,.27,.54],hide:[.596,.595],creature:{from:[.605,.515],to:[.645,.517],mask:[[.577,.531],[.591,.518],[.605,.525],[.612,.522],[.621,.532],[.633,.519],[.64,.531],[.655,.516],[.665,.529],[.68,.514],[.69,.55],[.577,.55]]}},
  night:{eyes:[{u:.585,v:.607,r:.007,kind:'pair',mask:[[.565,.612],[.573,.603],[.579,.611],[.584,.599],[.591,.607],[.598,.604],[.607,.616],[.62,.61],[.63,.65],[.565,.65]]},{u:.795,v:.724,r:.0135,kind:'single',mask:[[.766,.737],[.779,.722],[.790,.735],[.803,.721],[.812,.738],[.824,.725],[.84,.76],[.766,.76]]}],fly:[.37,.64,.27,.54],hide:[.596,.595],creature:{from:[.605,.515],to:[.645,.517],mask:[[.577,.531],[.591,.518],[.605,.525],[.612,.522],[.621,.532],[.633,.519],[.64,.531],[.655,.516],[.665,.529],[.68,.514],[.69,.55],[.577,.55]]}}
 },
 forest:{
  day:{eyes:[{u:.542,v:.58,r:.006,kind:'pair',depth:'far',mask:[]},{u:.234,v:.66,r:.014,kind:'single',mask:[[.209,.674],[.22,.661],[.226,.668],[.235,.658],[.247,.671],[.256,.66],[.268,.686],[.21,.70]]}],fly:[.37,.66,.31,.60],hide:[.525,.57],creature:null},
  night:{eyes:[{u:.542,v:.58,r:.006,kind:'pair',depth:'far',mask:[]},{u:.234,v:.66,r:.014,kind:'single',mask:[[.209,.674],[.22,.661],[.226,.668],[.235,.658],[.247,.671],[.256,.66],[.268,.686],[.21,.70]]}],fly:[.37,.66,.31,.60],hide:[.525,.57],creature:null}
 }
});
export const forestWildlifeScenes=Object.freeze(Object.keys(zones));
export const forestWildlifeHabitat=(scene,light)=>zones[scene]?.[light==='night'?'night':'day']??null;
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export function seededWildlife(seed){let n=seed>>>0||1;return()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296}}
export function coverProjection(box,width,height,u,v){
 if(!width||!height)return null;
 const s=Math.max(box.width/width,box.height/height),w=width*s,h=height*s;
 return [box.left+(box.width-w)/2+u*w,box.top+(box.height-h)/2+v*h,w,h];
}
const range=(r,a,b)=>mix(a,b,r());
function buildFlight(r,zone,at,origin=null,initial=false){
 const [x0,x1,y0,y1]=zone.fly;
 const sample=()=>[range(r,x0,x1),range(r,y0,y1)];
 const start=origin??sample(),hiding=r()<.43,end=hiding?zone.hide:sample();
 return {start,control1:sample(),control2:sample(),end,from:at,duration:range(r,2.4,6.6),rest:range(r,hiding?2.4:0.6,hiding?7.2:2.7),hiding,initial};
}
function curve(a,b,c,d,t){const s=1-t;return s*s*s*a+3*s*s*t*b+3*s*t*t*c+t*t*t*d}
export function flightPoint(f,seconds){
 const t=clamp((seconds-f.from)/f.duration);
 const point=[0,1].map(i=>curve(f.start[i],f.control1[i],f.control2[i],f.end[i],t));
 const early=f.initial?1:smooth(t*8),late=f.hiding?smooth((1-t)*7):1;
 return {point,alpha:early*late,hidden:seconds>=f.from+f.duration};
}
function blob(c,path,fill){c.beginPath();path(c);c.fillStyle=fill;c.fill()}
function ellipse(c,x,y,rx,ry,fill,rot=0){if(rx<=0||ry<=0)return;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fillStyle=fill;c.fill()}
function drawEye(c,kind,x,y,r,open,night,turn){
 if(open<.04||r<.6)return;
 c.save();c.translate(x,y);c.rotate(-.08+turn*.04);c.scale(1,open);
 const one=(dx,k)=>{const s=r*k;const iris=night?'#b0c885':'#c3ab65';
  const shadow=c.createRadialGradient(dx,0,s*.2,dx,0,s*1.7);shadow.addColorStop(0,'rgba(8,13,9,.85)');shadow.addColorStop(1,'rgba(8,13,9,0)');
  ellipse(c,dx,0,s*1.65,s*.96,shadow);
  c.beginPath();c.moveTo(dx-s,0);c.bezierCurveTo(dx-s*.5,-s*.85,dx+s*.42,-s*.72,dx+s,0);c.bezierCurveTo(dx+s*.43,s*.63,dx-s*.55,s*.62,dx-s,0);
  c.fillStyle=night?'#8f9b62':'#756e47';c.fill();c.save();c.clip();
  const g=c.createRadialGradient(dx,0,0,dx,0,s*.70);g.addColorStop(0,iris);g.addColorStop(.58,night?'#809e64':'#997642');g.addColorStop(1,'#384a27');
  ellipse(c,dx+turn*s*.16,0,s*.65,s*.66,g);for(let i=0;i<38;i++){const a=i*Math.PI*2/38,rr=s*(.38+.10*Math.sin(i*2.7));c.strokeStyle=i%3?'rgba(26,41,20,.36)':'rgba(220,205,121,.34)';c.lineWidth=s*.027;c.beginPath();c.moveTo(dx+turn*s*.16+Math.cos(a)*rr,Math.sin(a)*rr);c.lineTo(dx+turn*s*.16+Math.cos(a)*s*.63,Math.sin(a)*s*.63);c.stroke();}ellipse(c,dx+turn*s*.16,0,s*.22,s*.58,'#172318');const lid=c.createLinearGradient(0,-s*.65,0,s*.65);lid.addColorStop(0,'rgba(12,21,13,.75)');lid.addColorStop(.55,'rgba(12,21,13,0)');lid.addColorStop(1,'rgba(12,21,13,.50)');c.fillStyle=lid;c.fillRect(dx-s,-s,s*2,s*2);
  ellipse(c,dx-s*.17,-s*.23,s*.12,s*.10,night?'#f4f3bc':'#f9df97');
  c.restore();
 };
 if(kind==='pair'){one(-r*1.55,1);one(r*1.55,.88)}else one(0,1.22);c.restore();
}
function drawInsect(c,x,y,r,angle,wing,kind,night){
 c.save();c.translate(x,y);c.rotate(angle);
 const k=.25+.75*Math.abs(Math.sin(wing));c.scale(r,r);
 const tint=kind===0?(night?'rgba(147,204,173,.76)':'rgba(170,134,58,.81)'):(night?'rgba(172,187,209,.73)':'rgba(111,185,158,.74)');
 if(kind===0){
  for(const s of [-1,1]){blob(c,p=>{p.moveTo(0,-.2);p.bezierCurveTo(s*1.45*k,-2.1,s*2.35*k,-1.7,s*1.68*k,-.05);p.quadraticCurveTo(s*2.0*k,1.32,0,.7);p.closePath()},tint);ellipse(c,s*1.1*k,.1,.18*k,.25,'rgba(252,216,122,.73)');}
 }else for(const s of [-1,1])for(const offset of [-.25,.25])ellipse(c,s*.94*k,offset,.96*k,.25,tint,s*offset);
 ellipse(c,0,.08,.19,.95,'#242b1d');ellipse(c,0,.62,.22,.21,'#b6b989');
 c.restore();
}
const furRand=seededWildlife(91025);
const fur=Array.from({length:440},()=>[range(furRand,-.9,.86),range(furRand,-.56,.54),furRand(),furRand()]);
const spots=[[-.61,-.18,.13],[-.25,-.41,.10],[.04,-.35,.13],[-.49,.18,.10],[-.10,.12,.16],[.27,-.13,.09],[-.78,.05,.05],[.16,.33,.06],[.35,-.49,.08]];
function drawFeulette(c,x,y,size,alpha,night,step){
 c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(size,size);c.translate(0,-.37-.025*Math.sin(step*2));
 // Soft grounded shadow, short pads, rounded furred body; no mascot eyes or long squirrel tail.
 ellipse(c,-.10,.49,.79,.095,'rgba(22,25,11,.4)');
 for(const [i,lx] of [-.48,.30].entries()){const foot=.04*Math.sin(step+i*Math.PI);ellipse(c,lx+foot,.37,.22,.13,night?'#3e342b':'#9a8058');}
 const path=p=>{p.moveTo(-.92,.17);p.bezierCurveTo(-1.02,-.31,-.75,-.64,-.25,-.63);p.bezierCurveTo(.04,-.63,.19,-.45,.31,-.35);p.bezierCurveTo(.47,-.57,.83,-.47,.91,-.17);p.bezierCurveTo(1.00,-.05,.94,.18,.72,.28);p.bezierCurveTo(.48,.46,.17,.46,-.25,.45);p.bezierCurveTo(-.66,.47,-.96,.39,-.92,.17);p.closePath()};
 const g=c.createLinearGradient(-.2,-.62,.25,.5);g.addColorStop(0,night?'#8c7968':'#c8af83');g.addColorStop(.4,night?'#5e554a':'#a08b65');g.addColorStop(1,night?'#352b2a':'#5e503c');
 blob(c,path,g);c.save();c.beginPath();path(c);c.clip();const volume=c.createRadialGradient(-.36,-.31,.04,-.18,-.16,.83);volume.addColorStop(0,night?'rgba(225,183,126,.25)':'rgba(255,235,184,.46)');volume.addColorStop(.60,'rgba(122,87,46,.04)');volume.addColorStop(1,'rgba(26,25,11,.48)');c.fillStyle=volume;c.fillRect(-1.1,-.8,2.2,1.4);c.lineWidth=.018;
 for(const [fx,fy,shade,d] of fur){c.strokeStyle=shade>.5?'rgba(245,221,175,.54)':'rgba(49,39,26,.31)';c.beginPath();c.moveTo(fx,fy);c.lineTo(fx-.035-d*.055,fy-.02-d*.06);c.stroke();}
 for(const [sx,sy,sr] of spots){
  const sg=c.createRadialGradient(sx-sr*.18,sy-sr*.22,0,sx,sy,sr*1.4);sg.addColorStop(0,night?'#ffe479':'#f8bc4e');sg.addColorStop(.45,night?'#ff9b26':'#cf7229');sg.addColorStop(.75,'rgba(203,83,17,.64)');sg.addColorStop(1,'rgba(224,112,22,0)');c.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,rr=sr*(1.12+.14*Math.sin(i*2.8+sx*12));const x=sx+Math.cos(a)*rr,y=sy+Math.sin(a)*rr*.74;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fillStyle=sg;c.fill();
 }
 c.restore();
 const face=c.createRadialGradient(.69,-.12,.025,.66,-.13,.53);face.addColorStop(0,night?'rgba(218,169,102,.72)':'rgba(242,211,161,.86)');face.addColorStop(1,'rgba(154,111,63,0)');ellipse(c,.68,-.08,.38,.31,face);
 // Lateral furred ears and a tiny dark slit, following the supplied cover.
 blob(c,p=>{p.moveTo(.35,-.33);p.quadraticCurveTo(.15,-.66,-.16,-.55);p.quadraticCurveTo(.05,-.27,.35,-.18);p.closePath()},night?'#574539':'#987047');
 blob(c,p=>{p.moveTo(.32,-.33);p.quadraticCurveTo(.14,-.53,-.01,-.51);p.lineTo(.18,-.34);p.closePath()},night?'#b37745':'#ce995f');
 ellipse(c,.89,.06,.065,.037,night?'#473529':'#6b4a32');c.strokeStyle=night?'#27251e':'#56432e';c.lineWidth=.025;c.beginPath();c.moveTo(.63,-.055);c.quadraticCurveTo(.70,.0,.76,-.06);c.stroke();
 c.restore();
}
function erase(c,poly,project){if(!poly.length)return;c.save();c.globalCompositeOperation='destination-out';c.beginPath();poly.forEach(([u,v],i)=>{const [x,y]=project(u,v);i?c.lineTo(x,y):c.moveTo(x,y)});c.closePath();c.fill();c.restore();}
export function mountForestWildlife({world,stage,weather=()=>({wind:1}),calm=()=>false,seed=null}){
 const far=world.querySelector('img[data-layer="far"]'),middle=world.querySelector('img[data-layer="middle"]'),near=world.querySelector('img[data-layer="near"]'),surface=world.querySelector('#walk-surface');
 const random=seededWildlife(seed??(crypto.getRandomValues(new Uint32Array(1))[0]));
 const make=(key,before)=>{const canvas=document.createElement('canvas');canvas.dataset.forestWildlife=key;canvas.setAttribute('aria-hidden','true');canvas.hidden=true;Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});world.insertBefore(canvas,before);return {canvas,c:canvas.getContext('2d')}};
 // Far life is actually masked by the original middle and near alpha layers.
 // Near life is masked by the original foreground, plus traced internal foliage.
 const planes={far:make('far',middle),near:make('near',near)};
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 let w=0,h=0,scene='',light='',habitat=null,raf=0,epoch=performance.now(),last=0,flights=[],eyes=[],creature=null,visible=false,disposed=false,snap={};
 const clear=()=>{for(const {c} of Object.values(planes))c?.clearRect(0,0,w,h)};
 function point(u,v,plane='near'){
  const img=plane==='far'?far:middle?.naturalWidth&&!middle.hidden?middle:far,wr=world.getBoundingClientRect(),b=img.getBoundingClientRect();
  return coverProjection({left:b.left-wr.left,top:b.top-wr.top,width:b.width,height:b.height},img.naturalWidth,img.naturalHeight,u,v);
 }
 function fit(){w=world.clientWidth;h=world.clientHeight;const d=Math.min(devicePixelRatio||1,1.5);for(const {canvas,c} of Object.values(planes)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);c?.setTransform(d,0,0,d,0,0)}}
 function habitatReset(next,phase){scene=next;light=phase;habitat=forestWildlifeHabitat(scene,light);epoch=performance.now();last=0;flights=[];eyes=[];creature=null;if(!habitat)return;
  flights=Array.from({length:3},(_,i)=>buildFlight(random,habitat,-i*.78,null,true));
  eyes=habitat.eyes.map((e,i)=>({from:i===0?0:range(random,2.1,5.6),duration:range(random,2.4,5.5),rest:range(random,3.8,9.5),blink:range(random,1.1,2.3),turn:range(random,-.55,.55)}));
  if(habitat.creature)creature={from:range(random,4.2,9),duration:range(random,4.4,6.7),rest:range(random,24,52),direction:random()>.5?1:-1};
 }
 function readScene(){const next=world.dataset.scene||'',phase=far?.src?.includes('/night/')?'night':'day';if(next!==scene||phase!==light)habitatReset(next,phase);
  visible=Boolean(habitat&&far?.naturalWidth&&!far.hidden&&!surface?.classList.contains('visible')&&!calm()&&!document.hidden);
  for(const {canvas} of Object.values(planes))canvas.hidden=!visible;
  if(!visible){clear();snap={scene,light,active:false,flies:[],eyes:[],creature:false,reduced:preference.matches};}
 }
 function draw(seconds){
  readScene();if(!visible||!w||!h)return;
  clear();const night=light==='night',still=preference.matches,weatherState=weather()||{},wind=clamp(Number(weatherState.wind)||1,.5,1.5);
  const drawnEyes=[],drawnFlies=[];let animal=false,animalOpacity=0;
  for(let i=0;i<eyes.length;i++){
   const schedule=eyes[i],e=habitat.eyes[i];if(seconds>schedule.from+schedule.duration+schedule.rest){schedule.from=seconds;schedule.duration=range(random,2.4,5.5);schedule.rest=range(random,3.8,9.5);schedule.blink=range(random,1.1,2.3);}
   const elapsed=seconds-schedule.from,env=still?(i===0?.85:0):smooth(elapsed*1.8)*smooth((schedule.duration-elapsed)*1.8);
   const blink=still?1:1-.98*Math.exp(-Math.pow((elapsed-schedule.blink)/.10,2));const plane=e.depth||'near',p=point(e.u,e.v,plane);if(!p||env<.05)continue;
   const c=planes[plane].c;c.save();c.globalAlpha=env*(night?.85:.78);drawEye(c,e.kind,p[0],p[1],p[2]*e.r,blink,night,schedule.turn);c.restore();
   if(e.mask.length)erase(c,e.mask,(u,v)=>point(u,v,plane));drawnEyes.push({kind:e.kind,plane,x:p[0],y:p[1],masked:e.mask.length>0,open:blink,opacity:env});
  }
  if(!still)for(let i=0;i<flights.length;i++){
   let f=flights[i];if(seconds>=f.from+f.duration+f.rest){f=flights[i]=buildFlight(random,habitat,seconds,f.end);}
   const q=flightPoint(f,seconds),p=point(...q.point,i===2?'far':'near');if(!p||q.hidden||q.alpha<.06)continue;
   const jitter=Math.sin(seconds*4+i*3)*p[2]*.0018*wind,c=planes[i===2?'far':'near'].c;
   c.save();c.globalAlpha=q.alpha*(night?.79:.72);drawInsect(c,p[0]+jitter,p[1],p[2]*(i===2?.0032:.0038),.3*Math.sin(seconds*1.2+i),seconds*(8+i*2),i%2,night);c.restore();drawnFlies.push({x:p[0]+jitter,y:p[1],hiding:f.hiding});
  }
  if(creature&&!still){
   if(seconds>=creature.from+creature.duration+creature.rest){creature.from=seconds;creature.duration=range(random,4.4,6.7);creature.rest=range(random,24,52);creature.direction*=-1;}
   const q=(seconds-creature.from)/creature.duration,hab=habitat.creature;
   if(q>0&&q<1){const t=creature.direction===1?q:1-q,p=point(mix(hab.from[0],hab.to[0],smooth(t)),mix(hab.from[1],hab.to[1],t),'near');if(p){const c=planes.near.c;c.save();if(creature.direction<0){c.translate(p[0]*2,0);c.scale(-1,1)}drawFeulette(c,p[0],p[1],p[2]*.025,smooth(q*5)*smooth((1-q)*5)*(night?.94:.92),night,q*24);c.restore();erase(c,hab.mask,(u,v)=>point(u,v,'near'));animal=true;animalOpacity=smooth(q*5)*smooth((1-q)*5);}}
  }
  snap={scene,light,active:true,flies:drawnFlies,eyes:drawnEyes,creature:animal,animalOpacity,reduced:still,wind};
 }
 function tick(t){raf=0;if(disposed)return;if(!document.hidden){if(t-last>=1000/24||!last){last=t;draw((t-epoch)/1000);}if(habitat&&!preference.matches)raf=requestAnimationFrame(tick)}}
 function update(){if(disposed)return;readScene();if(preference.matches){cancelAnimationFrame(raf);raf=0;draw(0)}else if(habitat&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
 const observer=new MutationObserver(update);observer.observe(world,{attributes:true,attributeFilter:['data-scene']});observer.observe(far,{attributes:true,attributeFilter:['src','hidden']});if(surface)observer.observe(surface,{attributes:true,attributeFilter:['class']});
 const resizing=new ResizeObserver(()=>{fit();update()});resizing.observe(world);const movement=new MutationObserver(()=>{if(preference.matches)update()});movement.observe(stage,{attributes:true,attributeFilter:['style']});
 document.addEventListener('visibilitychange',update);preference.addEventListener('change',update);fit();update();
 return {snapshot:()=>structuredClone(snap),destroy(){disposed=true;cancelAnimationFrame(raf);observer.disconnect();movement.disconnect();resizing.disconnect();document.removeEventListener('visibilitychange',update);preference.removeEventListener('change',update);for(const {canvas} of Object.values(planes))canvas.remove();}};
}

