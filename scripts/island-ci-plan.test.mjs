import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { ALL, SECTORS, MAX_ISOLATED_SCRIPT, commandsForSector, planPaths, readChangedPaths } from './island-ci-plan.mjs';
const set=p=>[...p.sectors].sort();
test('a local 360 change selects only the panorama sector and core',()=>{
 const p=planPaths(['metaverse/rotas-360/index.html','src/lib/bubble-face.ts','scripts/rotas-face-smoke.mjs','docs/immersion-bubbles.md']);
 assert.deepEqual(set(p),['panoramas']);assert.equal(p.runCore,true);assert.equal(p.runMax,false);
});
test('shared, unknown, build config, workflow and missing diff fail safe to all sectors',()=>{
 for(const paths of [['public/face-parallax.js'],['src/port/face-parallax.js'],['public/island-shell.js'],['src/sherlock/worker.ts'],['package.json'],['vite.config.ts'],['.github/workflows/island-immersion.yml'],['scripts/island-ci-plan.mjs'],['public/new-unknown-scene/foo.js'],[],undefined]){
  assert.deepEqual(planPaths(paths).sectors,ALL);
  assert.equal(planPaths(paths).runMax,true);assert.equal(planPaths(paths).runSplat,true);
 }
 assert.deepEqual(planPaths(['docs/test.md'],{full:true}).sectors,ALL);
});
test('documentation-only PRs do not launch browsers',()=>{
 const p=planPaths(['README.md','docs/notes.md']);
 assert.deepEqual(p.sectors,[]);assert.equal(p.runCore,false);assert.equal(p.runMax,false);
});
test('known sectors union; independent Max and splat flags',()=>{
 const p=planPaths(['src/components/world/MaxLiberty.tsx','public/port-tour.js']);
 assert.deepEqual(set(p),['journey','max','port']);assert.equal(p.runMax,true);assert.equal(p.runSplat,false);
 const g=planPaths(['tools/grotte-splat/package.json']);
 assert.deepEqual(set(g),['grotto','journey']);assert.equal(g.runSplat,true);assert.equal(g.runMax,true);
 assert.deepEqual(set(planPaths(['scripts/rotas-night-smoke.mjs'])),['rotas']);
 assert.deepEqual(set(planPaths(['scripts/rotas-tea-reflection-smoke.mjs'])),['interiors']);
 assert.deepEqual(set(planPaths(['src/components/world/TeaReflection.tsx'])),['coast','interiors','journey','rotas']);
 assert.deepEqual(set(planPaths(['scripts/tea-depth-smoke.mjs'])),['interiors']);
 assert.deepEqual(set(planPaths(['src/components/world/TeaDepth.tsx','src/styles/tea-depth.css'])),['coast','interiors','journey','rotas']);
 assert.deepEqual(set(planPaths(['src/components/world/VioletteService.tsx','src/components/world/violette-service.mjs','src/styles/violette-service.css'])),['coast','interiors','journey','rotas']);
 assert.deepEqual(set(planPaths(['scripts/violette-service.test.mjs','scripts/violette-service-smoke.mjs'])),['interiors']);
 assert.deepEqual(set(planPaths(['public/assets/rotas/night.jpg'])),['coast','interiors','journey','rotas']);
});
test('legacy scripts and subsequent interior/audio coverage preserved exactly once, separate Max check',()=>{
 const original=[
 'semantic-interior-smoke','rotas-interiors-smoke','rotas-tea-reflection-smoke','tea-depth-smoke','violette-service.test','violette-service-smoke','aloisia-local-smoke','coastal-bag-smoke','coastal-detours-smoke',
 'panorama360.test','panorama360-smoke','grotte-splat-smoke','dialogue-dock-smoke','max-sherlock-clips-smoke',
 'max-beach-radio-smoke','island-immersion-smoke','feuch-frequency-flyers-smoke','port-options-smoke','arrival-guide-smoke','port-presentation-smoke',
 'birdy-raccord-smoke','route-institut-smoke','nikolas-screen-smoke','rotas-night-smoke','rotas-boutique-smoke',
 'rotas-3d-smoke','immersion-camera-interiors-smoke','resident-encounters-smoke','dialogue-bubbles-smoke','feuchroll-audio-smoke'
 ].map(x=>'scripts/'+x+'.mjs').sort();
 const cmds=Object.values(SECTORS).flat();
 assert.deepEqual(cmds.map(c=>c.args.at(-1)).sort(),original);
 assert.equal(cmds.find(c=>c.args.at(-1)==='scripts/port-presentation-smoke.mjs').env.PORT_TOUR_QUICK,'1');
 assert.equal(MAX_ISOLATED_SCRIPT,'scripts/living-layers-smoke.mjs');
 assert.equal(ALL.length,9);
});
test('NUL diff includes both renamed paths and deletions',()=>{
 const d=mkdtempSync(join(tmpdir(),'island-ci-')),cwd=process.cwd();
 const git=(...args)=>execFileSync('git',args,{cwd:d,stdio:['ignore','pipe','pipe']}).toString().trim();
 try{
  git('init','-q');git('config','user.email','ci@example.invalid');git('config','user.name','CI');
  writeFileSync(join(d,'old name.txt'),'test');writeFileSync(join(d,'deleted.txt'),'test');
  git('add','.');git('commit','-qm','base');const base=git('rev-parse','HEAD');
  git('mv','old name.txt','new name.txt');git('rm','deleted.txt');git('commit','-qm','changed');
  process.chdir(d);
  assert.deepEqual(readChangedPaths(base).sort(),['deleted.txt','new name.txt','old name.txt']);
 }finally{process.chdir(cwd);rmSync(d,{recursive:true,force:true});}
});
test('full sweeps also test the new Rotas bubble and face controls without duplicating targeted PR checks',()=>{
 const full=commandsForSector('panoramas',{full:true}).map(c=>c.args.at(-1));
 assert.deepEqual(full,[
  'scripts/panorama360.test.mjs','scripts/panorama360-smoke.mjs','scripts/face-pose.test.mjs',
  'scripts/rotas-bubble-smoke.mjs','scripts/rotas-face-smoke.mjs'
 ]);
 assert.equal(commandsForSector('panoramas').length,2);
 assert.throws(()=>commandsForSector('unknown'));
});

test('every journey schedules the isolated living-layers check; unrelated sectors do not',()=>{
 const journey=planPaths(['scripts/island-immersion-smoke.mjs']);
 assert.deepEqual(journey.sectors,['journey']);assert.equal(journey.runMax,true);
 assert.equal(planPaths(['public/petit-port-rotas/route.js']).runMax,true);
 assert.equal(planPaths(['scripts/rotas-night-smoke.mjs']).runMax,false);
});

