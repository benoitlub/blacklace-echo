import test from 'node:test';
import assert from 'node:assert/strict';
import {tick} from './sherlock-cycle-tick.mjs';
const now=Date.parse('2026-12-25T23:10:00Z');
const sessionId='19de2707-4ec2-4aa2-ac15-c5b5669549b3';
const make=(cycle,at='2026-12-25T10:00:00Z')=>({sessionId,state:{cycle},decisions:[{cycle,source:'octopus',actorId:'marty',operationId:`op${cycle}`,recordedAt:at,action:{actor:'marty',kind:'move',to:'rotas'}}],events:[{cycle,actor:'marty',type:'character.moved',to:'rotas'}]});
function mock({before=make(95),after=make(96),intermediate,provider='google-gemini',postStatus=200,postTimeout=false,history=[],feedCycle=96,feedSequence=[]}={}){
  const calls=[];let reads=0,feedReads=0;
  const fetcher=async(url,init={})=>{calls.push({url,method:init.method??'GET'});
    if(url.includes('api.github.com'))return Response.json({workflow_runs:history});
    if(url.includes('adapter/health'))return Response.json({adapterId:'publisher',textProducerConfigured:true,textProvider:provider});
    if(url.endsWith('/cycles')){if(postTimeout)throw new Error('timeout');return Response.json({state:{cycle:96},source:'octopus',operationId:'op96'},{status:postStatus})}
    if(url.endsWith('public-feed'))return Response.json({world:{cycle:feedSequence[feedReads++]??feedCycle},residents:[{id:'marty'}]});
    reads++;return Response.json(reads===1?before:reads===2?intermediate??before:after);
  };return {fetcher,calls};
}
const opts=(x,env={})=>({fetcher:x.fetcher,env:{SHERLOCK_API_TOKEN:'test',...env},now,report:()=>{},wait:async()=>{}});
const posts=x=>x.calls.filter(c=>c.method==='POST').length;
test('one authorized request; exact persisted and public evidence',async()=>{const x=mock();assert.deepEqual(await tick(opts(x)),{status:'advanced',before:95,cycle:96});assert.equal(posts(x),1)});
test('skip recent decision',async()=>{const x=mock({before:make(95,'2026-12-25T23:00:00Z')});assert.equal((await tick(opts(x))).status,'recent');assert.equal(posts(x),0)});
test('no alternate model',async()=>{const x=mock({provider:'mistral'});await assert.rejects(tick(opts(x)),/text route/);assert.equal(posts(x),0)});
test('skip if another caller advances before POST',async()=>{const x=mock({intermediate:make(96)});assert.equal((await tick(opts(x))).status,'concurrent');assert.equal(posts(x),0)});
test('failure rereads D1; never retries',async()=>{const x=mock({postStatus:502,after:make(95)});await assert.rejects(tick(opts(x)),/state reread/);assert.equal(posts(x),1);assert.equal(x.calls.filter(c=>c.url.endsWith(sessionId)).length,3)});
test('timeout may have committed; never retries',async()=>{const x=mock({postTimeout:true});await assert.rejects(tick(opts(x)),/state reread/);assert.equal(posts(x),1)});
test('hold scheduled after daily failure',async()=>{const x=mock({history:[{status:'completed',conclusion:'failure',created_at:'2026-12-25T20:00:00Z'}]});assert.equal((await tick(opts(x,{GITHUB_EVENT_NAME:'schedule',GITHUB_TOKEN:'test',GITHUB_REPOSITORY:'benoitlub/blacklace-echo'}))).status,'held');assert.equal(posts(x),0);assert.equal(x.calls.length,1)});
test('no provenance, no POST',async()=>{const b=make(95);b.decisions=[];const x=mock({before:b});await assert.rejects(tick(opts(x)),/provenance/);assert.equal(posts(x),0)});
test('stale public feed fails without repeating POST',async()=>{const x=mock({feedCycle:95});await assert.rejects(tick(opts(x)),/public feed/i);assert.equal(posts(x),1)});

test('authenticated read failure reports only category and never sends POST',async()=>{let calls=0;await assert.rejects(tick({fetcher:async(_url,init)=>{calls++;assert.notEqual(init.method,'POST');return Response.json({error:'D1_ERROR daily quota exceeded private payload'}, {status:503})},env:{SHERLOCK_API_TOKEN:'test'},now,report:()=>{}}),e=>e.message==='session: HTTP 503 (quota-or-rate-limit)');assert.equal(calls,1)});

test('public cache refresh is read-only and still one POST',async()=>{const x=mock({feedSequence:[95,96]});assert.equal((await tick(opts(x))).status,'advanced');assert.equal(posts(x),1);assert.equal(x.calls.filter(c=>c.url.endsWith('public-feed')).length,2)});
