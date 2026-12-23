import { useEffect, useRef } from "react";
export default function GameTerminal(){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    let alive=true, instance:{destroy():void}|undefined;
    const url=new URL(import.meta.env.BASE_URL+"game-terminal.js",location.origin).href;
    void import(/* @vite-ignore */ url).then(module=>{
      if(alive&&ref.current)instance=module.mountGameTerminal(ref.current,{x:.28,y:.78,height:.32});
    }).catch(console.warn);
    return()=>{alive=false;instance?.destroy()};
  },[]);
  return <div ref={ref} className="rv-game-terminal" data-interacting />;
}
