import {useEffect,useMemo,useState,type ReactNode} from "react";
import ConversationBubbles from "./ConversationBubbles";
type SceneContext={hour:number;feuch:number};
type SceneAction={label:string;path?:string;url?:string};
type LocalTurn={line:string;choices:{next:number;label:string}[]};
export type SceneResident={actor:string;name:string;activity?:string;occupation?:string|null;encounter?:{activity:string}};
type Props={place:string;residents:SceneResident[];context?:SceneContext;preferred?:string;onChoose?:(actor:string)=>void;greeting?:string;actions?:ReactNode;alwaysActions?:ReactNode;portraitFor?:(actor:string)=>string|undefined;children?:ReactNode};
const base=import.meta.env.BASE_URL;
const defaults={hour:12,feuch:0};
type LocalModule={localResidentTurn:(id:string,selected:number,context:SceneContext)=>LocalTurn;residentAction:(id:string,row:SceneResident)=>SceneAction|null};
export default function SceneDialogue({place,residents,context=defaults,preferred,onChoose,greeting,actions,alwaysActions,portraitFor,children}:Props){
 const [chosen,setChosen]=useState(preferred??"");
 const [module,setModule]=useState<LocalModule>();
 const actor=residents.find(r=>r.actor===chosen)??residents.find(r=>r.actor===preferred)??residents[0];
 const key=actor?place+":"+actor.actor:"";
 const [step,setStep]=useState({key:"",choice:-1,revision:0});
 useEffect(()=>{
  let alive=true;
  const url=new URL(base+"resident-dialogues.js?v=two-replies-1",location.origin).href;
  void import(/* @vite-ignore */ url).then(module=>{if(alive)setModule(module);}).catch(()=>{});
  return()=>{alive=false;};
 },[]);
 const index=step.key===key?step.choice:-1;
 const fallback:LocalTurn={line:index===0?"Prends le temps de découvrir l’île.":index===1?"Bonne promenade !":greeting||"Bonjour, "+(actor?.name??"")+" est là.",choices:[{next:0,label:"Je découvre l’île."},{next:1,label:"Je poursuis ma promenade."}]};
 const turn=actor?(module?.localResidentTurn(actor.actor,index,context)||fallback):fallback;
 const revision=step.key===key?step.revision:0;
 const turnId=key+":"+revision+":"+(module?"loaded":"fallback");
 const turns=useMemo(()=>actor?[{id:turnId,place,speaker:actor.name,text:turn.line}]:[],[turnId,place,actor?.name,turn.line]);
 const invitation=useMemo(()=>({id:turnId,choices:turn.choices.map(c=>c.label)}),[turnId,JSON.stringify(turn.choices)]);
 if(!actor)return null;
 const portrait=portraitFor?.(actor.actor);
 const action=actor.encounter?module?.residentAction(actor.actor,actor):null;
 return <section className="bl-inline-conversation" aria-label="Dialogue du lieu" onKeyDown={event=>{if(event.key==="Escape")event.stopPropagation()}}>
  <div className="bl-inline-controls">
   {portrait&&<img className="bl-inline-portrait" src={portrait} alt={actor.name} draggable={false}/>}
   {residents.length>1&&<select aria-label="Avec qui parler" value={actor.actor} onChange={event=>{setChosen(event.target.value);setStep(s=>({key:"",choice:-1,revision:s.revision+1}));onChoose?.(event.target.value)}}>{residents.map(r=><option key={r.actor} value={r.actor}>{r.name}</option>)}</select>}
  </div>
  <ConversationBubbles key={key} place={place} turns={turns} invitation={invitation} onReply={({text})=>{
   const choice=turn.choices.find(c=>c.label===text);
   if(choice)setStep(s=>({key,choice:choice.next,revision:s.revision+1}));
  }}/>
  {((actor.actor===preferred&&actions)||action||alwaysActions)&&<div className="bl-inline-actions">{actor.actor===preferred&&actions}{alwaysActions}{action&&<a href={action.url||base+action.path} target={action.url?"_blank":undefined} rel={action.url?"noopener noreferrer":undefined}>{action.label}</a>}</div>}
  {children}
 </section>;
}
