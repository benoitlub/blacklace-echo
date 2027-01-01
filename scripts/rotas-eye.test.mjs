import assert from 'node:assert/strict';
import test from 'node:test';
import {EYE_KEY,readEye,updateEye,eyeFinished,eyeAvailable,nextHint,hapticEye} from '../public/rotas-eye.mjs';
function storage(){const data=new Map([['blacklace:unrelated','kept']]);return{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}}
test('only an explicitly acquired token can reveal clues; idempotent and three distinct clues',()=>{
 const s=storage(),step=a=>updateEye(a,s);
 assert.equal(eyeAvailable(readEye(s),'rond'),false);
 step({type:'clue',id:'rond'});assert.deepEqual(readEye(s).clues,[]);
 step({type:'pause'});assert.equal(readEye(s).mode,'new');
 step({type:'take'});assert.match(nextHint(readEye(s)),/rond-point/);
 step({type:'clue',id:'rond'});step({type:'clue',id:'rond'});step({type:'clue',id:'forged'});
 assert.deepEqual(readEye(s).clues,['rond']);step({type:'haptic',enabled:true});
 step({type:'pause'});assert.equal(readEye(s).haptic,false);
 step({type:'clue',id:'fontaine'});assert.deepEqual(readEye(s).clues,['rond']);step({type:'resume'});
 step({type:'clue',id:'maison'});assert.equal(eyeFinished(readEye(s)),false);step({type:'clue',id:'fontaine'});assert.equal(eyeFinished(readEye(s)),true);
 step({type:'reset'});assert.deepEqual(readEye(s).clues,[]);assert.equal(s.getItem('blacklace:unrelated'),'kept');
});
test('unknown version, duplicates, malformed values and invalid clue ids are safe',()=>{
 const s=storage();s.setItem(EYE_KEY,JSON.stringify({version:2,mode:'active',clues:['rond']}));assert.equal(readEye(s).mode,'new');
 s.setItem(EYE_KEY,JSON.stringify({version:1,mode:'active',clues:['rond','rond','fake'],haptic:'yes'}));assert.deepEqual(readEye(s).clues,['rond']);assert.equal(readEye(s).haptic,false);
});
test('vibration needs consent and no reduced-motion, plays only once per call',()=>{
 let count=0;const win={matchMedia:()=>({matches:false}),navigator:{vibrate(){count++}}};
 hapticEye({haptic:false},win);assert.equal(count,0);
 hapticEye({haptic:true},{...win,matchMedia:()=>({matches:true})});assert.equal(count,0);
 hapticEye({haptic:true},win);assert.equal(count,1);
});
