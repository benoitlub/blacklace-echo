import {useEffect,useRef,useState,type ReactNode} from "react";
type SceneContext={hour:number;feuch:number};
type SceneAction={label:string;path?:string;url?:string};
type LocalTurn={line:string;choices:{next:number;label:string}[]};
export type SceneResident={actor:string;name:string;activity?:string;occupation?:string|null;encounter?:{activity:string}};
type Props={place:string;residents:SceneResident[];context?:SceneContext;preferred?:string;onChoose?:(actor:string)=>void;greeting?:string;actions?:ReactNode;alwaysActions?:ReactNode;portraitFor?:(actor:string)=>string|undefined;children?:ReactNode};
const base=import.meta.env.BASE_URL;
const defaults={hour:12,feuch:0};
type LocalModule={localResidentTurn:(id:string,selected:number,context:SceneContext)=>LocalTurn;residentAction:(id:string,row:SceneResident)=>SceneAction|null};
export default function SceneDialogue({place,residents,context=defaults,preferred,onChoose,greeting,actions,alwaysActions,portraitFor,children}:Props){
 const panel=useRef<HTMLElement>(null);
 const [chosen,setChosen]=useState(preferred??"");
 const [module,setModule]=useState<LocalModule>();
 const actor=residents.find(r=>r.actor===chosen)??residents.find(r=>r.actor===preferred)??residents[0];
 const key=actor?place+":"+actor.actor:"";
 const [step,setStep]=useState({key:"",choice:-1});
 const portrait=actor?portraitFor?.(actor.actor):undefined;
 const action=actor?.encounter?module?.residentAction(actor.actor,actor):null;
 useEffect(()=>{
  let alive=true;
  const url=new URL(base+"resident-dialogues.js?v=two-replies-1",location.origin).href;
  void import(/* @vite-ignore */ url).then(module=>{if(alive)setModule(module);}).catch(()=>{});
  return()=>{alive=false;};
 },[]);
 useEffect(()=>{
  let alive=true;let control:{destroy():void}|undefined;
  const url=new URL(base+"dialogue-bubbles.js?v=1",location.origin).href;
  void import(/* @vite-ignore */ url).then(m=>{const el=panel.current;if(alive&&el)control=m.mountDialogueBubbles(el,{line:el.querySelector(".bl-inline-line"),choices:el.querySelector(".bl-two-options")});}).catch(()=>{});
  return()=>{alive=false;control?.destroy();};
 },[key]);
 if(!actor)return null;
 const index=step.key===key?step.choice:-1;
 const fallback:LocalTurn={line:index===0?"Prends le temps de découvrir l’île.":index===1?"Bonne promenade !":greeting||"Bonjour, "+actor.name+" est là.",choices:[{next:0,label:"Je découvre l’île."},{next:1,label:"Je poursuis ma promenade."}]};
 const turn=module?.localResidentTurn(actor.actor,index,context)||fallback;
 const choose=(value:number)=>setStep({key,choice:value});
 return <section ref={panel} className="bl-inline-conversation bl-two-replies" aria-label="Dialogue du lieu" onKeyDown={event=>{if(event.key==="Escape")event.stopPropagation()}}>
  <p className="bl-inline-line" tabIndex={0} aria-live="polite">{turn.line}</p>
  <div className="bl-inline-controls">
   {portrait&&<img key={portrait} className="bl-inline-portrait" src={portrait} alt={actor.name} draggable={false}/>}
   {residents.length>1 ? <select aria-label="Avec qui parler" value={actor.actor} onChange={event=>{setChosen(event.target.value);setStep({key:"",choice:-1});onChoose?.(event.target.value)}}>
    {residents.map(r=><option key={r.actor} value={r.actor}>{r.name}</option>)}
   </select> : <strong className="bl-inline-speaker">{actor.name}</strong>}
   <div className="bl-two-options" aria-label="Deux réponses possibles">{turn.choices.map((choice,i)=><button type="button" key={i} onClick={()=>choose(choice.next)}>{choice.label}</button>)}</div>
  </div>
  {((actor.actor===preferred&&actions)||action||alwaysActions)&&<div className="bl-inline-actions">{actor.actor===preferred&&actions}{alwaysActions}{action&&<a href={action.url||base+action.path} target={action.url?"_blank":undefined} rel={action.url?"noopener noreferrer":undefined}>{action.label}</a>}</div>}
  {children}
 </section>;
}
