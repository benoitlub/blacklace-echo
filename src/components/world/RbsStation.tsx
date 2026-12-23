import { useEffect, useRef } from "react";
export default function RbsStation({night}:{night:boolean}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
   let active=true, instance:{destroy():void}|undefined;
   void import(/* @vite-ignore */ new URL(import.meta.env.BASE_URL+"rbs-station.js",location.origin).href).then(module=>{
     if(active&&ref.current)instance=module.mountRbsStation(ref.current,{site:"rotas",night,x:.66,y:.61,height:.15});
   }).catch(console.warn);
   return()=>{active=false;instance?.destroy()};
 },[night]);
 return <div ref={ref} data-interacting />;
}
