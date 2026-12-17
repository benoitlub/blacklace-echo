import {useEffect,useRef,useState} from "react";
export default function VisitorDialogue({character,place}:{character:string;place:string}){
 const host=useRef<HTMLDivElement>(null),[reply,setReply]=useState("");
 useEffect(()=>{
  let alive=true;let control:{destroy():void}|undefined;
  const url=new URL(import.meta.env.BASE_URL+"visitor-dialogue.js?v=inline-npc-1",location.origin).href;
  setReply("");
  void import(/* @vite-ignore */ url).then(module=>{
   if(alive&&host.current)control=module.mountVisitorDialogue(host.current,{character:()=>character,place:()=>place,onReply:setReply,endpoint:"https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/visitor-dialogue"});
  }).catch(()=>{if(alive)setReply("Le dialogue libre est indisponible.");});
  return()=>{alive=false;control?.destroy();};
 },[character,place]);
 return <div className="bl-dialogue-composer"><p className="bl-dialogue-response" aria-live="polite">{reply}</p><div ref={host}/></div>;
}
