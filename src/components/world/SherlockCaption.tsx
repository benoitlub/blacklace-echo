import {useEffect,useState} from "react";
import ConversationBubbles, {type BubbleTurn} from "./ConversationBubbles";
type Turn=BubbleTurn & {cycle:number};
export default function SherlockCaption({place}:{place:"rotas"|"max"}){
 const [turns,setTurns]=useState<Turn[]>([]);
 useEffect(()=>{
  setTurns([]);
  const url=import.meta.env.VITE_SHERLOCK_PUBLIC_FEED_URL;
  if(!url)return;
  let alive=true,ready=false,busy=false;
  const seen=new Set<string>(),abort=new AbortController();
  const refresh=async()=>{
   if(busy||document.hidden)return;
   busy=true;
   try{
    const res=await fetch(url,{cache:"no-store",credentials:"omit",signal:abort.signal});
    if(!res.ok)return;
    const data=await res.json();
    if(!alive||!Array.isArray(data.entries)||!Array.isArray(data.dialogues))return;
    const items:Turn[]=data.dialogues.filter((d:Turn)=>d&&d.place===place&&typeof d.id==="string"&&Number.isSafeInteger(d.cycle)&&d.cycle>=1&&typeof d.speaker==="string"&&d.speaker.length<=80&&typeof d.text==="string"&&d.text.trim()&&d.text.length<=600).slice(-24);
    const fresh=items.filter(item=>!seen.has(item.id));
    fresh.forEach(item=>seen.add(item.id));
    if(ready&&fresh.length)setTurns(old=>[...old,...fresh].slice(-24));
    ready=true;
   }catch{/* No invented dialogue when the feed is unavailable. */}
   finally{busy=false;}
  };
  void refresh();
  const timer=setInterval(refresh,15000);
  document.addEventListener("visibilitychange",refresh);
  return()=>{alive=false;abort.abort();clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
 },[place]);
 return <><link rel="stylesheet" href={import.meta.env.BASE_URL+"sherlock-caption.css?v=portrait-fit-1"}/>{turns.length>0&&<ConversationBubbles key={place} place={place} turns={turns} passive/>}</>;
}
