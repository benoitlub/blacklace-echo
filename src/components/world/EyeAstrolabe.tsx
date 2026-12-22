import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Props={onReveal?:()=>void,revealed?:boolean};
const START=[2,-3,4], STEP=Math.PI/6;
const aligned=(angles:number[])=>angles.every(n=>((n%12)+12)%12===0);
const clue="Les trois regards se sont alignés. Une vision présente le hall sans sa coupole ; son origine reste inconnue.";
export default function EyeAstrolabe({onReveal,revealed=false}:Props){
 const [angles,setAngles]=useState<number[]>(()=>revealed?[0,0,0]:[...START]);
 const [active,setActive]=useState(0),[fallback,setFallback]=useState(false);
 const turns=useRef(angles), chosen=useRef(0), done=useRef(revealed), change=useRef(onReveal);
 change.current=onReveal;
 const host=useRef<HTMLDivElement>(null), view=useRef<HTMLDivElement>(null);
 const rig=useRef<{rings:THREE.Group[],paint:()=>void,iris:THREE.Mesh,light:THREE.Material}|null>(null);
 const drag=useRef<{id:number,x:number}|null>(null);
 function choose(n:number){chosen.current=(n+3)%3;setActive(chosen.current);}
 function rotate(delta:number){
  if(done.current)return;
  const next=turns.current.map((angle,i)=>i===chosen.current?angle+delta:angle);
  const solved=aligned(next); turns.current=solved?[0,0,0]:next; setAngles([...turns.current]);
  if(solved){done.current=true;change.current?.();
   window.dispatchEvent(new CustomEvent("blacklace:artifact-resonance",{detail:{artifact:"eye-three-gazes",place:"eye-interior",observation:clue}}));}
 }
 useEffect(()=>{
  if(!host.current)return;const node=host.current;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});}catch{setFallback(true);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));node.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,20);camera.position.set(0,0,4.7);
  const group=new THREE.Group();scene.add(group);
  const brass=new THREE.MeshStandardMaterial({color:0xd9ac5d,metalness:.65,roughness:.36});
  const gold=new THREE.MeshStandardMaterial({color:0xf7dda0,metalness:.45,roughness:.22,emissive:0x28200c});
  const blue=new THREE.MeshStandardMaterial({color:0x1d8f8c,emissive:0x123d44,roughness:.35});
  const dark=new THREE.MeshBasicMaterial({color:0x153d40,transparent:true,opacity:.93});
  const base=new THREE.Mesh(new THREE.CircleGeometry(1.02,80),dark);base.position.z=-.12;group.add(base);
  group.add(new THREE.Mesh(new THREE.TorusGeometry(1.015,.042,12,100),brass));
  const rings=START.map((_,i)=>{const radius=.84-i*.22,pivot=new THREE.Group();
   const band=new THREE.Mesh(new THREE.TorusGeometry(radius,.032,12,96),brass);
   const dot=new THREE.Mesh(new THREE.SphereGeometry(.068,14,10),gold);dot.position.set(0,radius,.06);
   pivot.add(band,dot);pivot.rotation.z=turns.current[i]*STEP;group.add(pivot);return pivot;});
  const iris=new THREE.Mesh(new THREE.IcosahedronGeometry(.18,2),done.current?gold:blue);iris.position.z=.09;group.add(iris);
  scene.add(new THREE.HemisphereLight(0xffe6bc,0x275360,2));const lamp=new THREE.DirectionalLight(0xfff1d0,2.4);lamp.position.set(-2,3,5);scene.add(lamp);
  const paint=()=>renderer.render(scene,camera);
  const resize=()=>{const w=node.clientWidth,h=node.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();paint();};
  rig.current={rings,paint,iris,light:gold};const observer=new ResizeObserver(resize);observer.observe(node);resize();
  const loss=(e:Event)=>{e.preventDefault();setFallback(true);};renderer.domElement.addEventListener("webglcontextlost",loss);
  return()=>{rig.current=null;observer.disconnect();renderer.domElement.removeEventListener("webglcontextlost",loss);
   scene.traverse(obj=>{if(obj instanceof THREE.Mesh)obj.geometry.dispose();});[brass,gold,blue,dark].forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();};
 },[]);
 useEffect(()=>{const r=rig.current;if(!r||fallback)return;r.rings.forEach((p,i)=>{p.rotation.z=angles[i]*STEP;});if(aligned(angles))r.iris.material=r.light;r.paint();},[angles,fallback]);
 const solved=aligned(angles);
 return <div className="rv-eye-astrolabe rv-three-gazes" onClick={e=>e.stopPropagation()}>
  <div className="rv-eye-dial" ref={view} tabIndex={0} role="group" aria-label="Astrolabe des trois regards" onKeyDown={e=>{
    if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","a","A","d","D"].includes(e.key))return;e.preventDefault();e.stopPropagation();
    if(e.key==="ArrowUp")choose(chosen.current-1);else if(e.key==="ArrowDown")choose(chosen.current+1);else rotate(["ArrowRight","d","D"].includes(e.key)?1:-1);
   }} onPointerDown={e=>{if(e.button!==0)return;e.stopPropagation();view.current?.focus();drag.current={id:e.pointerId,x:e.clientX};e.currentTarget.setPointerCapture(e.pointerId);}}
   onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;e.stopPropagation();const step=Math.trunc((e.clientX-d.x)/25);if(step){rotate(step);d.x+=step*25;}}}
   onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
   <div ref={host} className="rv-eye-webgl" hidden={fallback} aria-hidden="true"/>
   {fallback&&<svg viewBox="0 0 200 200" role="img" aria-label="Trois anneaux de secours"><circle cx="100" cy="100" r="95" fill="#153d40" stroke="#d9ac5d" strokeWidth="4"/>
    {angles.map((a,i)=>{const r=78-i*20;return <g key={i} transform={`rotate(${-a*30} 100 100)`}><circle cx="100" cy="100" r={r} fill="none" stroke={active===i?"#f7dda0":"#d9ac5d"} strokeWidth="3"/><circle cx="100" cy={100-r} r="6" fill="#f7dda0"/></g>})}<circle cx="100" cy="100" r="15" fill={solved?"#f7dda0":"#2da8a0"}/></svg>}
  </div>
  <div className="rv-eye-controls" aria-label="Choisir l’anneau à tourner">
   {[0,1,2].map(n=><button type="button" key={n} aria-label={`Choisir l’anneau ${n+1}`} aria-pressed={n===active} onClick={()=>choose(n)}>{n+1}</button>)}
  </div>
  <div className="rv-eye-controls"><button type="button" disabled={solved} onClick={()=>rotate(-1)}>Tourner à gauche</button><button type="button" disabled={solved} onClick={()=>rotate(1)}>Tourner à droite</button></div>
  {solved?<div className="rv-eye-vision" role="status"><strong>La vision sans coupole</strong><span>Des arcades ouvertes sur les étoiles, à la place du grand dôme. Vestige ou souvenir inventé ?</span><span>Secret des trois regards consigné ✓</span></div>:<p className="rv-eye-hint" role="status">Trois marques. Un seul regard. Faites coïncider les marques en haut des anneaux.</p>}
 </div>;
}
