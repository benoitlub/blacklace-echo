// Inventory and effects remain owned by the collection session.
export function createSharedExperience({inventory, policies={}, now=Date.now, onExperience=()=>{}}){
 let active=null;
 const available=()=>Object.entries(inventory.bag()).filter(([key,item])=>item&&item.consumedAt==null&&Object.hasOwn(policies,item.kind)).map(([key,item])=>({key,name:item.name,kind:item.kind}));
 function offer(key,resident,context={}){
  if(active&&active.until>now())return {ok:false,reply:'Profitons déjà de ce moment.'};
  const item=available().find(x=>x.key===key);
  if(!item)return {ok:false,reply:'Cet objet n’est plus disponible.'};
  const policy=policies[item.kind];
  const decision=policy.decide({item,resident,context});
  if(!decision?.accepted)return {ok:false,reply:decision?.reply||'Pas maintenant, merci.'};
  const result=inventory.use(key);
  if(!result.ok)return {ok:false,reply:result.message};
  active={kind:item.kind,name:item.name,resident,until:now()+(policy.durationMs??90000)};
  onExperience({...active});
  return {ok:true,reply:decision.reply,experience:{...active}};
 }
 return {available,offer,current:()=>active&&active.until>now()?{...active}:null,stop(){active=null;inventory.stop?.();}};
}
export const virtualRollPolicy={
 durationMs:260000,
 decide({resident,context}){
  if(context.available!==true||context.acceptsSharedExperience!==true)return {accepted:false,reply:'Pas maintenant, mais on peut discuter !'};
  const replies={slobodane:'Et si le silence avait un refrain ?',max:'La mer connaît déjà le refrain.',natasha:'Voilà un podcast qui commence sans micro.',pepin:'Enfin un contrôle qualité collectif !'};
  return {accepted:true,reply:replies[resident]||'Restons un moment ensemble.'};
 }
};
