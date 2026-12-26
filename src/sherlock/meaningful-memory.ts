import {validateDialogue, type DialogueTurn} from "./dialogue";
import type {StoredDialogue} from "./dialogue-persistence";
import type {EncounterMemory} from "./social-memory";

/** A statement is evidence that someone said something, not that it is true.
 * A proposed follow-up is not an accepted mission or completed action. */
export type MeaningfulMemory={
 cycle:number;
 participants:readonly [string,string];
 topics:readonly string[];
 statements:readonly DialogueTurn[];
 proposals:readonly {actor:string;intention:string}[];
};
const normalized=(text:string)=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const topics=[
 {id:"logement-tourisme",a:/\b(logement|loyer|airbnb|locations?|habitat)\b/,b:/\b(touris\w*|habitants?|maire|mairie|rotas|logement|loyer)\b/},
 {id:"fetes-et-culture",a:/\b(festival|carnaval|concert|spectacle|audition|exposition)\b/,b:/\b(organis\w*|programm\w*|particip\w*|affiche\w*|plateau|date|soir\w*|prepar\w*)\b/},
 {id:"projets-et-emissions",a:/\b(bnn24|podcasts?|emission\w*|reportage|livres?|projet\w*)\b/,b:/\b(prepar\w*|enregistr\w*|diffus\w*|propos\w*|invit\w*|rendez-vous|publier)\b/},
 {id:"incident-ou-decouverte",a:/\b(incident|accident|decouverte|anomalie|disparition)\b/,b:/\b(temoin|observe\w*|vu|cherche\w*|preven\w*|enquete\w*|signal\w*)\b/},
] as const;
const routine=/^(?:aller |faire |prendre |je vais )?(?:dormir|me reposer|une sieste|un cafe|une pause|marcher|rentrer|se reposer)[.! ]*$/;
export function selectMeaningfulDialogues(history:readonly StoredDialogue[],encounters:readonly EncounterMemory[],actors:readonly string[],beforeCycle:number):MeaningfulMemory[]{
 const evidence=new Map(encounters.map(m=>[m.id,m]));
 const known=new Set<string>(),selected:MeaningfulMemory[]=[];
 for(const item of [...history].sort((a,b)=>b.cycle-a.cycle||b.encounterId.localeCompare(a.encounterId))){
  if(selected.length>=4)break;
  const encounter=evidence.get(item.encounterId);
  if(!encounter||item.source!=="octopus"||item.cycle!==encounter.cycle||item.cycle>=beforeCycle||
    !actors.length||!actors.every(actor=>encounter.participants.includes(actor))||known.has(encounter.id))continue;
  try{
   const dialogue=validateDialogue(encounter,item.dialogue);
   const whole=normalized(dialogue.turns.map(t=>t.text).join(" "));
   const themes=topics.filter(t=>t.a.test(whole)&&t.b.test(whole)).map(t=>t.id);
   const proposals=dialogue.followUps.filter(p=>!routine.test(normalized(p.intention).trim())).slice(0,2);
   if(!themes.length&&!proposals.length)continue;
   const statements=encounter.participants.flatMap(speaker=>{
    const candidates=dialogue.turns.filter(t=>t.speaker===speaker);
    const thematic=candidates.find(t=>topics.some(topic=>themes.includes(topic.id)&&topic.a.test(normalized(t.text))));
    const statement=thematic??[...candidates].sort((a,b)=>b.text.length-a.text.length)[0];
    return statement?[{speaker:statement.speaker,text:statement.text}]:[];
   });
   selected.push({cycle:item.cycle,participants:encounter.participants,topics:themes,statements,proposals});known.add(encounter.id);
  }catch{/* malformed or unverified dialogue never enters memory */}
 }
 return selected.reverse();
}
