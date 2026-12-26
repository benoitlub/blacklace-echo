import { useEffect, useRef } from "react";
export default function RbsStation({night}:{night:boolean}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
   let active=true, instance:{destroy():void}|undefined;
   void import(/* @vite-ignore */ new URL(import.meta.env.BASE_URL+"rbs-station.js?v=ground-anchor-1",location.origin).href).then(module=>{
     if(active&&ref.current)instance=module.mountRbsStation(ref.current,{site:"rotas",night,x:.58,y:.67,height:.115});
   }).catch(console.warn);
   return()=>{active=false;instance?.destroy()};
 },[night]);
 // Share the shop image’s exact overscan and camera transform, not just its parent pan.
 return <div className="rv-rbs-plane"><div ref={ref}/></div>;
}
