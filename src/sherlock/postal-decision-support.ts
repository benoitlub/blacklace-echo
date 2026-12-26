import type { DecisionRequest } from "./octopus-cycle";

/** Connect daily intentions to existing physical-mail narrative options.
 * No pending or secret envelope is revealed remotely. No new action is created. */
export function postalDecisionSupport(request:DecisionRequest){
 const actor=request.allowedActions[0]?.actor;
 const common="Courrier physique : relever, lire et réfléchir à son propre courrier quand il est réellement accessible. Une remise n'est pas une acceptation. Chaque destinataire décide librement, peut différer ou refuser. Ne jamais prétendre avoir lu une lettre scellée, ni écrire/répondre pour un autre. Ne choisis que les actions et options narratives effectivement offertes.";
 const habit=actor==="natasha"?
  "Dans ton rythme ordinaire, prends parfois un moment au loft pour relever le courrier et noter les offres. Depuis Rotas, studio-session est une occupation possible si elle est offerte. Depuis ailleurs, si tu souhaites rentrer, choisis seulement une étape adjacente autorisée. Pas de trajet imposé.":
  actor==="marty"?
  "Au cours de tes livraisons et rencontres, si quelqu’un te remet effectivement une lettre, tu peux choisir de la recevoir ou non. Une fois remise, examine l’offre et réponds lorsque tu le souhaites; pas de studio fictivement accessible.":undefined;
 // Exact narrative eligibility was computed from persisted state, not inferred
 // from a place label, letter art or a possible meeting.
 const current=request.narrative&&request.narrative.id==="frunch-drinks-sitcom-v1"?
  {availableOptions:request.narrative.options,chooseAtMostOne:true,
   note:"Options du courrier réellement autorisées pour cette décision, libres et indépendantes de la présence du visiteur."}:null;
 return {habit:habit??common,guidance:common,current};
}
