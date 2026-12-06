import {useEffect,useRef,useState} from "react";
import * as THREE from "three";

export default function EyeAstrolabe(){
 const host=useRef<HTMLDivElement>(null);
 const [failed,setFailed]=useState(false);
 const [resonance,setResonance]=useState(false);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});}catch{setFailed(true);return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,30);
  camera.position.set(0,0,6);
  const group=new THREE.Group();scene.add(group);
  const brass=new THREE.MeshStandardMaterial({color:0xc9a45b,metalness:.65,roughness:.36});
  const blue=new THREE.MeshStandardMaterial({color:0x39c8b7,emissive:0x124b48,roughness:.3});
  const rings=[0,1,2].map((i)=>{
   const ring=new THREE.Mesh(new THREE.TorusGeometry(1-i*.17,.035,12,96),brass);
   ring.rotation.set(i*.65,i*.85,0);group.add(ring);return ring;
  });
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.25,1),blue);group.add(core);
  scene.add(new THREE.HemisphereLight(0xffe6ba,0x334a60,2));
  const light=new THREE.DirectionalLight(0xfff1d0,3);light.position.set(2,3,4);scene.add(light);
  let dragging=false,lastX=0,lastY=0,frame=0,aligned=false;
  const checkAlignment=()=>{const angle=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));const match=Math.abs(angle(group.rotation.y-Math.PI/2))<.22 && Math.abs(angle(group.rotation.x-Math.PI/4))<.22;if(match&&!aligned){aligned=true;setResonance(true);blue.emissive.setHex(0x39c8b7);window.dispatchEvent(new CustomEvent("blacklace:artifact-resonance",{detail:{artifact:"eye-astrolabe",place:"rotas",observation:"Les anneaux émettent une lueur turquoise."}}));}};
  const canvas=renderer.domElement;
  canvas.style.touchAction="none";canvas.style.cursor="grab";
  canvas.tabIndex=0;canvas.setAttribute("aria-label","Astrolabe : faire glisser ou utiliser les flèches pour orienter les anneaux");
  const down=(e:PointerEvent)=>{e.stopPropagation();dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);};
  const move=(e:PointerEvent)=>{if(!dragging)return;e.stopPropagation();group.rotation.y+=(e.clientX-lastX)*.012;group.rotation.x+=(e.clientY-lastY)*.012;lastX=e.clientX;lastY=e.clientY;checkAlignment();};
  const up=(e:PointerEvent)=>{e.stopPropagation();dragging=false;};
  const key=(e:KeyboardEvent)=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();e.stopPropagation();group.rotation.y+=(e.key==="ArrowRight"? .15:e.key==="ArrowLeft"?-.15:0);group.rotation.x+=(e.key==="ArrowDown"? .15:e.key==="ArrowUp"?-.15:0);checkAlignment();};
  canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointermove",move);canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",up);canvas.addEventListener("keydown",key);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick=()=>{if(!calm&&!dragging)rings[1].rotation.z+=.003;renderer.render(scene,camera);frame=requestAnimationFrame(tick);};tick();
  return()=>{cancelAnimationFrame(frame);observer.disconnect();rings.forEach(r=>r.geometry.dispose());core.geometry.dispose();brass.dispose();blue.dispose();renderer.dispose();canvas.remove();};
 },[]);
 return <div ref={host} className="rv-eye-astrolabe" onClick={e=>e.stopPropagation()}>{resonance&&<span className="rv-eye-resonance" role="status">Une fréquence inconnue traverse les anneaux…</span>}{failed&&<span>Astrolabe indisponible sur cet appareil.</span>}</div>;
}
