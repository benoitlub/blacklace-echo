/** Daily island rendezvous, independent of the visitor's timezone. */
export const FEUCH_FREQUENCY=Object.freeze({
  id:'feuch-frequency',label:'Feuch Frequency',venue:'Plateau Céleste',
  timeLabel:'17h30–18h00',timeZone:'Europe/Paris',startsOn:'2026-12-30',
  durationMs:30*60*1000
});
const paris=new Intl.DateTimeFormat('en-GB',{timeZone:FEUCH_FREQUENCY.timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
export function activeFeuchFrequency(now=Date.now()){
  const time=Number(now);if(!Number.isFinite(time))return null;
  let p;try{p=Object.fromEntries(paris.formatToParts(new Date(time)).map(x=>[x.type,x.value]));}catch{return null;}
  const day=p.year+'-'+p.month+'-'+p.day;
  const minute=Number(p.hour)*60+Number(p.minute);
  if(day<FEUCH_FREQUENCY.startsOn||minute<1050||minute>=1080)return null;
  const elapsed=(minute-1050)*60000+Number(p.second)*1000+((time%1000+1000)%1000);
  return {...FEUCH_FREQUENCY,id:FEUCH_FREQUENCY.id+'-'+day,startMs:time-elapsed,endMs:time-elapsed+FEUCH_FREQUENCY.durationMs};
}

/** The Plateau uses its authored nocturnal master as festival scenography.
 * This is a local visual choice, never a change to Aloisia's clock. */
export function feuchFrequencyStageLight(scene,islandLight,now=Date.now()){
  return scene==='celestial-plateau'&&activeFeuchFrequency(now)?'night':islandLight;
}
