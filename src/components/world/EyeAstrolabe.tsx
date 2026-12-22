import {useEffect,useRef,useState} from "react";
import * as THREE from "three";

// The painted hall already contains the plinth and the underlying armillary sculpture.
// This renderer replaces the old floating overlay, without moving or redrawing the hall.
type Props={onReveal?:()=>void,revealed?:boolean};
const START=[2,-3,4] as const;
const STEP=Math.PI/6;
const CLUE="Les trois regards se sont alignés : la vision montre un hall ouvert sur le ciel, sans coupole. Ce n'est pas une preuve de son passé.";
export default function EyeAstrolabe({onReveal,revealed=false}:Props){
 const host=useRef<HTMLDivElement>(null),onRevealRef=useRef(onReveal);
 onRevealRef.current=onReveal;
 const [failed,setFailed]=useState(false);
 const [active,setActive]=useState(0);
 const [aligned,setAligned]=useState(revealed);
 const [hint,setHint]=useState("Trois marques. Un seul regard. Faites coïncider les marques en haut des anneaux.");
 useEffect(()=>{if(revealed)setAligned(true);},[revealed]);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});}catch{setFailed(true);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  el.prepend(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,20);
  camera.position.set(0,0,5.2);
  const group=new THREE.Group();scene.add(group);
  const brass=new THREE.MeshStandardMaterial({color:0xd9ac5d,metalness:.65,roughness:.36});
  const gold=new THREE.MeshStandardMaterial({color:0xf7dda0,metalness:.45,roughness:.22,emissive:0x28200c});
  const blue=new THREE.MeshStandardMaterial({color:0x1d8f8c,metalness:.18,roughness:.35,emissive:0x123d44});
  const base=new THREE.Mesh(new THREE.CircleGeometry(1.02,80),new THREE.MeshBasicMaterial({color:0x153d40,transparent:true,opacity:.93}));
  base.position.z=-.12;group.add(base);
  const frame=new THREE.Mesh(new THREE.TorusGeometry(1.015,.042,12,100),brass);group.add(frame);
  const rings=START.map((turns,i)=>{
   const pivot=new THREE.Group();const radius=.84-i*.22;
   const band=new THREE.Mesh(new THREE.TorusGeometry(radius,.032,12,96),brass);
   const marker=new THREE.Mesh(new THREE.SphereGeometry(.068,14,10),gold);
   marker.position.set(0,radius,.06);
   pivot.add(band,marker);pivot.rotation.z=revealed?0:turns*STEP;group.add(pivot);return pivot;
  });
  const iris=new THREE.Mesh(new THREE.IcosahedronGeometry(.18,2),blue);iris.position.z=.09;group.add(iris);
  scene.add(new THREE.HemisphereLight(0xffe6bc,0x275360,2));
  const light=new THREE.DirectionalLight(0xfff1d0,2.4);light.position.set(-2,3,5);scene.add(light);
  const angles=START.map(n=>revealed?0:n*STEP);
  const normalized=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
  let chosen=0,dragging=false,prevX=0,frameId=0,done=revealed,dead=false;\n  if(revealed)iris.material=gold;
  const canvas=renderer.domElement;
  canvas.tabIndex=0;
  canvas.setAttribute("role","img");
  canvas.setAttribute("aria-label","Astrolabe des trois regards : flèches gauche droite pour tourner, haut bas pour choisir l’anneau");
  canvas.style.touchAction="none";
  const paint=()=>renderer.render(scene,camera);
  const choose=(n:number)=>{chosen=(n+3)%3;setActive(chosen);};
  const rotate=(delta:number)=>{
   if(done)return;
   angles[chosen]+=delta;
   rings[chosen].rotation.z=angles[chosen];
   paint();
   if(angles.every(a=>Math.abs(normalized(a))<.12)){
    done=true;iris.material=gold;setAligned(true);setHint(CLUE);
    onRevealRef.current?.();
    window.dispatchEvent(new CustomEvent("blacklace:artifact-resonance",{
     detail:{artifact:"eye-three-gazes",place:"eye-interior",observation:CLUE}
    }));
   }
  };
  const down=(e:PointerEvent)=>{if(e.button!==0)return;e.stopPropagation();dragging=true;prevX=e.clientX;canvas.setPointerCapture(e.pointerId);canvas.focus();};
  const move=(e:PointerEvent)=>{if(!dragging)return;e.stopPropagation();rotate((e.clientX-prevX)*.013);prevX=e.clientX;};
  const up=(e:PointerEvent)=>{e.stopPropagation();dragging=false;};
  const key=(e:KeyboardEvent)=>{
   const keys=["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","a","A","d","D"];
   if(!keys.includes(e.key))return;e.preventDefault();e.stopPropagation();
   if(e.key==="ArrowUp")choose(chosen-1);
   else if(e.key==="ArrowDown")choose(chosen+1);
   else rotate(["ArrowRight","d","D"].includes(e.key)?STEP:-STEP);
  };
  canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointermove",move);
  canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",up);
  canvas.addEventListener("keydown",key);\n  const selectEvent=(e:Event)=>choose((e as CustomEvent<number>).detail);el.addEventListener("eye:select",selectEvent);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();paint();};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animate=()=>{if(dead)return;if(!calm&&!dragging&&!done){iris.rotation.y+=.004;paint();}frameId=requestAnimationFrame(animate);};
  if(!calm)animate();
  return()=>{dead=true;cancelAnimationFrame(frameId);observer.disconnect();
   canvas.removeEventListener("pointerdown",down);canvas.removeEventListener("pointermove",move);
   canvas.removeEventListener("pointerup",up);canvas.removeEventListener("pointercancel",up);
   canvas.removeEventListener("keydown",key);el.removeEventListener("eye:select",selectEvent);
   scene.traverse(obj=>{if(obj instanceof THREE.Mesh)obj.geometry.dispose();});
   brass.dispose();gold.dispose();blue.dispose();(base.material as THREE.Material).dispose();
   renderer.dispose();canvas.remove();
  };
 },[]);
 return <div ref={host} className="rv-eye-astrolabe" onClick={e=>e.stopPropagation()}>
  <div className="rv-eye-controls" aria-label="Choisir l’anneau à tourner">
   {[0,1,2].map(n=><button type="button" key={n} className={n===active?"is-active":""}
      aria-label={`Choisir l’anneau ${n+1}`} aria-pressed={n===active}
      onClick={e=>{e.stopPropagation();setActive(n);host.current?.querySelector("canvas")?.focus();
       host.current?.dispatchEvent(new CustomEvent("eye:select",{detail:n}));}}>{n+1}</button>)}
  </div>
  <span className="rv-eye-hint" role="status">{failed?"Astrolabe 3D indisponible sur cet appareil.":hint}</span>
  {aligned&&<div className="rv-eye-vision" role="status"><strong>La vision sans coupole</strong><span>Des arcades ouvertes sur les étoiles, à la place du grand dôme. Vestige ou souvenir inventé ?</span></div>}
 </div>;
}
