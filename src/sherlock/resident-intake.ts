import type {CharacterState,WorldState,PlaceId} from "./world-core";
import {ISLAND_PLAN} from "../blacklace/island-plan";

/** Reviewed owner declarations. This is data, never an instruction fetched from
 * issue comments or a model response. No extra storage or polling in a cycle. */
export type IntakeOrder={
 id:string;name:string;priority:1|2|3;purpose:string;
 preparation:"profile-in-review"|"profile-needed";
 source:string;
 approved:boolean;
 profile?:CharacterState;
};
export const INTAKE_REVISION="2026-12-27-owner-271-v1";
const prioritySource="https://github.com/benoitlub/blacklace-echo/issues/271#issuecomment-8125039378";
const reviewed=(id:string,name:string,purpose:string):IntakeOrder=>({
 id,name,priority:1,purpose,preparation:"profile-in-review",source:"https://github.com/benoitlub/blacklace-echo/pull/255",approved:false
});
const needed=(id:string,name:string,priority:2|3,purpose:string):IntakeOrder=>({
 id,name,priority,purpose,preparation:"profile-needed",source:prioritySource,approved:false
});
/** The next cohort is ordered by useful, existing activities, not population size. */
export const RESIDENT_INTAKE:readonly IntakeOrder[]=[
 reviewed("birdy","Birdy","Café du sentier côtier, accueil et échanges."),
 reviewed("pepin","Pépin Gū","Comptoir Feuch Rolls et échanges avec les visiteurs."),
 reviewed("ten-net","Ten-Net","Artisanat et boutique, uniquement si accès vérifié."),
 needed("revennes","Maire Révennes",2,"Hébergements touristiques de Rotas, agenda municipal et coordination avec sa fille Marie-Jeanne."),
 needed("noa-yo","Noa Yō",2,"Accueil et détente au Siestodrome; rattachement géographique à confirmer."),
 needed("eddy-fils","Eddy Fils",2,"Architecture, urbanisme, coordination des logements et tracés."),
 needed("annabelle-lavue","Annabelle Lavue",2,"Paysages, espaces de vie et implantation des lieux."),
 needed("mira-to","Mira Tō",2,"Sciences de la Terre, relief, sous-sol et résonances."),
 needed("alba-tro","Alba Trō",3,"Journalisme BNN24, profil et activité à raccorder."),
 needed("kaka-toe","Kaka Tœ",3,"Chroniques satiriques BNN24, profil et activité à raccorder."),
];
export const ALLOW_INTAKE_ADMISSIONS=false; // wait for stable natural cycles + approved rollout
const places=new Set<PlaceId>(ISLAND_PLAN.nodes.map(n=>n.id));
const validId=(id:string)=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
function eligible(o:IntakeOrder,gate:boolean){
 return gate&&o.approved===true&&o.preparation==="profile-in-review"&&validId(o.id)&&o.profile!==undefined&&o.profile.id===o.id&&places.has(o.profile.place);
}
/** Only explicit reviewed profiles can join the actual cast; an issue link or
 * a model's request can never impersonate a reviewed profile. Existing IDs win. */
export function castWithIntake(base:readonly CharacterState[],orders=RESIDENT_INTAKE,gate=ALLOW_INTAKE_ADMISSIONS):CharacterState[]{
 const result=base.map(row=>({...row})),seen=new Set(result.map(row=>row.id));
 for(const o of orders){if(eligible(o,gate)&&!seen.has(o.id)&&o.profile){result.push({...o.profile});seen.add(o.id);}}
 return result;
}
export function residentIntakeReceipt(initial:WorldState,base:readonly CharacterState[],orders=RESIDENT_INTAKE,gate=ALLOW_INTAKE_ADMISSIONS){
 const existing=new Set(Object.keys(initial.characters));
 const next=new Set(castWithIntake(base,orders,gate).map(c=>c.id));
 return {
  revision:INTAKE_REVISION,source:"reviewed-owner-manifest",admissionGate:gate,
  integratedCount:existing.size,
  orders:orders.map(o=>({
   id:o.id,name:o.name,priority:o.priority,purpose:o.purpose,source:o.source,preparation:o.preparation,
   status:existing.has(o.id)?"integrated":o.preparation==="profile-in-review"?"prepared":"to-prepare",
   activationApproved:o.approved,eligibleForCast:next.has(o.id)&&!existing.has(o.id)
  }))
 };
}
