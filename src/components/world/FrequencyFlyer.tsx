import {useEffect,useRef,useState} from 'react';

/** React adapter over the same standalone flyer reader used at the port and Birdy. */
export default function FrequencyFlyer(){
 const trigger=useRef<HTMLButtonElement>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  let alive=true,cleanup:(()=>void)|undefined;
  const url=new URL('feuch-frequency-flyers.mjs',new URL(import.meta.env.BASE_URL,location.origin)).href;
  void import(/* @vite-ignore */ url).then(module=>{
   if(!alive||!trigger.current||typeof module.mountFrequencyFlyer!=='function')return;
   cleanup=module.mountFrequencyFlyer(trigger.current,'max');setReady(true);
  }).catch(()=>{});
  return()=>{alive=false;cleanup?.();};
 },[]);
 return <button ref={trigger} type="button" className="bl-frequency-paper" aria-label="Lire le flyer Feuch Frequency" title="Feuch Frequency · Tous les jours" disabled={!ready}>
  <img src={`${import.meta.env.BASE_URL}assets/events/feuch-frequency-flyer.svg`} alt="" draggable={false}/>
 </button>;
}
