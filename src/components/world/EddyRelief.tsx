import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { elevation, onIsland, type Plan, type Point } from "@/blacklace/eddy-geometry";

const world = (p: Point) => new THREE.Vector3(p.x-50, elevation(p.x,p.y)*0.55 + 0.6, p.y-50);
type Path = { points: Point[] };
export default function EddyRelief({plan,paths,selected}:{plan:Plan;paths:Path[];selected:string|null}) {
  const host=useRef<HTMLDivElement>(null);
  const sceneRef=useRef<THREE.Scene|null>(null);
  const overlayRef=useRef<THREE.Group|null>(null);
  const renderRef=useRef<(()=>void)|null>(null);
  const [unavailable,setUnavailable]=useState(false);
  useEffect(()=>{
    const el=host.current; if(!el)return;
    let renderer:THREE.WebGLRenderer;
    try {renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}
    catch {setUnavailable(true);return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    el.appendChild(renderer.domElement);
    const scene=new THREE.Scene(); scene.background=new THREE.Color("#102b37");
    sceneRef.current=scene;
    const camera=new THREE.PerspectiveCamera(42,1,0.1,500);
    camera.position.set(82,82,95);
    const controls=new OrbitControls(camera,renderer.domElement);
    controls.target.set(0,6,0);controls.enableDamping=false;controls.maxDistance=230;controls.minDistance=35;controls.maxPolarAngle=Math.PI/2.05;controls.update();
    scene.add(new THREE.AmbientLight(0xffffff,1.8));
    const sun=new THREE.DirectionalLight(0xffe6b5,2.4);sun.position.set(-35,80,30);scene.add(sun);
    const positions:number[]=[], colors:number[]=[];
    for(let y=0;y<100;y+=2)for(let x=0;x<100;x+=2){
      if(!onIsland(x+1,y+1))continue;
      const corners=[{x,y},{x:x+2,y},{x:x+2,y:y+2},{x,y:y+2}];
      for(const i of [0,2,1,0,3,2]){
        const p=corners[i], h=elevation(p.x,p.y);
        positions.push(p.x-50,h*0.55,p.y-50);
        const c=new THREE.Color(h>32?"#93867b":h>19?"#77866c":h>9?"#4c7965":"#386e62");
        colors.push(c.r,c.g,c.b);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide});
    scene.add(new THREE.Mesh(geo,material));
    const seaGeo=new THREE.PlaneGeometry(200,200);
    const seaMat=new THREE.MeshStandardMaterial({color:"#174454",roughness:0.8});
    const sea=new THREE.Mesh(seaGeo,seaMat);sea.rotation.x=-Math.PI/2;sea.position.y=-0.2;scene.add(sea);
    const overlay=new THREE.Group();scene.add(overlay);overlayRef.current=overlay;
    const render=()=>renderer.render(scene,camera);renderRef.current=render;
    controls.addEventListener("change",render);
    const resize=()=>{const w=el.clientWidth||480,h=el.clientHeight||340;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render();};
    const observer=new ResizeObserver(resize);observer.observe(el);resize();
    return ()=>{observer.disconnect();controls.removeEventListener("change",render);controls.dispose();
      disposeGroup(overlay);geo.dispose();material.dispose();seaGeo.dispose();seaMat.dispose();renderer.dispose();
      renderer.domElement.remove();sceneRef.current=null;overlayRef.current=null;renderRef.current=null;};
  },[]);
  useEffect(()=>{
    const group=overlayRef.current;if(!group)return;
    disposeGroup(group);
    for(const path of paths){
      if(path.points.length<2)continue;
      const geometry=new THREE.BufferGeometry().setFromPoints(path.points.map(world));
      group.add(new THREE.Line(geometry,new THREE.LineBasicMaterial({color:"#ffce78"})));
    }
    for(const n of plan.nodes){
      const mesh=new THREE.Mesh(new THREE.SphereGeometry(0.9,12,8),new THREE.MeshBasicMaterial({color:n.id===selected?"#ffffff":"#ffdf91"}));
      mesh.position.copy(world(n));mesh.position.y+=0.7;group.add(mesh);
    }
    renderRef.current?.();
  },[plan,paths,selected,unavailable]);
  return <div ref={host} className="eddy-relief" aria-label="Vue 3D du relief, rotation et zoom à la souris ou au toucher">
    {unavailable && <p>WebGL indisponible sur cet appareil.</p>}
  </div>;
}
function disposeGroup(group:THREE.Group) {
  group.traverse(o=>{
    if(o instanceof THREE.Mesh || o instanceof THREE.Line){
      o.geometry.dispose();
      const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());
    }
  });group.clear();
}
