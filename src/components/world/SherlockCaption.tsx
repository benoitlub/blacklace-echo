import {useEffect,useState} from "react";
type Turn={id:string;cycle:number;place:string;speaker:string;text:string};
export default function SherlockCaption({place}:{place:"rotas"|"max"}){
 const [turn,setTurn]=useState<Turn|null>(null);
 useEffect(()=>{const url=import.meta.env.VITE_SHERLOCK_PUBLIC_FEED_URL;if(!url)return;let alive=true,ready=false,busy=false,playing=false;let hide:ReturnType<typeof setTimeout>;const seen=new Set<string>(),queue:Turn[]=[];const abort=new AbortController();
 const play=()=>{if(!alive||playing||!queue.length)return;playing=true;const item=queue.shift()!;setTurn(item);hide=setTimeout(()=>{playing=false;setTurn(null);play()},Math.max(4200,Math.min(11000,item.text.length*75)));};
 const refresh=async()=>{if(busy||document.hidden)return;busy=true;try{const res=await fetch(url,{cache:"no-store",credentials:"omit",signal:abort.signal});if(!res.ok)return;const data=await res.json();if(!alive||!Array.isArray(data.entries)||!Array.isArray(data.dialogues))return;const items:Turn[]=data.dialogues.filter((d:Turn)=>d&&d.place===place&&typeof d.id==="string"&&Number.isSafeInteger(d.cycle)&&d.cycle>=1&&typeof d.speaker==="string"&&d.speaker.length<=80&&typeof d.text==="string"&&d.text.trim()&&d.text.length<=600).slice(-24);for(const item of items){if(seen.has(item.id))continue;seen.add(item.id);if(ready)queue.push(item);}ready=true;play();}catch{}finally{busy=false;}};
 void refresh();const timer=setInterval(refresh,15000);document.addEventListener("visibilitychange",refresh);return()=>{alive=false;abort.abort();clearInterval(timer);clearTimeout(hide);document.removeEventListener("visibilitychange",refresh);};},[place]);
 return <><link rel="stylesheet" href={import.meta.env.BASE_URL+"sherlock-caption.css?v=portrait-fit-1"}/><section data-live-dialogue-box hidden={!turn} aria-live="polite"><h2 data-live-speaker>{turn?.speaker.replace(/-/g," ").toUpperCase()}</h2><p data-live-dialogue>{turn?.text}</p></section></>;
}
