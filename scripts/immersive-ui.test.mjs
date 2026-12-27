import {test} from 'node:test';import assert from 'node:assert/strict';import {coverPoint,boundedPoint,directionFor,IDLE_MS} from '../public/assets/ui/blacklace-immersive-ui.js';import {FOREST_ANCHORS} from '../public/coastal-walk/forest-wayfinding.js';import {readFileSync} from 'node:fs';
test('the verified forest anchors are source coordinates, not arbitrary opposite arrows',()=>{
 assert.equal(directionFor(40,100), '↖');assert.equal(directionFor(50,100),'↑');assert.equal(directionFor(70,100),'↗');assert.equal(directionFor(70,100,true),'↶');
 assert.ok(FOREST_ANCHORS['coast-forest'].forward[0]<.5);assert.ok(FOREST_ANCHORS.sator.forward[0]>.65);assert.ok(FOREST_ANCHORS.forest.forward[0]<.5);
 assert.ok(FOREST_ANCHORS['refuge-seuil'].forward[0]<FOREST_ANCHORS['refuge-seuil'].branch[0]);
 assert.ok(FOREST_ANCHORS['gateway-seuil'].forward[0]<FOREST_ANCHORS['gateway-seuil'].branch[0]);
});
test('projection respects portrait cover crop, camera translation and safe edges',()=>{
 const landscape=coverPoint({left:0,top:0,width:1600,height:900},1600,900,.4,.45);
 assert.deepEqual(landscape,[640,405]);
 const portrait=coverPoint({left:0,top:0,width:400,height:800},1600,900,.4,.45);
 assert.ok(portrait[0]<200&&portrait[0]>0);const moved=coverPoint({left:20,top:-10,width:400,height:800},1600,900,.4,.45);
 assert.equal(moved[0]-portrait[0],20);assert.equal(moved[1]-portrait[1],-10);
 assert.deepEqual(boundedPoint([-90,1000],400,800,50,22,10),[60,768]);assert.equal(IDLE_MS,4500);
});
test('all designated routes use one stylesheet and one controller, without replacing their scene engine',()=>{
 for(const [path,id] of Object.entries({"public/porsa-rotas/index.html":"porsa","public/petit-port-rotas/index.html":"port-small","public/max-liberty-sortie/index.html":"max-path","public/loft-natasha/index.html":"loft","public/siestodrome/index.html":"siesto","public/basse-cloche/index.html":"basse","public/bnn24-studios/index.html":"bnn","public/coastal-walk/index.html":"coast","public/rotas-cote/index.html":"rotas-cote","public/rotas-cote/overlook.html":"rotas-cote","public/route-institut/index.html":"route-institut","public/balade/index.html":"balade","public/cafe-birdy/index.html":"birdy","public/feuch-institute/index.html":"institut","public/island/index.html":"island","port/index.html":"port"})){
 const html=readFileSync(path,'utf8');assert.ok(html.includes('data-bl-ui-page="'+id+'"'),path);assert.ok(html.includes('blacklace-immersive-ui.css?v=1'),path);assert.ok(html.includes('blacklace-immersive-ui.js?v=1'),path);
 }
});
