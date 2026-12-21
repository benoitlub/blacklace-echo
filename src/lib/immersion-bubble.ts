import * as THREE from 'three';
export type BubbleHotspot={label:string;yaw:number;pitch:number;href:string};
export type BubbleScene={id:string;day:string[];night?:string[];hotspots?:BubbleHotspot[];initialYaw?:number;returnHref:string};
export function validFaces(faces:string[]){return faces.length===6&&faces.every(x=>typeof x==='string'&&x.length>0)&&new Set(faces).size===6;}
export function safeRoute(href:string){return !/^[a-z][a-z0-9+.-]*:|^\/\/|\\/i.test(href)&&href.length>0;}
export async function mountBubble(host:HTMLElement,scene:BubbleScene,night=false){
 const faces=night?scene.night:scene.day;
 if(!faces||!validFaces(faces))throw Error('Six distinct approved faces required');
 const texture=await new THREE.CubeTextureLoader().loadAsync(faces);
 texture.colorSpace=THREE.SRGBColorSpace;
 const world=new THREE.Scene();world.background=texture;
 const camera=new THREE.PerspectiveCamera(70,1,.1,100);
 let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true});}catch(e){texture.dispose();throw e;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 const canvas=renderer.domElement;canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none';canvas.tabIndex=0;canvas.setAttribute('aria-label','Panorama interactif, utilisez les flèches pour regarder');
 host.style.position='relative';host.append(canvas);
 let yaw=scene.initialYaw??0,pitch=0,drag=false,x=0,y=0;
 const clamp=()=>{pitch=Math.max(-85,Math.min(85,pitch));};
 const markers=(scene.hotspots??[]).filter(h=>safeRoute(h.href)).map(h=>{const a=document.createElement('a');a.textContent=h.label;a.href=h.href;a.style.cssText='position:absolute;transform:translate(-50%,-50%);color:white;background:#18251dcc;padding:.5em .8em;border-radius:1em;text-decoration:none';host.append(a);return {h,a};});
 const render=()=>{const p=THREE.MathUtils.degToRad(pitch),t=THREE.MathUtils.degToRad(yaw);camera.lookAt(Math.sin(t)*Math.cos(p),Math.sin(p),-Math.cos(t)*Math.cos(p));camera.updateMatrixWorld();renderer.render(world,camera);for(const {h,a} of markers){const p=THREE.MathUtils.degToRad(h.pitch),t=THREE.MathUtils.degToRad(h.yaw);const v=new THREE.Vector3(Math.sin(t)*Math.cos(p),Math.sin(p),-Math.cos(t)*Math.cos(p));const front=v.dot(camera.getWorldDirection(new THREE.Vector3()))>0;v.project(camera);a.hidden=!front||Math.abs(v.x)>1||Math.abs(v.y)>1;a.style.left=(v.x+1)*50+'%';a.style.top=(1-v.y)*50+'%';}};
 const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);render();};
 const down=(e:PointerEvent)=>{drag=true;x=e.clientX;y=e.clientY;canvas.setPointerCapture(e.pointerId);};
 const move=(e:PointerEvent)=>{if(!drag)return;yaw-=(e.clientX-x)*.18;pitch+=(e.clientY-y)*.18;x=e.clientX;y=e.clientY;clamp();render();};
 const up=()=>{drag=false;};
 const key=(e:KeyboardEvent)=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();yaw+=e.key==='ArrowRight'?5:e.key==='ArrowLeft'?-5:0;pitch+=e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0;clamp();render();};
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('keydown',key);
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 return {setLook(nextYaw:number,nextPitch:number){yaw=nextYaw;pitch=nextPitch;clamp();render();},dispose(){observer.disconnect();canvas.remove();markers.forEach(({a})=>a.remove());texture.dispose();renderer.dispose();}};
}
