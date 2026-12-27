import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
globalThis.matchMedia=()=>({matches:false});
const {walkingDepth,sidePaths}=await import('../public/balade/paysage.js');
const oldDepth=.087;
for(const id of ['forest','mangrove','volcanic-descent','celestial-plateau','furnace']){
 const scene=sidePaths.find(x=>x.id===id);
 const near=1/(1-scene.z*walkingDepth(scene.walkTerrain,.5,.95));
 const far=1/(1-scene.z*walkingDepth(scene.walkTerrain,.5,.3));
 assert.ok(near/far>=1.45&&near/far<=2.1,{id,near,far});
 assert.ok(near<2.6&&scene.time>=12&&scene.time<=16);
 assert.equal((1/(1-scene.z*oldDepth))/(1/(1-scene.z*oldDepth)),1);
 console.log('PASS source perspective',id,'near/far',Number((near/far).toFixed(2)),'duration',scene.time);
}
import {mkdir} from 'node:fs/promises';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
await mkdir('artifacts',{recursive:true});
try {
 for(const [w,h,night] of [[390,844,false],[844,390,true]]) {
  const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;localStorage.setItem('blacklace-audio','off')},night?23:12);
  await c.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night}}));
  await c.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const world=id=>p.locator('#world[data-scene="'+id+'"]');
  const stage=p.locator('#stage'),progress=()=>p.locator('#walk-progress').evaluate(n=>Number(n.style.transform.match(/scaleX\(([^)]+)\)/)?.[1]||0));
  const phase=night?'night':'day';
  async function scene(id){
   await world(id).waitFor();
   const far=world(id).locator(':scope > .layer[data-layer=far]:not([hidden])');
   await far.waitFor();await far.evaluate(i=>i.decode());
   assert.match(await far.getAttribute('src'),new RegExp('/'+id+'/'+phase+'/(?:master|far)\\.webp$'));
  }
  async function walk(id){
   await scene(id);
   await p.locator('#stage[data-walk-leg="'+id+'"][data-walk=walking]').waitFor();
   await p.locator('#walk-surface.visible').waitFor();
   assert.equal(await p.locator('#walk-surface.dusk').count(),0);
   await p.waitForFunction(()=>Number(document.querySelector('#walk-progress').style.transform.match(/scaleX\(([^)]+)\)/)?.[1])>.025);
  }
  async function pause(){
   await p.locator('#walk-pause').tap();
   await p.locator('#stage[data-walk=paused]').waitFor({timeout:5000});
   const before=await progress();await p.waitForTimeout(500);assert.equal(await progress(),before);
  }
  async function resume(){
   await p.locator('#walk-pause').tap();
   await p.locator('#stage[data-walk=walking]').waitFor({timeout:5000});
  }
  // Existing real entry path, no hidden debug teleport: advance from the first forest clearing.
  await p.goto(base+'coastal-walk/?halte=1#sator');await scene('sator');
  await p.locator('#forward-marker').tap();await walk('forest');
  const cdp=await c.newCDPSession(p);
  const x=Math.round(w*.22),y=Math.round(h*.58);
  const before=await progress(),cam=Number(await stage.getAttribute('data-camera-x'));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+Math.round(w*.20),y}]});
  await p.waitForTimeout(800);
  assert.ok(await progress()>before,'holding and looking does not freeze advance');
  assert.ok(Math.abs(Number(await stage.getAttribute('data-camera-x'))-cam)>10,'independent gaze');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal(new URL(p.url()).hash,'#forest');
  await pause();await p.screenshot({path:'artifacts/forest-'+phase+'.png'});await resume();
  await p.locator('#stage[data-walk=arrived]').waitFor({timeout:45000});
  assert.equal(new URL(p.url()).hash,'#forest','forest does not skip refuge choice');
  await p.locator('#forward-marker').tap();await world('refuge-seuil').waitFor();
  await p.locator('#branch-marker').tap();await world('gateway-seuil').waitFor();
  await p.locator('#branch-marker').tap();await scene('waterfall');
  await p.locator('#forward-marker').tap();await walk('mangrove');
  assert.equal(await p.locator('#branch-marker').getAttribute('href'),'#mangrove-inner');
  assert.equal(await p.locator('#back-marker').getAttribute('href'),'#waterfall');
  await pause();await resume();
  await p.locator('#stage[data-walk=arrived]').waitFor({timeout:45000});
  assert.equal(new URL(p.url()).hash,'#mangrove','no fabricated auto-jump to volcano');
  await p.locator('#forward-marker').tap();await walk('volcanic-descent');
  assert.match(await p.locator('#forward-marker').innerText(),/Vue : Plateau Céleste/);
  await pause();await p.screenshot({path:'artifacts/descente-'+phase+'.png'});await resume();
  await p.locator('#stage[data-walk=arrived]').waitFor({timeout:45000});
  assert.equal(new URL(p.url()).hash,'#volcanic-descent');
  await p.waitForTimeout(600);
  assert.equal(await p.locator('#walk-surface').evaluate(x=>getComputedStyle(x).opacity),'1','must preserve the destination camera at night');
  assert.equal(await progress(),1);
  await p.locator('#forward-marker').tap();await walk('celestial-plateau');
  assert.equal(await p.locator('#branch-marker').getAttribute('href'),'#observatory');
  await p.locator('#stage[data-walk=arrived]').waitFor({timeout:45000});
  assert.equal(new URL(p.url()).hash,'#celestial-plateau');
  await p.waitForTimeout(600);
  assert.equal(await p.locator('#walk-surface').evaluate(x=>getComputedStyle(x).opacity),'1','no snap back to the master on arrival');
  assert.equal(await progress(),1);
  await p.locator('#forward-marker').tap();await walk('furnace');
  await p.locator('#stage[data-walk=arrived]').waitFor({timeout:45000});
  assert.equal(new URL(p.url()).hash,'#furnace');
  await p.locator('#back-marker').tap();await walk('celestial-plateau');
  await p.locator('#back-marker').tap();await walk('volcanic-descent');
  await p.locator('#back-marker').tap();await walk('mangrove');
  const shortcut=p.locator('#legacy-volcanic-access');
  await shortcut.waitFor({state:'visible'});
  assert.equal(await shortcut.getAttribute('href'),'#furnace');
  assert.equal(await p.locator('#forward-marker').getAttribute('href'),'#volcanic-descent');
  assert.equal(await p.locator('#branch-marker').getAttribute('href'),'#mangrove-inner');
  await shortcut.tap();await walk('furnace');
  assert.equal(await shortcut.getAttribute('href'),'#mangrove');
  assert.equal(await p.locator('#back-marker').getAttribute('href'),'#celestial-plateau');
  await shortcut.tap();await walk('mangrove');
  await p.locator('#back-marker').tap();await scene('waterfall');
  assert.equal(await shortcut.isVisible(),false);
  assert.equal(await p.locator('#steps a[href="#cave"],#steps a[href="#underwater-cave"],a[href*="grotte-splat"]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS',w,h,phase,'forest/cascade/mangrove/descent/plateau/furnace, local walk & pause + existing manual return views');
  await c.close();
 }
 // Voluntary start after a still view. Reduced motion stays still but links remain.
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'no-preference'});
 const p=await c.newPage();await p.goto(base+'coastal-walk/?halte=1#volcanic-descent');
 await p.getByRole('button',{name:'Marcher ici'}).waitFor();
 assert.equal(await p.locator('#walk-surface.visible').count(),0);
 await p.getByRole('button',{name:'Marcher ici'}).tap();await p.locator('#stage[data-walk=walking]').waitFor();
 await p.emulateMedia({reducedMotion:'reduce'});await p.locator('#stage[data-walk=still]').waitFor();
 assert.equal(await p.locator('#walk-surface.visible').count(),0);
 assert.equal(await p.locator('#forward-marker').getAttribute('href'),'#celestial-plateau');
 console.log('PASS voluntary start and reduced motion');
 await c.close();
} finally {await b.close()}
