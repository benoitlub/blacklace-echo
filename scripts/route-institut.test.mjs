import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {assetFor,normalizeStop,nextStep,routeIsReady,ROTAS_STAIRS,INSTITUTE_HALL,STOPS} from '../public/route-institut/contract.mjs';
test('the walk ends outdoors; the door and stair return are explicit and same origin',()=>{
 assert.deepEqual(STOPS.map(s=>s.id),['lisiere','virage','parvis']);
 assert.equal(nextStep('lisiere'),'virage');
 assert.equal(nextStep('virage'),'parvis');
 assert.equal(nextStep('parvis'),null);
 assert.equal(nextStep('parvis',-1),'virage');
 assert.equal(nextStep('virage',-1),'lisiere');
 assert.equal(nextStep('lisiere',-1),null);
 assert.equal(ROTAS_STAIRS,'../map?place=rotas&room=hauteurs');
 assert.equal(INSTITUTE_HALL,'../feuch-institute/?from=parvis#hall');
});
test('bad route parameters cannot escape into a path, and night art has its own file',()=>{
 assert.equal(normalizeStop('../port'),'lisiere');
 assert.equal(assetFor('../port',false),null);
 for(const {id} of STOPS){
  assert.equal(assetFor(id,false),'./assets/'+id+'-jour.webp');
  assert.equal(assetFor(id,true),'./assets/'+id+'-nuit.webp');
 }
});
test('the gate defaults closed and cannot be opened with missing assets',()=>{
 const folder=new URL('../public/route-institut/',import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL('ready.json',folder),'utf-8'));
 assert.equal(routeIsReady({schema:2,ready:true}),false);
 assert.equal(routeIsReady({schema:1,ready:'true'}),false);
 if(routeIsReady(manifest))for(const {id} of STOPS)for(const night of [true,false])
  assert.ok(existsSync(new URL(assetFor(id,night),folder)),'missing master '+assetFor(id,night));
});
