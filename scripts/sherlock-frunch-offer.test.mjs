import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

const script=resolve('scripts/sherlock-frunch-offer.sh');
const sessionId='19de2707-4ec2-4aa2-ac15-c5b5669549b3';
const endpoint='https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/sessions/'+sessionId;
const mission=endpoint+'/narrative?scope=public';
const feed='https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/public-feed';
const props=['natasha','marty'].map(recipient=>({scene:'natasha-loft',kind:'frunch-letter',recipient}));
const token='only-fixture-secret-no-production-access';
function fixture(scenario='new'){
 return {
  scenario,calls:[],offer:scenario==='existing'||scenario==='existing-progressed'||scenario==='wrong-offer',
  session:{sessionId,state:{cycle:95,characters:{natasha:{id:'natasha',place:'rotas'},marty:{id:'marty',place:'port'}}},
   decisions:[{source:'octopus',operationId:'fixture-op',cycle:1,actorId:'natasha',action:{actor:'natasha',kind:'wait',occupation:'studio-session'}}],
   events:[{cycle:1,type:'character.waited',actor:'natasha',occupation:'studio-session'}]},
  report:{scope:'public',sessionId,mission:{id:'frunch-drinks-sitcom-v1',sponsor:'Frunch Drinks',signature:'Soyez flex et feuch, buvez du frunch',
   roles:[{actor:'natasha',letterAt:'natasha-loft'},{actor:'marty',letterAt:'marty-studio'}],relay:{carrier:'natasha',recipient:'marty',pickupScene:'natasha-loft'}},
   record:{offeredAtCycle:95,entries:[]},progress:{statuses:{natasha:'pending',marty:'pending'},relay:{}},offerSource:'authored-fiction',delivery:'physical-letter-fiction',handoffDispatched:false},
  props
 };
}
function withMock(scenario,fn){
 const dir=mkdtempSync(join(tmpdir(),'frunch-offer-test-')),statefile=join(dir,'state.json'),curl=join(dir,'curl');
 const state=fixture(scenario);
 if(scenario==='wrong-session')state.session.sessionId='not-the-public-session';
 if(scenario==='wrong-offer')state.report.mission.id='unrelated';
 if(scenario==='existing-progressed'){state.report.progress.statuses.natasha='accepted';state.report.progress.relay.pickedUpCycle=95;state.props=[];}
 writeFileSync(statefile,JSON.stringify(state));
 // Every request is intercepted. Any unexpected URL/method/redirect/retry exits;
 // the bearer fixture is checked via a private header file and never printed.
 writeFileSync(curl,`#!/usr/bin/env node
const fs=require('node:fs');
const p=process.env.MOCK_STATE,s=JSON.parse(fs.readFileSync(p,'utf8')),a=process.argv.slice(2);
const url=a.at(-1),method=a[a.indexOf('--request')+1];
if(!['GET','POST'].includes(method)||a.includes('--retry')||a.includes('--location')||a.includes('-L')||a[a.indexOf('--proto')+1]!=='=https')process.exit(98);
const ep=${JSON.stringify(endpoint)},mn=${JSON.stringify(mission)},feed=${JSON.stringify(feed)};
if(![ep,mn,feed].includes(url)||method==='POST'&&url!==mn)process.exit(98);
if(url!==feed){
 const h=a[a.indexOf('--header')+1];
 if(!h?.startsWith('@')||fs.readFileSync(h.slice(1),'utf8')!=='Authorization: Bearer ${token}\\n'||(fs.statSync(h.slice(1)).mode&0o077)!==0||process.env.TOKEN)process.exit(98);
}
s.calls.push([method,url]);let result,failed=false;
if(url===ep)result=s.session;
else if(url===feed)result={world:{cycle:95},residents:[{id:'marty'},{id:'natasha'}],...(s.offer?{sceneProps:s.scenario==='bad-props'?[]:s.props}:s.scenario==='unexpected-props'?{sceneProps:s.props}:{})};
else if(s.scenario==='disabled'||s.scenario==='scope-mismatch')failed=true;
else if(method==='POST'){
 if(s.offer){process.exit(97);}
 s.offer=true;result=s.report;
 if(s.scenario==='lost-post-response'){s.scenario='existing';failed=true;}
}else result=s.offer?s.report:s.scenario==='stale-worker'?{status:'not-offered'}:{status:'not-offered',scope:'public',sessionId:${JSON.stringify(sessionId)}};
fs.writeFileSync(p,JSON.stringify(s));if(failed)process.exit(22);
process.stdout.write(JSON.stringify(result));
`);
 chmodSync(curl,0o700);
 const run=()=>spawnSync('bash',[script],{encoding:'utf8',env:{...process.env,PATH:dir+':'+process.env.PATH,TOKEN:token,MOCK_STATE:statefile}});
 const snapshot=()=>JSON.parse(readFileSync(statefile,'utf8'));
 try{fn(run,snapshot);}finally{rmSync(dir,{recursive:true,force:true});}
}
const mutations=s=>s.calls.filter(c=>c[0]!=='GET');
function assertNoSecret(r){assert.ok(!r.stdout.includes(token));assert.ok(!r.stderr.includes(token));}
test('exact authenticated workflow is one-time and a rerun is read-only',()=>withMock('new',(run,get)=>{
 const first=run();assert.equal(first.status,0,first.stderr);assertNoSecret(first);
 assert.deepEqual(get().calls.slice(0,4),[['GET',endpoint],['GET',feed],['GET',mission],['POST',mission]]);
 assert.deepEqual(mutations(get()),[['POST',mission]]);
 assert.match(first.stdout,/2 current scene prop/);
 const second=run();assert.equal(second.status,0,second.stderr);assertNoSecret(second);
 assert.match(second.stdout,/offer existing/);assert.deepEqual(mutations(get()),[['POST',mission]]);
}));
for(const scenario of ['wrong-session','disabled','scope-mismatch','stale-worker','wrong-offer','unexpected-props']){
 test('fail closed before a write: '+scenario,()=>withMock(scenario,(run,get)=>{
  const r=run();assert.notEqual(r.status,0);assertNoSecret(r);assert.deepEqual(mutations(get()),[]);
 }));
}
test('already advanced offer is read-only and does not invent letters or decisions',()=>withMock('existing-progressed',(run,get)=>{
 const r=run();assert.equal(r.status,0,r.stderr);assertNoSecret(r);assert.match(r.stdout,/0 current scene prop/);assert.deepEqual(mutations(get()),[]);
}));
test('response loss after deposit never retries POST; later GET sees the offer',()=>withMock('lost-post-response',(run,get)=>{
 const first=run();assert.notEqual(first.status,0);assertNoSecret(first);assert.deepEqual(mutations(get()),[['POST',mission]]);assert.ok(get().offer);
 const second=run();assert.equal(second.status,0,second.stderr);assertNoSecret(second);assert.deepEqual(mutations(get()),[['POST',mission]]);
}));
test('failed prop verification retries only GET',()=>withMock('bad-props',(run,get)=>{
 const r=run();assert.notEqual(r.status,0);assertNoSecret(r);assert.deepEqual(mutations(get()),[['POST',mission]]);
 assert.equal(get().calls.filter(c=>c[0]==='GET'&&c[1]===mission).length,3);
}));
test('manual workflow has a fixed repository/main gate, no trigger or inputs for arbitrary sessions',()=>{
 const y=readFileSync('.github/workflows/sherlock-frunch-offer.yml','utf8');
 assert.match(y,/workflow_dispatch:/);assert.match(y,/github\.ref == 'refs\/heads\/main'/);assert.match(y,/github\.repository == 'benoitlub\/blacklace-echo'/);
 assert.doesNotMatch(y,/^\s+(push|schedule|pull_request|inputs):/m);assert.match(y,/secrets\.SHERLOCK_API_TOKEN/);
 assert.match(y,/persist-credentials: false/);assert.match(y,/group: sherlock-worker-production/);
});
