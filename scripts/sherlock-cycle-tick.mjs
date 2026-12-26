import { pathToFileURL } from 'node:url';

const BASE='https://blacklace-sherlock.benoitlubert.workers.dev';
const SESSION='19de2707-4ec2-4aa2-ac15-c5b5669549b3'; // same intentionally public session as sherlock-d1-smoke.yml
const HEALTH='https://blacklace-publisher-worker.benoitlubert.workers.dev/api/adapter/health';
const ORIGIN='https://benoitlub.github.io';
const MIN_GAP_MS=45*60*1000;
function assert(condition,message){if(!condition)throw new Error(message)}
function time(value){return Date.parse(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(value)?value.replace(' ','T')+'Z':value)}
async function readJson(fetcher,url,init={},label='read'){
  const res=await fetcher(url,{...init,signal:AbortSignal.timeout(30000)});
  if(!res.ok){
    // Authenticated error bodies may contain private details; log only a stable category.
    let body={};try{body=await res.json()}catch{}
    const msg=String(body?.error??body?.message??'');
    const category=/quota|daily limit|rate limit|exceed|exhaust|too many|429/i.test(msg)?'quota-or-rate-limit':/no such table|no such column|schema/i.test(msg)?'schema-mismatch':/locked|busy|overload|temporar/i.test(msg)?'database-busy-or-unavailable':/D1|database|SQL/i.test(msg)?'database-error':/session not found/i.test(msg)?'session-not-found':/unauthor/i.test(msg)?'authorization':'unclassified';
    throw new Error(`${label}: HTTP ${res.status} (${category})`);
  }
  return res.json();
}
function proof(session){
  const cycle=session?.state?.cycle;
  assert(session?.sessionId===SESSION&&Number.isSafeInteger(cycle)&&cycle>0,'Unexpected public session');
  const d=session.decisions?.find(x=>x.cycle===cycle);
  assert(d?.source==='octopus'&&typeof d.operationId==='string'&&d.operationId.length>0&&d.actorId===d.action?.actor,'Latest decision lacks real provenance');
  const a=d.action;
  assert(session.events?.some(e=>e.cycle===cycle&&e.actor===a.actor&&((a.kind==='move'&&e.type==='character.moved'&&e.to===a.to)||(a.kind==='wait'&&e.type==='character.waited'&&e.occupation===a.occupation))), 'Latest decision has no matching event');
  assert(Number.isFinite(time(d.recordedAt)), 'Unknown decision timestamp');
  return {cycle,operationId:d.operationId,recordedAt:d.recordedAt};
}
async function heldToday(fetcher,env,now){
  if(env.GITHUB_EVENT_NAME!=='schedule')return false;
  assert(env.GITHUB_TOKEN&&env.GITHUB_REPOSITORY==='benoitlub/blacklace-echo','Scheduler history unavailable');
  const url=`https://api.github.com/repos/${env.GITHUB_REPOSITORY}/actions/workflows/sherlock-cycle-tick.yml/runs?branch=main&per_page=100`;
  const data=await readJson(fetcher,url,{headers:{Authorization:`Bearer ${env.GITHUB_TOKEN}`,Accept:'application/vnd.github+json'}},'workflow history');
  assert(Array.isArray(data.workflow_runs),'Unrecognized workflow history');
  const day=new Date(now).toISOString().slice(0,10);
  return data.workflow_runs.some(r=>r.status==='completed'&&['failure','timed_out','cancelled'].includes(r.conclusion)&&String(r.created_at).slice(0,10)===day);
}
export async function tick({fetcher=fetch,env=process.env,now=Date.now(),report=console.log,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
  assert(env.SHERLOCK_API_TOKEN,'Existing Sherlock token is not configured');
  if(await heldToday(fetcher,env,now)){report('HOLD: previous unsuccessful run today; no world request.');return {status:'held'}}
  const endpoint=`${BASE}/api/sherlock/sessions/${SESSION}`;
  const headers={Authorization:`Bearer ${env.SHERLOCK_API_TOKEN}`};
  const load=()=>readJson(fetcher,endpoint,{headers},'session');
  const before=proof(await load());
  if(now-time(before.recordedAt)<MIN_GAP_MS){report(`SKIP: cycle ${before.cycle} is recent.`);return {status:'recent',cycle:before.cycle}}
  const provider=await readJson(fetcher,HEALTH,{},'provider status');
  // Benoît's already configured Gemini free-quota route only. Stop if provider changes;
  // never select another provider, subscribe, or request a paid fallback.
  assert(provider.adapterId==='publisher'&&provider.textProducerConfigured===true&&provider.textProvider==='google-gemini','Existing approved text route unavailable; no cycle requested');
  const justBefore=proof(await load());
  if(justBefore.cycle!==before.cycle){report(`SKIP: another caller advanced to ${justBefore.cycle}.`);return {status:'concurrent',cycle:justBefore.cycle}}
  let response;
  let failure='';
  try{
    const res=await fetcher(endpoint+'/cycles',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(110000)});
    if(res.ok)response=await res.json();else failure=`HTTP ${res.status}`;
  }catch{failure='transport/response failure'}
  // Exactly one POST. Read after both success and failure; never blindly retry.
  const after=proof(await load());
  if(failure){
    report(`STOP: ${failure}; persisted cycle ${before.cycle} -> ${after.cycle}; no retry.`);
    throw new Error('Cycle response unsuccessful; state reread; next scheduled attempt held until tomorrow UTC.');
  }
  assert(after.cycle===before.cycle+1&&response?.state?.cycle===after.cycle&&response.source==='octopus'&&response.operationId===after.operationId,'Cycle response and persisted decision disagree');
  const readFeed=()=>readJson(fetcher,BASE+'/api/sherlock/public-feed',{headers:{Origin:ORIGIN}},'public feed');
  let feed=await readFeed();
  if(Number.isSafeInteger(feed.world?.cycle)&&feed.world.cycle<after.cycle){
    report('WAIT: public cache may hold the preceding verified snapshot; one read-only recheck.');
    await wait(65000);feed=await readFeed();
  }
  assert(feed.world?.cycle>=after.cycle&&Array.isArray(feed.residents)&&feed.residents.length>0,'Public feed is not current');
  report(`PASS: persisted Octopus cycle ${before.cycle} -> ${after.cycle}; public feed ${feed.world.cycle}.`);
  return {status:'advanced',before:before.cycle,cycle:after.cycle};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){try{await tick()}catch(e){console.error(e.message);process.exitCode=1}}
