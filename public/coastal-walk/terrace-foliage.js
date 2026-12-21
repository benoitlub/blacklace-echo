// Painted areas in image coordinates, limited to broad foliage at the edges.
// No framebuffer distortion; paths, stairs, mineral seams and sky stay still.
const beds={
 'mushroom-garden':{
  day:[[[.12,.8],[.27,.73],[.32,.82],[.28,.97],[.12,.98]],[[.67,.63],[.78,.53],[.89,.59],[.83,.76],[.71,.76]]],
  night:[[[.10,.81],[.22,.75],[.29,.87],[.26,.98],[.08,.98]],[[.64,.72],[.72,.59],[.80,.62],[.80,.75],[.71,.81]]],
 },
 'moscovium-terraces':{
  day:[[[.10,.79],[.23,.71],[.34,.83],[.27,.96],[.09,.97]],[[.67,.76],[.74,.65],[.84,.70],[.89,.89],[.72,.94]]],
  night:[[[.06,.78],[.16,.71],[.24,.75],[.22,.93],[.08,.99]],[[.65,.71],[.77,.62],[.85,.73],[.88,.96],[.76,.94]]],
 },
 'moscovium-return':{
  day:[[[.22,.74],[.33,.68],[.39,.76],[.35,.90],[.21,.96]],[[.72,.77],[.80,.62],[.89,.65],[.92,.91],[.79,.96]]],
  night:[[[.12,.75],[.25,.67],[.33,.74],[.28,.87],[.16,.91]],[[.71,.77],[.81,.69],[.90,.75],[.94,.97],[.78,.99]]],
 },
};

// Mid-frame leaves remain in view in the mobile crop. These are small,
 // deliberately separate from the path and the moscovium seam.
const mid={
 'mushroom-garden':{
  day:[[.61,.64],[.69,.55],[.73,.63],[.70,.75],[.61,.77]],
  night:[[.60,.65],[.67,.54],[.73,.59],[.72,.70],[.64,.77]],
 },
 'moscovium-terraces':{
  day:[[.57,.71],[.63,.65],[.67,.72],[.64,.80],[.59,.82]],
  night:[[.61,.68],[.69,.59],[.74,.65],[.70,.75],[.63,.77]],
 },
 'moscovium-return':{
  day:[[.29,.70],[.38,.63],[.42,.70],[.39,.77],[.32,.82]],
  night:[[.31,.69],[.40,.63],[.43,.67],[.39,.77],[.33,.81]],
 },
};
export const plantedScene = scene => scene==='moscovium-lower'?'moscovium-terraces':scene;
export const showsFoliageVision = (scene,state,quiet=false) => !quiet &&
 Object.hasOwn(beds,plantedScene(scene))&&state?.mushrooms>0&&state?.remaining>0;

export function mountTerraceFoliage(world, stage) {
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.id='terrace-foliage-vision';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
 Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',zIndex:'4',pointerEvents:'none',mixBlendMode:'screen'});
 world.append(canvas);
 const far=world.querySelector('img[data-layer="far"]');
 const surface=world.querySelector('#walk-surface');
 let frame=0,scene='',phase='day',projector=null,walkW=0,walkH=0,enabled=false,w=0,h=0,strength=0;
 function size(){
  w=world.clientWidth;h=world.clientHeight;
  const dpi=Math.min(window.devicePixelRatio||1,1.5);
  canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);
  ctx?.setTransform(dpi,0,0,dpi,0,0);
 }
 function picture(u,v){
  if(projector&&surface?.classList.contains('visible')&&w===walkW&&h===walkH)return projector(u,v);
  if(!far?.naturalWidth)return [w*u,h*v];
  const box=far.getBoundingClientRect(),origin=world.getBoundingClientRect();
  const scale=Math.max(box.width/far.naturalWidth,box.height/far.naturalHeight);
  const iw=far.naturalWidth*scale,ih=far.naturalHeight*scale;
  const x=Number(stage.style.getPropertyValue('--x'))||0;
  const originX=scene==='moscovium-lower'?.60:scene==='moscovium-terraces'?.54:.5;
  const px=scene.startsWith('moscovium-')?Math.min(1,Math.max(0,originX+x*.40)):originX;
  const py=scene==='moscovium-lower'?.71:scene==='moscovium-return'?.53:.5;
  return [box.left-origin.left+(box.width-iw)*px+iw*u,box.top-origin.top+(box.height-ih)*py+ih*v];
 }
 function paint(t){
  frame=0;
  if(!enabled||!ctx||!w||!h||document.hidden)return;
  ctx.clearRect(0,0,w,h);
  const colors=['#48ffe5','#f692ff','#ffe99b'];
  const sceneName=plantedScene(scene);
  for(const [p,poly] of [...(beds[sceneName]?.[phase]??[]),mid[sceneName]?.[phase]].filter(Boolean).entries()){
   const pts=poly.map(([u,v])=>picture(u,v)),xs=pts.map(([x])=>x),ys=pts.map(([,y])=>y);
   const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
   if(x1<0||y1<0||x0>w||y0>h)continue;
   ctx.save();ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
   for(let i=0;i<6;i++){
    const stageTime=t/2100+i*.48+p*.6;
    const y=y0+(y1-y0)*(i+.65)/6.7;
    ctx.beginPath();
    for(let j=0;j<=32;j++){
     const x=x0+(x1-x0)*j/32,deform=Math.sin(j*.42+stageTime)*6+Math.sin(j*.13-i*.3-stageTime)*4;
     if(j===0)ctx.moveTo(x,y+deform);else ctx.lineTo(x,y+deform);
    }
    ctx.lineWidth=i%3===0?1.7:1.05;ctx.strokeStyle=colors[(i+p)%3];
    ctx.globalAlpha=strength*((phase==='night'?.62:.5)+Math.sin(stageTime)*.10);
    ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=6;ctx.stroke();
   }
   ctx.restore();
  }
  frame=requestAnimationFrame(paint);
 }
 function refresh(){
  canvas.hidden=!enabled||document.hidden;
  if(!enabled||document.hidden){cancelAnimationFrame(frame);frame=0;ctx?.clearRect(0,0,w,h);}
  else if(!frame)frame=requestAnimationFrame(paint);
 }
 const layout=new ResizeObserver(()=>{size();refresh();});layout.observe(world);
 document.addEventListener('visibilitychange',refresh);size();
 return {
  scene(id,light){scene=id;phase=light;projector=null;},
  imagePoint:picture,
  project(fn,width,height){projector=fn;walkW=width;walkH=height;},
  state(snapshot,quiet){
   enabled=Boolean(ctx&&showsFoliageVision(scene,snapshot,quiet));
   strength=enabled?Math.max(0,Math.min(1,Number(snapshot.amount)||0)):0;
   world.dataset.terraceVision=enabled?'on':'off';refresh();
   return enabled;
  },
  destroy(){enabled=false;refresh();layout.disconnect();canvas.remove();document.removeEventListener('visibilitychange',refresh);delete world.dataset.terraceVision;},
 };
}
