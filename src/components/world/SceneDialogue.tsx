import {useEffect,useRef,useState,type ReactNode} from "react";
type Profile={greeting:string;topics:{label:string;reply:(context:SceneContext)=>string}[]};
type SceneContext={hour:number;feuch:number};
type SceneAction={label:string;path?:string;url?:string};
export type SceneResident={actor:string;name:string;activity?:string;occupation?:string|null;encounter?:{activity:string}};
type Props={place:string;residents:SceneResident[];context?:SceneContext;preferred?:string;onChoose?:(actor:string)=>void;greeting?:string;actions?:ReactNode;alwaysActions?:ReactNode;portraitFor?:(actor:string)=>string|undefined;children?:ReactNode};
const base=import.meta.env.BASE_URL;
function localAsset(name:string){return new URL(base+name,location.origin).href}
const defaults={hour:12,feuch:0};
export default function SceneDialogue({place,residents,context=defaults,preferred,onChoose,greeting,actions,alwaysActions,portraitFor,children}:Props){
 const [chosen,setChosen]=useState(preferred??"");
 const [profiles,setProfiles]=useState<Record<string,Profile>>({});
 const [actionFor,setActionFor]=useState<((id:string,row:SceneResident)=>SceneAction|null)>();
 const actor=residents.find(r=>r.actor===chosen)??residents.find(r=>r.actor===preferred)??residents[0];
 const [line,setLine]=useState({key:"",text:""});
 const key=actor?place+":"+actor.actor:"";
 const host=useRef<HTMLDivElement>(null);
 const profile=actor?profiles[actor.actor]:null;
 const portrait=actor?portraitFor?.(actor.actor):undefined;
 const action=actor?.encounter?actionFor?.(actor.actor,actor):null;
 useEffect(()=>{
  let alive=true;
  const url=localAsset("resident-dialogues.js");
  void import(/* @vite-ignore */ url).then(module=>{if(alive){setProfiles(module.RESIDENT_CONVERSATIONS);setActionFor(()=>module.residentAction);}}).catch(()=>{});
  return()=>{alive=false;};
 },[]);
 useEffect(()=>{
  setLine({key:"",text:""});
  if(!actor||!host.current)return;
  const identity=actor.actor,node=host.current;
  let alive=true;
  let control:{destroy():void}|undefined;
  const url=localAsset("visitor-dialogue.js?v=inline-npc-1");
  void import(/* @vite-ignore */ url).then(module=>{
   if(alive)control=module.mountVisitorDialogue(node,{character:()=>identity,place:()=>place,onReply:(text:string)=>setLine({key,text}),endpoint:"https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/visitor-dialogue"});
  }).catch(()=>{if(alive)setLine({key,text:"Le dialogue libre est indisponible."});});
  return()=>{alive=false;control?.destroy();};
 },[key,place,actor?.actor]);
 return <section className="bl-inline-conversation" aria-label="Dialogue du lieu" onKeyDown={event=>{if(event.key==="Escape")event.stopPropagation()}}>
  <p className="bl-inline-line" tabIndex={0} aria-live="polite">
   {line.key===key&&line.text ? line.text : actor ? profile?.greeting || (actor.actor===preferred&&greeting) || (actor.activity ? actor.name+" · "+actor.activity : "Vous pouvez parler à "+actor.name+".") : "Personne à qui parler ici pour le moment."}
  </p>
  {actor&&<div className="bl-inline-controls">
   {portrait&&<img key={portrait} className="bl-inline-portrait" src={portrait} alt={actor.name} draggable={false}/>}
   {residents.length>1 ? <select aria-label="Avec qui parler" value={actor.actor} onChange={event=>{setChosen(event.target.value);onChoose?.(event.target.value)}}>
    {residents.map(r=><option key={r.actor} value={r.actor}>{r.name}</option>)}
   </select> : <strong className="bl-inline-speaker">{actor.name}</strong>}
   <div ref={host} key={key} className="bl-inline-composer"/>
   {profile&&<select className="bl-inline-topic" aria-label="Sujet proposé" value="" onChange={event=>{const topic=profile.topics[Number(event.target.value)];if(event.target.value&&topic)setLine({key,text:topic.reply(context)});}}>
    <option value="">Sujets</option>{profile.topics.map((topic,i)=><option value={i} key={topic.label}>{topic.label}</option>)}
   </select>}
  </div>}
  {((actor?.actor===preferred&&actions)||action||alwaysActions)&&<div className="bl-inline-actions">{actor?.actor===preferred&&actions}{alwaysActions}{action&&<a href={action.url||base+action.path} target={action.url?"_blank":undefined} rel={action.url?"noopener noreferrer":undefined}>{action.label}</a>}</div>}
  {children}
 </section>;
}
