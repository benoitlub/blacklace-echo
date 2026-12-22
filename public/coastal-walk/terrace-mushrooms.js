// Normalized crop windows on the published candidate artwork.
// Separate from collectibles and the ingestion/vision effects.
const layouts={
  day:{touch:[[.659,.508,.075,.042],[.422,.573,.028,.018]],gaze:[.445,.345,.056,.037]},
  night:{touch:[[.561,.252,.081,.047],[.506,.318,.041,.026],[.918,.475,.09,.045]],gaze:[.506,.318,.041,.026]},
};
export function centered(point,w,h){
  return w>0&&h>0&&Math.abs(point[0]/w-.5)<.15&&
    point[1]/h>.19&&point[1]/h<.59;
}
export function dwellStep(state,inside,when){
  if(!inside)return {since:null,latched:false,ignite:false};
  const since=state.since??when;
  const ignite=!state.latched&&when-since>=1100;
  return {since,latched:state.latched||ignite,ignite};
}
export function mountTerraceMushrooms(world,stage,map){
  const button=document.createElement('button');
  button.type='button';button.id='terrace-touch-mushroom';button.hidden=true;
  button.textContent='✧';button.setAttribute('aria-label','Effleurer le grand champignon');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.id='terrace-mushroom-fx';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
  world.append(canvas);stage.append(button);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const far=world.querySelector('img[data-layer="far"]');
  const bagOpen=()=>{
    try{return Boolean(document.querySelector('#bag-dialog[open]')||(parent!==window&&parent.document.querySelector('#bag-dialog[open]')));}
    catch{return Boolean(document.querySelector('#bag-dialog[open]'));}
  };
  let scene='',phase='day',raf=0,w=0,h=0,touched=-Infinity,seen=-Infinity,focus={since:null,latched:false},last=null,selectedCap=null,activeCap=null;
  const playing=()=>scene==='moscovium-terraces'||scene==='moscovium-lower';
  const unit=(x)=>Math.max(0,Math.min(1,x));
  function dimensions(){
    w=world.clientWidth;h=world.clientHeight;
    const d=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    ctx?.setTransform(d,0,0,d,0,0);
  }
  function frame(t){
    raf=0;
    if(document.hidden||!playing())return;
    const layout=layouts[phase];
    const inView=point=>point[0]>26&&point[0]<w-26&&point[1]>26&&point[1]<h-34;
    // Follow an actual visible mushroom, not a floating hotspot on a cropped-out cap.
    const preferred=layout.touch.find(cap=>inView(map(...cap.slice(0,2))));
    selectedCap=preferred??null;
    const hot=map(...(selectedCap??layout.touch[0]).slice(0,2)),watch=map(...layout.gaze.slice(0,2));
    const valid=far&&!far.hidden&&far.naturalWidth&&Boolean(selectedCap);
    button.hidden=!valid;
    if(valid){
      button.style.left=hot[0]+'px';button.style.top=hot[1]+'px';
    }
    const quiet=stage.classList.contains('no-night-flicker');
    const changed=last&&Math.hypot(watch[0]-last[0],watch[1]-last[1])>25;
    last=watch;
    focus=dwellStep(focus,!quiet&&!reduce.matches&&!bagOpen()&&!changed&&centered(watch,w,h),t);
    if(focus.ignite)seen=t;
    if(quiet){touched=seen=-Infinity;}
    if(reduce.matches)seen=-Infinity;
    const short=reduce.matches?900:2600;
    const a=unit((t-touched)/short), b=unit((t-seen)/3000);
    stage.dataset.mushroomTouch=Number.isFinite(touched)&&a<1?'active':'idle';
    stage.dataset.mushroomGaze=b<1?'active':'idle';
    const visible=(a<1||b<1)&&!quiet;
    canvas.hidden=!visible;
    if(ctx&&visible){
      ctx.clearRect(0,0,w,h);
      if(a<1){
        const [u,v,rx,ry]=activeCap??selectedCap??layout.touch[0];
        const effectHot=map(u,v);
        const l=map(u-rx,v),r=map(u+rx,v),up=map(u,v-ry),dn=map(u,v+ry);
        const sx=Math.max(9,Math.abs(r[0]-l[0])/2),sy=Math.max(6,Math.abs(dn[1]-up[1])/2);
        if(!reduce.matches&&a<.45&&far?.naturalWidth){
          // A small local dip using only the photographed chapeau as a texture.
          // Keep the original cap visible behind it instead of bending the scene.
          const flex=Math.sin(Math.PI*a/.45);
          ctx.save();ctx.translate(effectHot[0],effectHot[1]+sy*.16*flex);ctx.scale(1-.12*flex,1-.28*flex);
          ctx.beginPath();ctx.ellipse(0,0,sx*.95,sy*.85,0,0,Math.PI*2);ctx.clip();
          ctx.globalAlpha=.72*flex;
          ctx.drawImage(far,(u-rx)*far.naturalWidth,(v-ry)*far.naturalHeight,
            rx*2*far.naturalWidth,ry*2*far.naturalHeight,-sx,-sy,sx*2,sy*2);
          ctx.restore();
        }
        ctx.save();ctx.globalCompositeOperation='screen';
        if(reduce.matches){
          ctx.globalAlpha=.42*(1-a);ctx.beginPath();ctx.arc(effectHot[0],effectHot[1],13,0,Math.PI*2);
          ctx.strokeStyle='#ffdea4';ctx.lineWidth=2;ctx.stroke();
        }else if(a>.11){
          const drift=(a-.11)/.89;
          for(let i=0;i<14;i++){
            const angle=i*2.39996;const range=drift*(18+(i%6)*7);
            ctx.globalAlpha=(1-drift)*(.45+(i%3)*.10);
            ctx.fillStyle=i%3?'#ffc68b':'#afffe4';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=6;
            ctx.beginPath();ctx.arc(effectHot[0]+Math.cos(angle)*range,effectHot[1]-drift*(20+i%5*4)+Math.sin(angle)*range*.42,1.3+(i%3)*.48,0,Math.PI*2);ctx.fill();
          }
        }
        ctx.restore();
      }
      if(b<1){
        const [u,v,rx,ry]=layout.gaze, edge=map(u+rx,v), bottom=map(u,v+ry);
        const dx=Math.abs(edge[0]-watch[0]),dy=Math.abs(bottom[1]-watch[1]);
        ctx.save();ctx.globalCompositeOperation='screen';ctx.strokeStyle='#ffc979';ctx.shadowColor='#ffad56';ctx.shadowBlur=8;ctx.lineWidth=1.45;
        for(let i=0;i<7;i++){
          const grow=unit((b-i*.04)*8);
          if(!grow)continue;
          ctx.globalAlpha=.78*grow*(1-unit((b-.6)*2.5));
          ctx.beginPath();ctx.moveTo(watch[0],watch[1]+dy*.45);
          ctx.quadraticCurveTo(watch[0]+(i-3)*dx*.16,watch[1]-dy*.22,
            watch[0]+(i-3)*dx*.28*grow,watch[1]-dy*.20*grow);ctx.stroke();
        }
        ctx.restore();
      }
    }
    raf=requestAnimationFrame(frame);
  }
  function reconcile(){
    if(!playing()||document.hidden){cancelAnimationFrame(raf);raf=0;button.hidden=canvas.hidden=true;}
    else if(!raf)raf=requestAnimationFrame(frame);
  }
  const touch=()=>{if(!button.hidden&&selectedCap&&!bagOpen()&&!stage.classList.contains('no-night-flicker')){activeCap=selectedCap;touched=performance.now();}};
  let press=null,suppress=0;
  button.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.pointerType!=='mouse')press={id:e.pointerId,x:e.clientX,y:e.clientY};});
  button.addEventListener('pointercancel',()=>{press=null;});
  button.addEventListener('pointerup',e=>{
    if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<8){e.preventDefault();suppress=performance.now()+400;touch();}
    press=null;
  });
  button.addEventListener('click',e=>{if(!e.detail||performance.now()>=suppress)touch();});
  const ro=new ResizeObserver(dimensions);ro.observe(world);dimensions();
  document.addEventListener('visibilitychange',reconcile);
  return {
    select(id,light){
      if(id===scene&&phase===light)return;
      scene=id;phase=light;touched=seen=-Infinity;focus={since:null,latched:false};last=null;selectedCap=activeCap=null;
      stage.dataset.mushroomTouch=stage.dataset.mushroomGaze='idle';reconcile();
    },
    destroy(){scene='';reconcile();ro.disconnect();document.removeEventListener('visibilitychange',reconcile);canvas.remove();button.remove();},
  };
}
