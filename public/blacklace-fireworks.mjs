import {activeBlacklaceEvent} from "./blacklace-events.mjs";
/* A purely rendered, low-contrast, slow-moving celebration in the existing scene.
 * No audio or external media; elapsed time derives from the official event window. */
const colors=["#efd39c","#78c5d5","#cfa5db","#f0b37a","#a0d4c7"];
const bound=(n,min,max)=>Math.max(min,Math.min(max,n));
function rand(n){const k=Math.sin(n*127.1+311.7)*43758.5453;return k-Math.floor(k);}
function drawBurst(ctx,w,h,cycle,age,still=false){
  const count=38,life=8.6;
  if(age<0||age>=life)return;
  const t=bound(age/life,0,1),open=1-Math.pow(1-t,2.1);
  // Only the open strip of sky to the left of the trees, above the horizon.
  const cx=w*(.19+rand(cycle+10)*.38),cy=h*(.12+rand(cycle+20)*.11);
  const radius=h*(.061+rand(cycle+30)*.065);
  const alpha=(Math.sin(Math.PI*t)**1.35)*.67;
  const hue=colors[cycle%colors.length];ctx.save();
  ctx.lineCap="round";ctx.lineWidth=1.1;ctx.strokeStyle=hue;ctx.fillStyle=hue;
  // A soft halo builds and fades; no abrupt white pulses.
  const halo=ctx.createRadialGradient(cx,cy,0,cx,cy,radius*1.35);
  halo.addColorStop(0,hue+"22");halo.addColorStop(.85,hue+"08");halo.addColorStop(1,hue+"00");
  ctx.globalAlpha=alpha*.36;ctx.fillStyle=halo;ctx.beginPath();ctx.arc(cx,cy,radius*1.35,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=alpha;ctx.strokeStyle=hue;ctx.fillStyle=hue;
  for(let i=0;i<count;i++){
    const a=2*Math.PI*(i/count)+rand(i+cycle*64)*.1;
    const r=radius*(.68+rand(i+cycle*77)*.42),fall=h*.009*t*t;
    const x=cx+Math.cos(a)*r*open,y=cy+Math.sin(a)*r*open+fall;
    const previous=Math.max(0,open-.06);
    ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r*previous,cy+Math.sin(a)*r*previous+fall*.85);ctx.lineTo(x,y);ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,still?1.1:.6+rand(i+cycle*99)*1.1,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
export function drawCelebration(ctx,w,h,elapsedSeconds,staticMode=false){
  ctx.clearRect(0,0,w,h);
  if(staticMode){for(let i=0;i<3;i++)drawBurst(ctx,w,h,i+9,4.0,true);return;}
  const t=Math.max(0,elapsedSeconds);
  const current=Math.floor(t/3.6);
  for(let i=Math.max(0,current-2);i<=current;i++)drawBurst(ctx,w,h,i,t-i*3.6);
}
export function mountCelebrationSky(canvas,eligible,{eventAt=activeBlacklaceEvent,renderScene=drawCelebration}={}){
  const ctx=canvas.getContext("2d");if(!ctx)return ()=>{};
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let raf=0,last=-Infinity,shown=false,staticEvent="";
  const hide=()=>{canvas.hidden=true;canvas.removeAttribute("data-event");cancelAnimationFrame(raf);raf=0;last=-Infinity;shown=false;staticEvent="";ctx.clearRect(0,0,canvas.width,canvas.height);};
  function render(now=performance.now()){
    raf=0;
    const stamp=Date.now(),event=eventAt(stamp);
    if(document.hidden||!event||!eligible()){if(shown)hide();return;}
    canvas.hidden=false;canvas.dataset.event=event.id;shown=true;
    if(reduced.matches){
      if(staticEvent!==event.id){renderScene(ctx,canvas.width,canvas.height,0,true);staticEvent=event.id;}
      return;
    }
    staticEvent="";
    if(now-last>=33){renderScene(ctx,canvas.width,canvas.height,(stamp-event.startMs)/1000);last=now;}
    raf=requestAnimationFrame(render);
  }
  function update(){if(document.hidden){hide();return;}if(!raf)render();}
  const interval=setInterval(update,500);const onMotion=()=>{cancelAnimationFrame(raf);raf=0;staticEvent="";update();};reduced.addEventListener("change",onMotion);
  document.addEventListener("visibilitychange",update);const stop=()=>{clearInterval(interval);document.removeEventListener("visibilitychange",update);reduced.removeEventListener("change",onMotion);window.removeEventListener("pagehide",pagehide);hide();};
  const pagehide=e=>{if(!e.persisted)stop();else hide();};window.addEventListener("pagehide",pagehide);
  update();return stop;
}
