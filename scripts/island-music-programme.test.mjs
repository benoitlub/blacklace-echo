import test from 'node:test';
import assert from 'node:assert/strict';
import { programmeTrack } from '../public/island-audio.js';
const ordinary=new Date(2026,6,1);
test('The restored port/coast/Rotas programme uses credited day and night recordings',()=>{
 for (const id of ['port','rotas','coast','coast-forest','mangrove','lantern-path']) {
  assert.equal(programmeTrack(id,false,ordinary),'space-ranger',id);
  assert.equal(programmeTrack(id,true,ordinary),'osmotic-memory',id);
 }
});
test('SATOR regains trance, not the general calm loop',()=>{
 for (const id of ['sator','sator-hidden']) for(const night of [false,true]) assert.equal(programmeTrack(id,night,ordinary),'trance-adventure');
});
test('Existing calm repertoire and quiet scene boundaries are explicit',()=>{
 for(const id of ['forest','refuge','gateway','cave','waterfall','institute','volcanic-descent','brumeux-library','underwater-cave','celestial-plateau','mushroom-garden','eye-interior','hanging-forest']) assert.equal(programmeTrack(id,false,ordinary),'osmotic-memory',id);
 for(const id of ['max','cafe-birdy','petit-port','siestodrome','observatory','furnace','balade','unknown','constructor']) for(const night of [false,true]) assert.equal(programmeTrack(id,night,ordinary),null,id);
});
test('Seasonal Rotas remains; festival is handled separately by the existing player',()=>{
 assert.equal(programmeTrack('rotas',false,new Date(2026,11,30)),'rotas-noel');
 assert.equal(programmeTrack('rotas',true,new Date(2027,0,6)),'rotas-noel');
 assert.equal(programmeTrack('rotas',false,new Date(2027,0,7)),'space-ranger');
});
