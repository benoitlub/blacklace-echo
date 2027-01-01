// Conservative CI planner: local scopes are explicit, unknown/shared changes run ALL.
// Test commands are a fixed allowlist; changed paths are data, never shell commands.
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const smoke = file => ({args:[`scripts/${file}.mjs`]});
const unit = file => ({args:['--test',`scripts/${file}.mjs`]});
export const SECTORS = Object.freeze({
  journey: [smoke('island-immersion-smoke'),smoke('feuch-frequency-flyers-smoke')],
  interiors: [smoke('semantic-interior-smoke'),smoke('rotas-interiors-smoke'),smoke('rotas-tea-reflection-smoke'),smoke('tea-depth-smoke'),unit('violette-service.test'),smoke('violette-service-smoke'),smoke('immersion-camera-interiors-smoke')],
  rotas: [smoke('rotas-night-smoke'),smoke('rotas-boutique-smoke'),smoke('rotas-3d-smoke')],
  coast: [smoke('feuchroll-audio-smoke'),smoke('coastal-bag-smoke'),smoke('coastal-detours-smoke'),smoke('birdy-raccord-smoke'),smoke('route-institut-smoke')],
  panoramas: [unit('panorama360.test'),smoke('panorama360-smoke')],
  grotto: [smoke('grotte-splat-smoke')],
  residents: [smoke('aloisia-local-smoke'),smoke('dialogue-dock-smoke'),smoke('dialogue-bubbles-smoke'),smoke('resident-encounters-smoke')],
  max: [smoke('max-sherlock-clips-smoke'),smoke('max-beach-radio-smoke'),smoke('nikolas-screen-smoke')],
  port: [smoke('port-options-smoke'),smoke('arrival-guide-smoke'),{...smoke('port-presentation-smoke'),env:{PORT_TOUR_QUICK:'1'}}]
});
export const ALL = Object.freeze(Object.keys(SECTORS));
// Full sweeps also exercise the new Rotas bubble module, beyond the legacy inventory.
// Local PRs already receive these checks from the specialized rotas-bubble workflow.
export const FULL_PANORAMA_EXTRAS=[unit('face-pose.test'),smoke('rotas-bubble-smoke'),smoke('rotas-face-smoke')];
export function commandsForSector(name,{full=false}={}){
 if(!Object.hasOwn(SECTORS,name))throw Error('Unknown sector: '+name);
 return [...SECTORS[name],...(full&&name==='panoramas'?FULL_PANORAMA_EXTRAS:[])];
}
export const MAX_ISOLATED_SCRIPT='scripts/living-layers-smoke.mjs';
const direct = new Map(Object.entries(SECTORS).flatMap(([sector,commands])=>commands.map(c=>[c.args.at(-1),[sector]])));
direct.set(MAX_ISOLATED_SCRIPT,['max']);
for(const p of ['scripts/rotas-bubble-smoke.mjs','scripts/rotas-face-smoke.mjs','scripts/face-pose.test.mjs',
  'src/lib/immersion-bubble.ts','src/lib/bubble-face.ts','src/test/immersion-bubble.test.ts','src/test/bubble-face.test.ts',
  '.github/workflows/rotas-bubble.yml'])direct.set(p,['panoramas']);

const docsOnly=p=>p==='README.md'||/^docs\/.*\.md$/i.test(p);
// Explicit shared files are listed for readability, even though unknown paths also run ALL.
const shared=p=>/^public\/(?:face-parallax\.js|island-[^/]+\.js|island\/|anonymous-traffic\.js|living-scene\.js|coastal-assets\.js|resident-[^/]+|collection-[^/]+|botanical-layer\.js|liquid-scenery\.js|aloisia-stage\.js|assets\/audio\/)/.test(p)||
  /^src\/(?:App\.tsx|port\/face-parallax\.js|sherlock\/|blacklace\/)/.test(p)||
  /^(?:package(?:-lock)?\.json|bun\.lockb?|vite\.config\..+|tsconfig.*\.json|\.github\/workflows\/island-immersion\.yml|scripts\/island-ci-plan(?:\.test)?\.mjs)$/.test(p);
