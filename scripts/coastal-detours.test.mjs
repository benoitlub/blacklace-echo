import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyCoastDetour,branchPlaces,coastDetour} from '../public/coastal-walk/detours.js';
import {showsFoliageVision} from '../public/coastal-walk/terrace-foliage.js';
import {centered,dwellStep} from '../public/coastal-walk/terrace-mushrooms.js';
const mk=()=>({style:{},hidden:true,querySelector:()=>null});
function paint(id){
 const args={prev:mk(),next:mk(),back:mk(),forward:mk(),side:mk()};
 applyCoastDetour(id,args);return args;
}
test('from mangrove you can visit the other SATOR clearing and return either way',()=>{
 const entrance=paint('mangrove'),fork=paint('mangrove-inner'),circle=paint('sator-hidden');
 assert.equal(entrance.side.href,'#mangrove-inner');
 assert.equal(fork.forward.href,'#sator-hidden');
 assert.equal(fork.back.href,'#mangrove');
 assert.equal(circle.back.href,'#mangrove-inner');
 assert.equal(circle.forward.href,'#sator');
 assert.equal(circle.next.href,'#sator');
 assert.equal(branchPlaces['sator-hidden'].atmosphere,'sator');
 assert.equal(coastDetour('furnace'),undefined);
 assert.ok(paint('furnace').side.hidden);
});

test('the coast has a separate route back to Rotas through the houses',()=>{
 const entry=paint('coast');
 assert.equal(entry.side.href,'../rotas-cote/?sens=retour');
 assert.equal(entry.side.hidden,false);
 assert.equal(entry.back.href,undefined,'Existing backward direction remains untouched');
});

test('the mushroom garden has a loop through terraces and a different return',()=>{
 const garden=paint('mushroom-garden'),terraces=paint('moscovium-terraces');
 const lower=paint('moscovium-lower'),back=paint('moscovium-return');
 assert.equal(garden.side.href,'#moscovium-terraces');
 assert.equal(terraces.forward.href,'#moscovium-lower');
 assert.equal(terraces.back.href,'#moscovium-return');
 assert.equal(lower.back.href,'#moscovium-terraces');
 assert.equal(lower.forward.href,'#moscovium-return');
 assert.equal(back.forward.href,'#mushroom-garden');
 assert.equal(back.back.href,'#moscovium-lower');
 assert.equal(garden.forward.href,undefined,'Existing Plateau and Lantern directions remain untouched');
});

test('vegetation projections follow actual mushroom ingestion, not a prism or elapsed effect',()=>{
 const active={mushrooms:1,remaining:1000,amount:.6};
 assert.equal(showsFoliageVision('moscovium-terraces',active),true);
 assert.equal(showsFoliageVision('moscovium-lower',active),true);
 assert.equal(showsFoliageVision('moscovium-return',active),true);
 assert.equal(showsFoliageVision('mushroom-garden',active),true);
 assert.equal(showsFoliageVision('coast',active),false);
 assert.equal(showsFoliageVision('moscovium-terraces',{...active,mushrooms:0}),false);
 assert.equal(showsFoliageVision('moscovium-terraces',{...active,remaining:0}),false);
 assert.equal(showsFoliageVision('moscovium-terraces',active,true),false);
});

test('the second mushroom waits for a stable view and does not continually retrigger',()=>{
 assert.equal(centered([50,42],100,100),true);
 assert.equal(centered([8,42],100,100),false);
 const first=dwellStep({since:null,latched:false},true,10);
 assert.equal(dwellStep(first,true,1099).ignite,false);
 const lit=dwellStep(first,true,1110);
 assert.equal(lit.ignite,true);
 assert.equal(dwellStep(lit,true,1700).ignite,false);
 assert.deepEqual(dwellStep(lit,false,1800),{since:null,latched:false,ignite:false});
});
