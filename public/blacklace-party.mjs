import { activeCarnivalEvent, activeBlacklaceEvent } from './blacklace-events.mjs';
import { mountCelebrationSky } from './blacklace-fireworks.mjs';

// Calendar, geometry, and the already-resolved Aloisia phase are independent.
// This is a deterministic festive rendering rule, not a new AI decision or API.
const defaultPalette=['#e6b066','#8ed8ca','#ce94d8','#f4e3a9'];
const palettes=Object.freeze({
  'phase-signal':{colors:defaultPalette,drift:1},
  'phase-feuch':{colors:['#66dce2','#d89bf4','#f2b378','#fbe5aa'],drift:1.28},
  'phase-reboot':{colors:['#a6cddc','#f0c992','#b8bfd7','#e7d5c6'],drift:.63},
  'phase-sator':{colors:['#f4cb76','#79d9cc','#d0b1fa','#f6e1ab'],drift:.86},
});
const rand=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
const frac=x=>x-Math.floor(x);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

/** Only authored event windows and existing open-air camera masks are eligible. */
export function getPartyProfile({place,scene,night=false,phase='phase-signal',enabled=true}={},now=Date.now(),calendar={carnival:activeCarnivalEvent,fireworks:activeBlacklaceEvent}){
  if(!enabled||!Number.isFinite(now))return null;
  let event,style;
  if(place==='rotas'&&['square','shop'].includes(scene)){event=calendar.carnival(now);style='carnival'}
  else if(place==='max'&&scene==='plage'&&night){event=calendar.fireworks(now);style='shore'}
  else return null;
  if(!event||now<event.startMs||now>=event.endMs)return null;
  const palette=palettes[phase]??palettes['phase-signal'];
  return {event,style,night,colors:palette.colors,drift:palette.drift};
}

function lantern(ctx,x,y,r,color,alpha){
  ctx.save();ctx.globalAlpha=alpha*.3;
  const glow=ctx.createRadialGradient(x,y,0,x,y,r*3.4);
  glow.addColorStop(0,color+'66');glow.addColorStop(1,color+'00');
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,r*3.4,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.strokeStyle='#c89155';ctx.lineWidth=Math.max(.5,r*.1);
  ctx.beginPath();ctx.ellipse(x,y,r*.76,r,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.strokeStyle='#fff0c1';ctx.beginPath();ctx.moveTo(x,y-r*.84);ctx.quadraticCurveTo(x-r*.43,y,x,y+r*.84);ctx.stroke();
  ctx.restore();
}

export function drawPartyFilter(ctx,w,h,elapsed,profile,still=false){
  ctx.clearRect(0,0,w,h);
  if(!profile||!Number.isFinite(elapsed)||w<=0||h<=0)return;
  // Never cover the lower navigation strip; gentle fades instead of flashes.
  const scale=Math.min(w,h)/576;
  const t=still?8:Math.max(0,elapsed);
  const shore=profile.style==='shore';
  const count=shore?27:64;
  const fadeIn=still?1:clamp(t/2,0,1);
  ctx.save();
  for(let i=0;i<count;i++){
    const seed=i+1,u=rand(seed*7),v=rand(seed*19),r=rand(seed*31);
    const color=profile.colors[i%profile.colors.length];
    const lifespan=shore?19+u*12:8+u*8;
    const age=frac(v+t*profile.drift/lifespan);
    const opacity=Math.sin(Math.PI*age)*fadeIn;
    // The sea effect occupies distant sky only; Rotas uses the upper air.
    let x,y;
    if(shore){
      x=w*(.15+.68*u+.024*Math.sin(t*.27+seed));
      y=h*(.28-.18*age+.013*Math.sin(t*.21+seed));
      if(i<5){lantern(ctx,x,y,(3.4+4.4*r)*scale,color,.82*opacity);continue}
    }else{
      x=w*(.07+.86*u+.026*Math.sin(age*Math.PI*2+seed));
      y=h*(.12+.55*age);
    }
    const size=(shore?1.5+3.1*r:2.5+4.0*r)*scale;
    ctx.save();ctx.translate(x,y);ctx.rotate(seed+t*.54*profile.drift);
    ctx.globalAlpha=opacity*(profile.night ? .83 : .82);ctx.fillStyle=color;
    if(i%3===0){ctx.beginPath();ctx.arc(0,0,size*.58,0,Math.PI*2);ctx.fill()}
    else if(!shore&&i%4===0){ctx.strokeStyle=color;ctx.lineWidth=Math.max(.8,size*.26);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-size,0);ctx.quadraticCurveTo(-size*.35,-size*.85,size*.15,0);ctx.quadraticCurveTo(size*.5,size*.55,size,0);ctx.stroke()}
    else {ctx.fillRect(-size*.84,-size*.26,size*1.68,size*.52)}
    ctx.restore();
  }
  ctx.restore();
}

/** One calendar-controlled layer; no global requests, audio, input interception or storage. */
export function mountPartyFilter(canvas,readContext){
  if(!canvas)return ()=>{};
  const profile=()=>getPartyProfile(readContext(),Date.now());
  return mountCelebrationSky(canvas,()=>!!profile(),{
    eventAt:()=>profile()?.event??null,
    renderScene:(ctx,w,h,t,still)=>drawPartyFilter(ctx,w,h,t,profile(),still),
  });
}
