import {useState} from "react";
import type {ResidentSignal} from "@/blacklace/resident-signal";
export default function ResidentSignalPanel({signal}:{signal:ResidentSignal|null}){
 const [chosen,setChosen]=useState("");
 if(!signal)return <p role="status">Le dernier signal n’est pas accessible. Aucune présence ne peut être confirmée pour le moment.</p>;
 const latest=[...signal.quotes].reverse().find(q=>q.cycle===signal.cycle&&q.place==="rotas");
 const person=signal.people.find(p=>p.id===chosen)??signal.people.find(p=>p.id===latest?.speaker)??signal.people.find(p=>p.available&&p.place==="rotas")??signal.people[0];
 const groups=new Map<string,{label:string;available:number;names:string[]}>();
 for(const p of signal.people){const group=groups.get(p.place)??{label:p.placeLabel,available:0,names:[]};if(p.available){group.available++;group.names.push(p.name)}groups.set(p.place,group)}
 const turns=person?signal.quotes.filter(q=>q.speaker===person.id).slice(-2).reverse():[];
 return <div className="rv-resident-signal">
   <p className="rv-signal-time">Dernier signal de Sherlock · cycle {signal.cycle}</p>
   <p>Les habitants sont signalés à l’échelle des lieux. Leur présence dans ce décor n’est pas confirmée.</p>
   <div className="rv-signal-content"><div className="rv-signal-list"><ul className="rv-signal-groups">{[...groups.values()].map(g=><li key={g.label}><strong>{g.label}</strong><span>{g.available?g.available+" disponible"+(g.available>1?"s":"")+" au dernier signal":"Aucune disponibilité annoncée"}</span>{g.names.length>0&&<small>{g.names.join(", ")}</small>}</li>)}</ul>
   {person&&<label className="rv-signal-select">Choisir un habitant<select aria-label="Choisir un habitant du signal" value={person.id} onChange={e=>setChosen(e.target.value)}>{signal.people.map(p=><option key={p.id} value={p.id}>{p.name} · {p.placeLabel}</option>)}</select></label>}
   </div>
   {person&&<section className="rv-signal-detail" aria-label="Paroles conservées de l’habitant">
    <p className="rv-signal-location"><strong>{person.name}</strong> · {person.available?"disponible au dernier signal":"indisponible au dernier signal"} · {person.sceneLabel??person.placeLabel}. {person.sceneLabel?"Scène attestée au dernier signal.":"Emplacement précis non confirmé."}</p>
    <h3>Paroles conservées</h3><p className="rv-signal-note">Échanges enregistrés, non réponses à ta visite.</p>
    {turns.length?turns.map(q=><blockquote key={q.id}><p>« {q.text} »</p><footer>{q.placeLabel} · cycle {q.cycle}{q.cycle===signal.cycle?" (dernier signal)":" (archive)"}</footer></blockquote>):<p>Aucune parole conservée dans ce signal pour {person.name}.</p>}
    <p className="rv-signal-note">Aucun déplacement ni nouveau dialogue n’est déclenché.</p>
   </section>}
   </div>
 </div>
}
