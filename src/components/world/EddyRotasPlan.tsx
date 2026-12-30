import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useEffect, useRef, useState } from "react";
import { EDITOR_LOCATIONS } from "@/blacklace/eddy-locations";

import { type RotasPlan } from "@/blacklace/eddy-rotas-plan";
export const INITIAL_ROTAS:RotasPlan={nodes:[{id:"rotas",label:"Place de Rotas",x:50,z:50}],edges:[]};
const empty=INITIAL_ROTAS;
export default function EddyRotasPlan({value=empty,onChange,expanded,onExpand}:{value?:RotasPlan;onChange:(p:RotasPlan)=>void;expanded:boolean;onExpand:()=>void}) {
  const host=useRef<HTMLDivElement>(null);
  const live=useRef(value);live.current=value;
  const change=useRef(onChange);change.current=onChange;
  const refresh=useRef<()=>void>(()=>{});
  const setView=useRef<(orbit:boolean)=>void>(()=>{});
  const zoomBy=useRef<(factor:number)=>void>(()=>{});
  const pick=useRef<(x:number,y:number)=>{x:number;z:number}|null>(()=>null);
  const [status,setStatus]=useState("Chargement de Rotas en 3D…");
  const [ready,setReady]=useState(false);
  const [orbit,setOrbit]=useState(false);
  const orbitRef=useRef(false);orbitRef.current=orbit;
  const [mode,setMode]=useState<"move"|"link">("move");
  const [placing,setPlacing]=useState<string|null>(null);
  const [selected,setSelected]=useState<string|null>(null);
  const [pending,setPending]=useState<string|null>(null);
  const [search,setSearch]=useState("");
  const [allLocations,setAllLocations]=useState(false);
  const [allLabels,setAllLabels]=useState(false);
  const [inventoryOpen,setInventoryOpen]=useState(false);
  const [labels,setLabels]=useState<{id:string;left:number;top:number}[]>([]);
  const dragging=useRef<string|null>(null);
  useEffect(()=>{
    const el=host.current;if(!el)return;
    let disposed=false, renderer:THREE.WebGLRenderer;
    try {renderer=new THREE.WebGLRenderer({antialias:true});} catch {setStatus("La 3D WebGL est indisponible sur cet appareil.");return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    el.prepend(renderer.domElement);
    const scene=new THREE.Scene();scene.background=new THREE.Color("#18333c");
    const camera=new THREE.PerspectiveCamera(42,1,0.01,100000);
    const controls=new OrbitControls(camera,renderer.domElement);
    controls.enableRotate=false;controls.enableDamping=false;controls.zoomToCursor=true;controls.zoomSpeed=1.35;
    scene.add(new THREE.HemisphereLight(0xffefd7,0x899fb8,2.1));
    const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(12,30,18);scene.add(sun);
    const lines=new THREE.Group();scene.add(lines);
    const ray=new THREE.Raycaster();
    let model:THREE.Object3D|null=null, bounds:THREE.Box3|null=null, unit=1;
    const surface=(x:number,z:number)=>{
      if(!model||!bounds)return new THREE.Vector3();
      const p=new THREE.Vector3(THREE.MathUtils.lerp(bounds.min.x,bounds.max.x,x/100),bounds.max.y+unit*10,THREE.MathUtils.lerp(bounds.min.z,bounds.max.z,z/100));
      ray.set(p,new THREE.Vector3(0,-1,0));
      const hit=ray.intersectObject(model,true)[0];
      p.y=(hit?.point.y ?? bounds.min.y)+unit*0.18;
      return p;
    };
    const draw=()=>{
      if(disposed||!model||!bounds)return;
      const rect=el.getBoundingClientRect();
      camera.updateMatrixWorld();
      const points=live.current.nodes.map(n=>{const p=surface(n.x,n.z).project(camera);return {id:n.id,left:(p.x+1)*rect.width/2,top:(1-p.y)*rect.height/2};});
      setLabels(points);
      renderer.render(scene,camera);
    };
    const rebuild=()=>{
      for(const child of [...lines.children]){lines.remove(child);if(child instanceof THREE.Line){child.geometry.dispose();(child.material as THREE.Material).dispose();}}
      if(model) for(const e of live.current.edges){
        const a=live.current.nodes.find(n=>n.id===e.from),b=live.current.nodes.find(n=>n.id===e.to);if(!a||!b)continue;
        const pts=Array.from({length:25},(_,i)=>surface(a.x+(b.x-a.x)*i/24,a.z+(b.z-a.z)*i/24));
        lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffcd74,depthTest:false})));
      }
      draw();
    };
    refresh.current=rebuild;
    pick.current=(x,y)=>{
      if(!model||!bounds)return null;
      const r=renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1),camera);
      const hit=ray.intersectObject(model,true)[0];if(!hit)return null;
      const pct=(v:number,min:number,max:number)=>Math.max(0,Math.min(100,(v-min)/(max-min||1)*100));
      return {x:pct(hit.point.x,bounds.min.x,bounds.max.x),z:pct(hit.point.z,bounds.min.z,bounds.max.z)};
    };
    const resize=()=>{const r=el.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();draw();};
    const observer=new ResizeObserver(resize);observer.observe(el);
    controls.addEventListener("change",draw);
    const base=import.meta.env.BASE_URL;
    void (async()=>{
      try {
        const receiptRes=await fetch(base+"metaverse/delivered/rotas.json");if(!receiptRes.ok)throw Error();
        const receipt=await receiptRes.json();if(receipt.asset!=="rotas.glb")throw Error();
        const response=await fetch(base+"metaverse/delivered/rotas.glb");if(!response.ok)throw Error();
        const bytes=await response.arrayBuffer();
        const gltf=await new GLTFLoader().parseAsync(bytes,"");
        if(disposed)return;
        model=gltf.scene;scene.add(model);bounds=new THREE.Box3().setFromObject(model);
        const size=bounds.getSize(new THREE.Vector3()), center=bounds.getCenter(new THREE.Vector3());
        unit=Math.max(size.x,size.z)/48||1;
        controls.target.copy(center);camera.position.set(center.x, bounds.max.y+Math.max(size.x,size.z)*1.5,center.z+unit*0.001);
        camera.near=unit*0.01;camera.far=Math.max(size.x,size.z)*30;camera.updateProjectionMatrix();
        controls.minDistance=unit*.4;controls.maxDistance=Math.max(size.x,size.z)*6;
        zoomBy.current=(factor)=>{const offset=camera.position.clone().sub(controls.target),distance=offset.length();if(!distance)return;offset.setLength(THREE.MathUtils.clamp(distance/factor,controls.minDistance,controls.maxDistance));camera.position.copy(controls.target).add(offset);controls.update();draw();};
        setView.current=(angled)=>{controls.enableRotate=angled;controls.target.copy(center);const span=Math.max(size.x,size.z);camera.position.set(center.x+(angled?span*0.55:0),bounds!.max.y+span*(angled?0.65:1.5),center.z+(angled?span*0.9:unit*0.001));controls.update();draw();};
        setView.current(orbitRef.current);resize();rebuild();setReady(true);setStatus("Modèle 3D de la place de Rotas");
      } catch {if(!disposed)setStatus("Impossible de charger le modèle 3D de Rotas.");}
    })();
    return ()=>{disposed=true;observer.disconnect();controls.dispose();renderer.dispose();renderer.domElement.remove();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});refresh.current=()=>{};pick.current=()=>null;zoomBy.current=()=>{};setView.current=()=>{};};
  },[]);
  useEffect(()=>{refresh.current();},[value]);
  useEffect(()=>{setView.current(orbit);},[orbit]);
  const available=EDITOR_LOCATIONS.filter(n=>!value.nodes.some(v=>v.id===n.id));
  const localIds=new Set(["rotas","arepo-inn","basse-cloche","haute-cloche","boot-fee-belette","max-left-terrace","petit-port-rotas","petit-port-descente","petit-port-terrasse","rotas-belvedere","porsa-crossroads","port-guerite-mj","porsa-quai"]);
  const localAvailable=available.filter(n=>n.parent==="rotas"||n.id.startsWith("rotas-street-")||localIds.has(n.id));
  const shown=allLocations?available:localAvailable;
  function choose(id:string) {
    setSelected(id);
    if(mode!=="link")return;
    if(!pending){setPending(id);return;}
    if(pending!==id&&!value.edges.some(e=>(e.from===pending&&e.to===id)||(e.to===pending&&e.from===id)))onChange({...value,edges:[...value.edges,{from:pending,to:id}]});
    setPending(null);
  }
  function place(e:React.PointerEvent) {
    if(!placing)return;
    const p=pick.current(e.clientX,e.clientY),n=available.find(v=>v.id===placing);
    if(!p||!n)return;
    onChange({...value,nodes:[...value.nodes,{id:n.id,label:n.label,...p}]});setSelected(n.id);setPlacing(null);
  }
  const node=value.nodes.find(n=>n.id===selected);
  return <section className="eddy-rotas">
    <div className="eddy-map-header">
      <strong>Plan de Rotas · {localAvailable.length} étapes de Rotas à placer</strong>
      <button aria-pressed={!orbit} onClick={()=>setOrbit(false)}>Vue en plan</button>
      <button aria-pressed={orbit} onClick={()=>setOrbit(true)}>Tourner en 3D</button>
      <button aria-pressed={mode==="move"} onClick={()=>{setMode("move");setPending(null);}}>Déplacer</button>
      <button aria-pressed={mode==="link"} onClick={()=>{setMode("link");setPending(null);setPlacing(null);}}>Relier</button>
      <button aria-label="Zoom arrière Rotas" disabled={!ready} onClick={()=>zoomBy.current(1/1.5)}>−</button>
      <button aria-label="Zoom avant Rotas" disabled={!ready} onClick={()=>zoomBy.current(1.5)}>+</button>
      <button aria-label="Réinitialiser le zoom Rotas" disabled={!ready} onClick={()=>setView.current(orbit)}>100 %</button>
      <button aria-pressed={allLabels} onClick={()=>setAllLabels(v=>!v)}>Noms</button>
      {expanded&&<button aria-expanded={inventoryOpen} onClick={()=>setInventoryOpen(v=>!v)}>Étapes</button>}
      <button onClick={()=>{setInventoryOpen(false);onExpand();}}>{expanded?"Quitter le plein écran":"Agrandir la carte"}</button>
    </div>
    <p>{status} · {value.nodes.length} repères · {value.edges.length} raccords. Les fils indiquent les raccords proposés.</p>
    {placing&&<p role="status">Place « {available.find(n=>n.id===placing)?.label} » sur le modèle. <button onClick={()=>setPlacing(null)}>Annuler</button></p>}
    <div ref={host} className="eddy-rotas-map" onPointerDown={place}
      onPointerMove={e=>{if(!dragging.current)return;const p=pick.current(e.clientX,e.clientY);if(p)onChange({...live.current,nodes:live.current.nodes.map(n=>n.id===dragging.current?{...n,...p}:n)});}}
      onPointerUp={()=>{dragging.current=null;}} onPointerCancel={()=>{dragging.current=null;}}>
      {labels.map(l=>{const n=value.nodes.find(v=>v.id===l.id);return n&&<button key={l.id} aria-label={n.label} title={n.label} className={"eddy-rotas-point"+(selected===l.id||pending===l.id?" eddy-point-selected":"")+(allLabels?" eddy-show-name":"")} style={{left:l.left,top:l.top}} onPointerDown={e=>{if(e.button!==0)return;e.stopPropagation();if(placing){place(e);return;}choose(l.id);if(mode==="move"){dragging.current=l.id;e.currentTarget.setPointerCapture(e.pointerId);}}} onClick={e=>{if(e.detail===0)choose(l.id);}}><span className="eddy-rotas-dot"/><span className="eddy-rotas-name">{n.label}</span></button>;})}
    </div>
    {node&&<p className="eddy-rotas-selection"><strong>{node.label}</strong> · {node.x.toFixed(1)} / {node.z.toFixed(1)}
      <button onClick={()=>onChange({...value,nodes:value.nodes.filter(n=>n.id!==node.id),edges:value.edges.filter(e=>e.from!==node.id&&e.to!==node.id)})}>Retirer</button>
      {value.edges.filter(e=>e.from===node.id||e.to===node.id).map(e=><button key={e.from+e.to} onClick={()=>onChange({...value,edges:value.edges.filter(v=>v!==e)})}>Retirer le raccord avec {value.nodes.find(n=>n.id===(e.from===node.id?e.to:e.from))?.label}</button>)}</p>}
    <div className={"eddy-rotas-inventory"+(inventoryOpen?" eddy-rotas-inventory-open":"")}><h2>Étapes à placer sur Rotas</h2>
    <p>Choisis les étapes qui se trouvent dans ce secteur. Les coordonnées restent propres au modèle de Rotas.</p>
    <label><input type="checkbox" checked={allLocations} onChange={e=>setAllLocations(e.target.checked)}/> Afficher tout le catalogue de l’île</label>
    <input aria-label="Rechercher une étape" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rue, auberge, terrasse…"/>
    <div className="eddy-inventory-list">{shown.filter(n=>n.label.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr"))).map(n=><button key={n.id} disabled={!ready} aria-pressed={placing===n.id} onClick={()=>{setPlacing(n.id);setMode("move");setPending(null);setInventoryOpen(false);if(!expanded)host.current?.scrollIntoView({block:"center"});}}>{n.label}</button>)}</div></div>
  </section>;
}

