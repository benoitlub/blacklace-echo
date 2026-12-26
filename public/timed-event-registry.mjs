/** Small deterministic calendar primitives shared by the party modules.
 * Definition is authored, activation is pure local-clock evaluation; neither changes the story state. */
const empty=Object.freeze([]);
const own=(o,key)=>Object.prototype.hasOwnProperty.call(o,key);
export function createTimedRegistry(tracks) {
  const groups=Object.create(null), ids=new Set();
  for(const [name,items] of Object.entries(tracks)){
    if(!name||!Array.isArray(items))throw new Error("Invalid event track");
    const sorted=[...items].sort((a,b)=>a.startMs-b.startMs);
    let lastEnd=-Infinity;
    for(const event of sorted){
      if(!event||typeof event.id!=="string"||!event.id||ids.has(event.id)||
        !Number.isFinite(event.startMs)||!Number.isFinite(event.endMs)||event.startMs>=event.endMs||
        event.startMs<lastEnd||typeof event.timeLabel!=="string"||typeof event.label!=="string")
        throw new Error("Invalid or overlapping event window");
      ids.add(event.id);lastEnd=event.endMs;
      Object.freeze(event);
    }
    groups[name]=Object.freeze(sorted);
  }
  const events=track=>own(groups,track)?groups[track]:empty;
  return Object.freeze({
    events,
    active(track,now=Date.now()){return Number.isFinite(now)?events(track).find(e=>now>=e.startMs&&now<e.endMs)??null:null;},
    remaining(track,now=Date.now()){return Number.isFinite(now)?events(track).filter(e=>now<e.endMs):[];},
  });
}
/** A reusable campaign maps a confirmed primary calendar track and optional side program
 * to the same existing screen widget; no inference of participation or attendance. */
export function createAnnouncementProvider(registry,{title,subtitle,dayLabel,venue,posterPath,latePosterPath,startsMs,track,sideTracks={}}){
  if(![title,dayLabel,venue,posterPath,track].every(v=>typeof v==="string"&&v.length)||!Number.isFinite(startsMs))
    throw new Error("Invalid campaign");
  if(subtitle!==undefined&&typeof subtitle!=="string")throw new Error("Invalid subtitle");
  if(latePosterPath!==undefined&&(typeof latePosterPath!=="string"||!latePosterPath))throw new Error("Invalid late poster");
  const side=Object.entries(sideTracks);
  if(side.some(([key,value])=>["title","subtitle","dayLabel","venue","slots","posterPath","__proto__","constructor"].includes(key)||typeof value!=="string"))throw new Error("Invalid side track");
  return (now=Date.now())=>{
    if(!Number.isFinite(now)||now<startsMs)return null;
    const slots=registry.remaining(track,now);
    if(!slots.length)return null;
    const program=Object.fromEntries(side.map(([key,sideTrack])=>[key,registry.remaining(sideTrack,now)[0]]).filter(([,e])=>e!==undefined));
    const path=latePosterPath&&slots.length===1&&registry.events(track).length>1?latePosterPath:posterPath;
    return {title,...(subtitle?{subtitle}:{}),dayLabel,venue,slots,posterPath:path,...program};
  };
}
