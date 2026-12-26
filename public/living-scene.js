// Lightweight procedural wildlife; independent of camera transforms.
const habitats={port:['bird','mist'],rotas:['bird','butterfly'],max:['pollen','butterfly'],institute:['pollen'],coast:['bird','butterfly'], 'coast-forest':['butterfly','pollen'],sator:['pollen','butterfly'],forest:['bird','pollen'],refuge:['butterfly','pollen'],gateway:['pollen'],cave:['pollen'],waterfall:['mist','butterfly'],mangrove:['bird','mist'],furnace:['ember','mist']};
export function createLivingScene(root){
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.dataset.aloisiaLiving='';root.dataset.aloisiaIntervention='phase-signal';
 Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'2'});
 const near=root.querySelector('[data-layer=near]');root.insertBefore(canvas,near||null);if(near){near.style.zIndex='2';}
 const ctx=canvas.getContext('2d');const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let scene='',night=false,particles=[],intervention='phase-signal',phenomena=[],influence=[0,0,0],audio={bass:0,mid:0,treble:0},raf=0,last=0,alive=true,w=1,h=1;
 const resize=()=>{w=Math.max(1,root.clientWidth);h=Math.max(1,root.clientHeight);const d=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx?.setTransform(d,0,0,d,0,0);};
 const observer=new ResizeObserver(resize);observer.observe(root);resize();
 function setScene(id,dark){if(id===scene&&dark===night)return;scene=id;night=dark;const kinds=habitats[id]||['pollen'];particles=Array.from({length:9},(_,i)=>{let kind=kinds[i%kinds.length];if(kind==='bird')kind=night?'firefly':'bird';if(night&&kind==='butterfly')kind='firefly';return {kind,x:Math.random(),y:Math.random(),speed:.008+Math.random()*.025,phase:Math.random()*6.28,size:.7+Math.random()*1.1};});}
 // Distinct local manifestations, not a global color filter.
 function setIntervention(phase){
  if(!['phase-signal','phase-feuch','phase-reboot','phase-sator'].includes(phase))phase='phase-signal';
  if(intervention===phase)return;intervention=phase;
  const count=phase==='phase-feuch'?28:phase==='phase-reboot'?10:phase==='phase-sator'?22:0;
  phenomena=Array.from({length:count},(_,i)=>({x:(i*.618033+.1)%1,y:.25+((i*.381966+.17)%1)*.70,phase:i*2.39996,size:.65+(i%5)*.24}));
  root.dataset.aloisiaIntervention=phase;
 }
 // Masks in original night-master coordinates, checked against the actual sky.
 const skies={
  'celestial-plateau':[[.50,.01],[.91,.01],[.94,.09],[.86,.13],[.67,.11],[.54,.15],[.50,.08]],
  coast:[[.57,.015],[.90,.015],[.92,.14],[.83,.16],[.73,.11],[.59,.18],[.55,.09]],
  'volcanic-descent':[[.45,.065],[.61,.045],[.69,.105],[.75,.13],[.69,.19],[.48,.13]],
 };
 const patternAnchors={
  sator:[[.12,.79],[.82,.81],[.22,.65]],
  coast:[[.12,.77],[.23,.87]],
  'celestial-plateau':[[.16,.85],[.82,.87]],
  'volcanic-descent':[[.14,.86],[.84,.85]],
 };
 function registeredPoint(x,y){
  const img=root.querySelector('.layer[data-layer=far]:not([hidden])');
  if(!img?.naturalWidth)return null;
  const r=img.getBoundingClientRect(),base=root.getBoundingClientRect();
  const scale=Math.max(r.width/img.naturalWidth,r.height/img.naturalHeight);
  const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
  return [r.left-base.left+(r.width-iw)/2+x*iw,r.top-base.top+(r.height-ih)/2+y*ih];
 }
 function drawSky(t){
  const polygon=night&&intervention!=='phase-feuch'&&intervention!=='phase-signal'?skies[scene]:null;
  const points=polygon?.map(([x,y])=>registeredPoint(x,y));
  if(!points?.length||points.some(p=>!p)){delete root.dataset.aloisiaSky;return}
  root.dataset.aloisiaSky=intervention==='phase-reboot'?'aurora':'galaxy';
  ctx.save();ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.clip();
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),left=Math.min(...xs),top=Math.min(...ys),width=Math.max(...xs)-left,height=Math.max(...ys)-top;
  if(intervention==='phase-reboot'){
   for(let band=0;band<3;band++){
    const grad=ctx.createLinearGradient(0,top,0,top+height);grad.addColorStop(0,'#00e5ff00');grad.addColorStop(.4,band%2?'#a855f788':'#00e5ff88');grad.addColorStop(1,'#00e5ff00');
    ctx.fillStyle=grad;ctx.beginPath();
    for(let i=0;i<=30;i++){const f=i/30,x=left+f*width,y=top+height*(.35+band*.12+.13*Math.sin(f*9+t*.10+band));i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
    for(let i=30;i>=0;i--){const f=i/30,x=left+f*width,y=top+height*(.65+band*.10+.13*Math.sin(f*9+t*.10+band));ctx.lineTo(x,y)}ctx.closePath();ctx.fill();
   }
  }else{
   const centerX=left+width*.52,centerY=top+height*.48;
   for(let i=0;i<100;i++){const angle=i*2.39996+t*.014,r=Math.sqrt(i/100);const x=centerX+Math.cos(angle)*r*width*.43,y=centerY+Math.sin(angle)*r*height*.43;ctx.fillStyle=i%3?'#c9eeffbb':'#c084fcbb';ctx.beginPath();ctx.arc(x,y,i%9===0?1.8:.7,0,Math.PI*2);ctx.fill();}
   ctx.strokeStyle='#c2fbff82';ctx.lineWidth=.85;ctx.beginPath();for(let i=0;i<5;i++){const x=centerX+Math.cos(i*2.513)*width*.24,y=centerY+Math.sin(i*2.513)*height*.33;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  }
  ctx.restore();
 }
 function drawPatterns(){
  if(intervention!=='phase-sator')return;
  for(const [x,y] of patternAnchors[scene]??[]){const point=registeredPoint(x,y);if(!point)continue;
   ctx.save();ctx.translate(...point);ctx.scale(1,.53);ctx.strokeStyle='#00e5ffac';ctx.lineWidth=1.5;ctx.shadowColor='#a855f7';ctx.shadowBlur=6;ctx.beginPath();
   for(let i=0;i<=60;i++){let a=i/60*Math.PI*4,r=2+i*.26;const px=Math.cos(a)*r,py=Math.sin(a)*r;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.stroke();ctx.restore();
  }
 }
 function drawIntervention(now){
  const t=now/1000;drawSky(t);drawPatterns();
  for(const p of phenomena){
   const drift=p.phase+t*.22,x=(p.x*w+Math.sin(drift)*w*.028+w)%w,y=p.y*h+Math.sin(drift*.7)*h*.025;
   ctx.save();ctx.translate(x,y);
   if(intervention==='phase-feuch'){
    // A little cluster of pollen/petals, drifting across the vegetation.
    ctx.rotate(drift*.7);ctx.globalAlpha=.72;ctx.fillStyle=p.size>1.3?'#00e5ff':'#a855f7';
    ctx.beginPath();ctx.ellipse(0,0,3.8*p.size,1.8*p.size,0,0,Math.PI*2);ctx.fill();
   }else if(intervention==='phase-reboot'){
    // Low soft mist banks; keep the path and navigation readable.
    const radius=Math.min(w*.16,72)*p.size,grad=ctx.createRadialGradient(0,0,0,0,0,radius);
    grad.addColorStop(0,'#a5e8e744');grad.addColorStop(1,'#a5e8e700');ctx.scale(1.8,.35);ctx.fillStyle=grad;ctx.fillRect(-radius,-radius,2*radius,2*radius);
   }else if(intervention==='phase-sator'){
    // Steady, slow luminous fireflies; no strobing.
    const rad=3.1*p.size,grad=ctx.createRadialGradient(0,0,0,0,0,rad*3.1);
    grad.addColorStop(0,'#fffada');grad.addColorStop(.21,'#b3ffdeaa');grad.addColorStop(1,'#88eee700');
    ctx.globalAlpha=.72;ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,rad*3.1,0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
  }
 }
 function frame(now){if(!alive)return;raf=requestAnimationFrame(frame);if(!ctx||document.hidden||reduced.matches){ctx?.clearRect(0,0,w,h);delete root.dataset.aloisiaSky;last=0;return;}if(last&&now-last<32)return;const dt=last?Math.min(.08,(now-last)/1000):0;last=now;ctx.clearRect(0,0,w,h);const [f,b,a]=influence;for(const p of particles){const t=now/1000+p.phase;p.x=(p.x+dt*p.speed*(1+f+audio.mid*.8)+1)%1;p.y=(p.y+dt*Math.sin(t*.7)*.006+1)%1;const x=p.x*w,y=(.12+p.y*.66)*h,s=p.size;ctx.save();ctx.translate(x,y);ctx.globalAlpha=.32+Math.min(.25,a*.3+f*.2+audio.treble*.3);if(p.kind==='bird'){ctx.strokeStyle=night?'#9ca8a4':'#253b39';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-5*s,-Math.sin(t*5)*3);ctx.quadraticCurveTo(-2*s,-3*s,0,0);ctx.quadraticCurveTo(2*s,-3*s,5*s,-Math.sin(t*5)*3);ctx.stroke();}else if(p.kind==='butterfly'){ctx.fillStyle=f>.3?'#e9ad67':'#e6c6a0';const flap=1+Math.abs(Math.sin(t*8))*3;for(const side of [-1,1]){ctx.beginPath();ctx.ellipse(side*flap,0,flap,s*2,side*.4,0,Math.PI*2);ctx.fill();}}else if(p.kind==='mist'){const g=ctx.createRadialGradient(0,0,0,0,0,18*s);g.addColorStop(0,'#e1f6ec22');g.addColorStop(1,'#e1f6ec00');ctx.fillStyle=g;ctx.fillRect(-18*s,-18*s,36*s,36*s);}else{ctx.fillStyle=p.kind==='ember'?'#ffb46b':p.kind==='firefly'?'#e6f4a1':'#f5e7bc';ctx.globalAlpha*=Math.min(1,.65+.35*Math.sin(t*1.2)+audio.treble*.4);ctx.beginPath();ctx.arc(0,0,s*(1+a*.6+audio.bass*.6),0,Math.PI*2);ctx.fill();}ctx.restore();}drawIntervention(now);}
 raf=requestAnimationFrame(frame);return {setScene,setIntervention,getBirds(){return particles.filter(p=>p.kind==='bird').map(p=>({x:p.x*2-1,depth:1+p.y}));},setAudio(v){audio=v},setInfluence(values){influence=values.slice(0,3)},destroy(){alive=false;cancelAnimationFrame(raf);observer.disconnect();canvas.remove();delete root.dataset.aloisiaIntervention;delete root.dataset.aloisiaSky;if(near)near.style.zIndex='';}};
}
