import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getPartyProfile,drawPartyFilter} from '../public/blacklace-party.mjs';
import {carnival,celebrations} from '../public/blacklace-events.mjs';
const rotas={place:'rotas',scene:'square',night:true};
const max={place:'max',scene:'plage',night:true};
test('Fête follows approved windows, actual scene, darkness and off switch',()=>{
 for(const [context,event] of [[rotas,carnival],[max,celebrations[0]],[max,celebrations[1]]]){
   assert.equal(getPartyProfile(context,event.startMs-1),null);
   assert.equal(getPartyProfile(context,event.startMs).event.id,event.id);
   assert.equal(getPartyProfile(context,event.endMs),null);
   assert.equal(getPartyProfile({...context,enabled:false},event.startMs),null);
 }
 assert.equal(getPartyProfile({...max,night:false},celebrations[0].startMs),null);
 assert.equal(getPartyProfile({...max,scene:'junction'},celebrations[0].startMs),null);
 assert.equal(getPartyProfile({...rotas,scene:'tea-interior'},carnival.startMs),null);
 assert.equal(getPartyProfile({...rotas,night:false},carnival.startMs).style,'carnival');
 assert.equal(getPartyProfile(rotas,celebrations[0].startMs),null);
 assert.equal(getPartyProfile(max,carnival.startMs),null);
});
test('Calendar dependency can be replaced; Aloisia phase shapes local art, no invented activity',()=>{
 const now=1000,event={id:'birthday-2040',startMs:1000,endMs:2000};
 const calendar={carnival:()=>event,fireworks:()=>null};
 const a=getPartyProfile(rotas,now,calendar),b=getPartyProfile({...rotas,phase:'phase-feuch'},now,calendar);
 assert.equal(a.event.id,'birthday-2040');assert.notDeepEqual(a.colors,b.colors);assert.notEqual(a.drift,b.drift);
 assert.deepEqual(getPartyProfile({...rotas,phase:'invalid'},now,calendar).colors,a.colors);
});
test('No particles when inactive and reduced motion is time invariant',()=>{
 const render=(seconds,profile,still)=>{const calls=[];const gradient={addColorStop(...a){calls.push(a)}};const ctx=new Proxy({},{
   get:(_,key)=>key==='createRadialGradient'?()=>gradient:(...args)=>{calls.push([key,...args])},
   set:(_,key,value)=>{calls.push([key,value]);return true}
 });drawPartyFilter(ctx,800,600,seconds,profile,still);return calls;};
 const p=getPartyProfile(rotas,carnival.startMs+3000);
 assert.equal(render(1,null,false).length,1);
 assert.notDeepEqual(render(3,p,false),render(5,p,false));
 assert.deepEqual(render(3,p,true),render(5,p,true));
});
