// Shared local face tracking. No camera frames leave the browser.
// Pose inferred from eye corners and nose tip. Coordinates are normalized and
// corrected for video aspect; neutral calibration makes this relative, not biometric.
const clip = n => Math.max(-1, Math.min(1, n));
export function measureHeadPose(face, aspect = 1) {
 const a=face?.[33], b=face?.[263], n=face?.[1];
 if(![a,b,n].every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
 const left=a.x<=b.x?a:b, right=a.x<=b.x?b:a;
 const dx=(right.x-left.x)*aspect, dy=right.y-left.y, span=Math.hypot(dx,dy);
 if(!Number.isFinite(span)||span<.02)return null;
 const ux=dx/span,uy=dy/span;
 const nx=(n.x-(left.x+right.x)/2)*aspect,ny=n.y-(left.y+right.y)/2;
 return {x:n.x,y:n.y,yaw:(nx*ux+ny*uy)/span,pitch:(-nx*uy+ny*ux)/span,roll:Math.atan2(dy,dx)};
}
export function relativeHeadPose(neutral, pose) {
 return {
  x:clip((neutral.x-pose.x)*3.2+(neutral.yaw-pose.yaw)*3.5),
  y:clip((neutral.y-pose.y)*3.2+(neutral.pitch-pose.pitch)*2.5),
  roll:clip((pose.roll-neutral.roll)/.35)
 };
}
export function installFaceParallax({button, onMove, vendorBase, headPose=false, localOnly=false, autoResume=true, onState=()=>{}, reduced=matchMedia('(prefers-reduced-motion: reduce)')}) {
 let shared;try{if(!localOnly&&window.parent!==window)shared=window.parent.blacklaceSharedFace;}catch{}
 if(shared){
  button.hidden=true;
  const unsubscribe=shared.subscribe(onMove);
  const toggle=()=>shared.toggle();
  button.addEventListener('click',toggle);
  return {start(){shared.start?.()},stop(){onMove(0,0)},destroy(){unsubscribe();button.removeEventListener('click',toggle)},recenter(){shared.recenter()},get active(){return shared.active}};
 }
 let generation=0, stream, video, detector, frame=0, neutral, running=false, pending=false, last=0, seen=0, x=0,y=0,roll=0;
 const clamp=n=>Math.max(-1,Math.min(1,n));
 function stop(){
  generation++; running=false; pending=false; cancelAnimationFrame(frame);
  stream?.getTracks().forEach(t=>t.stop()); stream=undefined;
  if(video){video.pause();video.srcObject=null;video=undefined}
  detector?.close();detector=undefined;neutral=undefined;seen=0;x=y=roll=0;onMove(0,0,0);
  button.disabled=false;button.textContent='◎ Visage';button.setAttribute('aria-pressed','false');button.title='Activer le suivi facial';onState('idle');
 }
 async function start(){
  if(running||pending){stop();return}
  if(reduced.matches){button.title='Mouvement réduit activé';onState('reduced');return}
  const id=++generation;pending=true;button.textContent='Annuler caméra';onState('pending');
  const check=()=>{if(id!==generation)throw new Error('Annulé')};
  try{
   if(!isSecureContext||!navigator.mediaDevices?.getUserMedia)throw new Error('Caméra indisponible');
   const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:320},height:{ideal:240}}});
   if(id!==generation){s.getTracks().forEach(t=>t.stop());return}stream=s;
   video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=s;await video.play();check();
   const mp=await import(/* @vite-ignore */ new URL('vision_bundle.mjs',vendorBase).href);check();
   const files=await mp.FilesetResolver.forVisionTasks(new URL('wasm',vendorBase).href);check();
   const d=await mp.FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numFaces:1});
   if(id!==generation){d.close();return}detector=d;running=true;pending=false;last=0;
   button.textContent='◎ Visage actif';button.setAttribute('aria-pressed','true');button.title='Désactiver le suivi facial';onState('active');
   function tick(now){
    if(!running||id!==generation)return;
    try{
     if(now-last>=100&&video.readyState>=2){last=now;
      const face=detector.detectForVideo(video,now).faceLandmarks?.[0];
      const p=headPose?measureHeadPose(face,video.videoWidth/Math.max(1,video.videoHeight)):face?.[1];
      if(p){
       seen=performance.now();
       if(!neutral){neutral=headPose?p:{x:p.x,y:p.y};onState('calibrated')}
       const target=headPose?relativeHeadPose(neutral,p):{x:clamp((neutral.x-p.x)*5),y:clamp((neutral.y-p.y)*5),roll:0};
       x+=(target.x-x)*.35;y+=(target.y-y)*.35;roll+=(target.roll-roll)*.35;
       onMove(x,y,roll);
      }else if(seen){
       if(performance.now()-seen<900){x*=.75;y*=.75;roll*=.75;onMove(x,y,roll);}
       else{seen=0;neutral=undefined;x=y=roll=0;onMove(0,0,0);onState('lost');}
      }
     }
     frame=requestAnimationFrame(tick);
    }catch(e){stop();button.title='Détection interrompue ; tactile disponible';onState('error')}
   }frame=requestAnimationFrame(tick);
  }catch(e){if(id===generation){remember(false);stop();button.title='Suivi indisponible : '+e.message;button.textContent='◎ Réessayer visage';onState('error')}}
 }
 const preference='blacklace-face-enabled';
 const remember=value=>{if(!autoResume)return;try{sessionStorage.setItem(preference,value?'1':'0')}catch{}};
 const toggle=()=>{remember(!(running||pending));void start()};
 button.addEventListener('click',toggle);
 const visibility=async()=>{
  if(document.hidden){stop();return;}
  if(!autoResume||sessionStorage.getItem(preference)!=='1'||running||pending||reduced.matches)return;
  // Only resume a grant we can verify. Leave unsupported browsers on touch until asked.
  const ticket=generation;
  try {
   const permission=await navigator.permissions.query({name:'camera'});
   if(permission.state==='granted'&&ticket===generation&&!document.hidden)void start();
  } catch { /* explicit camera button stays available */ }
 };
 const motion=()=>{if(reduced.matches)stop()};
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pagehide',stop);
 reduced.addEventListener('change',motion);
 return {start(){if(!running&&!pending){remember(true);return start()}},stop,destroy(){stop();button.removeEventListener('click',toggle);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',stop);reduced.removeEventListener('change',motion)},recenter(){neutral=undefined;x=y=roll=0;onMove(0,0,0)},get active(){return running&&seen>0&&performance.now()-seen<900}};
}
