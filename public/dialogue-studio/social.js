// Pure selection: the agent supplies its own authored or generated daily events.
// Only explicitly shareable stories may reach an unknown visitor.
export function dailyInvitation(events,{now=Date.now(),heard=[]}={}){
 const seen=new Set(heard);
 const eligible=(Array.isArray(events)?events:[]).filter(e=>e&&typeof e.id==='string'&&e.id&&e.visibility==='public'&&e.shareable===true&&typeof e.text==='string'&&e.text.trim()&&e.text.length<=1200&&Number.isFinite(e.at)&&e.at<=now&&now-e.at<=86400000&&!seen.has(e.id));
 eligible.sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id));
 const event=eligible[0];
 return event?{id:event.id,text:event.text,invitation:typeof event.invitation==='string'&&event.invitation.trim()?event.invitation:'Tu veux que je te raconte ma journée ?'}:null;
}