const rules=[
  [/^(?:metaverse\/rotas-360\/|public\/metaverse\/bubbles\/)/,['panoramas']],
  [/^public\/assets\/panorama360\//,['panoramas','coast']],
  [/^(?:public\/(?:coastal-walk|rotas-cote|cafe-birdy|route-institut|feuch-institute|balade)\/)/,['coast','panoramas','interiors','journey']],
  [/^(?:public\/petit-port-rotas\/)/,['port','coast','journey']],
  [/^(?:public\/port\/|public\/port-tour[^/]*\.js$|src\/port\/|port\/)/,['port','journey']],
  [/^(?:public\/grotte-splat\/|tools\/grotte-splat\/)/,['grotto','journey']],
  [/^public\/metaverse\/semantic-interiors\//,['interiors','rotas','residents','journey']],
  [/^(?:public\/rotas\/|public\/assets\/rotas\/|metaverse\/rotas\/|src\/metaverse\/rotas[^/]*|src\/components\/world\/(?:Rotas(?:Plaza|ShopSignal)|TeaReflection|TeaDepth|VioletteService)\.tsx$|src\/components\/world\/violette-service\.mjs$|src\/styles\/(?:rotas-visit|tea-depth|violette-service)\.css$|src\/data\/rotasLighting\.ts$)/,['rotas','interiors','coast','journey']],
  [/^(?:src\/components\/world\/(?:MaxLiberty\.tsx$|max-liberty\/|cocktail-[^/]+|Cocktail(?:Flow|Motif)\.tsx$)|src\/styles\/max-liberty\.css$)/,['max','journey']],
  [/^public\/experiments\/encounters\//,['residents','journey']]
];
function makePlan(scope,selected,reason){
 const sectors=ALL.filter(s=>selected.has(s));
 return {scope,sectors,runCore:sectors.length>0,runMax:sectors.includes('max')||sectors.includes('journey'),runSplat:sectors.includes('grotto'),reason};
}
export function planPaths(paths,{full=false}={}){
 const all=reason=>makePlan('full',new Set(ALL),reason);
 if(full)return all('nightly/manual or diff unavailable');
 if(!Array.isArray(paths)||!paths.length)return all('empty/unavailable diff: fail safe');
 const selected=new Set();
 for(const path of paths){
  if(typeof path!=='string'||!path)return all('invalid changed path');
  if(docsOnly(path))continue;
  if(shared(path))return all('shared code/configuration changed');
  if(direct.has(path)){direct.get(path).forEach(s=>selected.add(s));continue;}
  const matches=rules.filter(([pattern])=>pattern.test(path));
  if(!matches.length)return all('unclassified change: fail safe');
  matches.flatMap(([,scopes])=>scopes).forEach(s=>selected.add(s));
 }
 return makePlan(selected.size?'targeted':'docs',selected,selected.size?'known local scopes':'documentation only');
}
export function readChangedPaths(base,head='HEAD'){
 if(!/^[a-f0-9]{40,64}$/i.test(base??''))throw Error('Missing/invalid base commit');
 const data=execFileSync('git',['diff','--name-only','-z','--no-renames',base,head,'--'],{maxBuffer:10*1024*1024});
 return data.toString('utf8').split('\0').filter(Boolean);
}
function emitPlan(plan){
 const outputs={scope:plan.scope,sectors:JSON.stringify(plan.sectors.length?plan.sectors:['none']),
   run_sectors:String(plan.sectors.length>0),run_core:String(plan.runCore),run_max:String(plan.runMax),run_splat:String(plan.runSplat)};
 if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,Object.entries(outputs).map(([k,v])=>`${k}=${v}\n`).join(''));
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,
   `## Island CI — ${plan.scope}\n\n${plan.reason}\n\nSectors: ${plan.sectors.join(', ')||'none'}\n\nCore: ${plan.runCore}; Max isolated: ${plan.runMax}\n`);
 console.log(JSON.stringify(plan,null,2));
}
function runSector(name){
 let failed=false;
 for(const command of commandsForSector(name,{full:process.env.CHECK_SCOPE==='full'})){
  console.log('::group::'+command.args.join(' '));
  const result=spawnSync(process.execPath,command.args,{stdio:'inherit',env:{...process.env,...command.env}});
  if(result.error||result.status!==0){failed=true;console.error('Sector test failed',command.args.join(' '),result.error??result.status??result.signal);}
  console.log('::endgroup::');
 }
 if(failed)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,arg]=process.argv.slice(2);
 if(mode==='run')runSector(arg);
 else if(mode==='plan'){
  if(process.env.GITHUB_EVENT_NAME!=='pull_request')emitPlan(planPaths([],{full:true}));
  else {
   let paths;try{paths=readChangedPaths(process.env.PR_BASE_SHA);}catch(error){console.warn('Diff unavailable; using full suite:',error.message);}
   emitPlan(planPaths(paths));
  }
 }else throw Error('Usage: island-ci-plan.mjs plan|run <sector>');
}

