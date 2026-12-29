import {PORSA_GEOMETRY,PORSA_BRANCHES,porsaDepth} from "../public/porsa-rotas/route.js";
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from '@playwright/test';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
mkdirSync('artifacts',{recursive:true});

// Calibration: distinct paths, non-flat and bounded optical depth.
for(const art of Object.keys(PORSA_GEOMETRY)){
 const near=porsaDepth(art,.1,.86)[0],far=porsaDepth(art,.65,.14)[0];assert.ok(near>far+.045,art);
 for(let x=0;x<=1;x+=.05)for(let y=0;y<=1;y+=.05){const [depth,wind]=porsaDepth(art,x,y);assert.ok(depth>=.035&&depth<=.171&&wind>=0&&wind<=.8)}
 assert.ok(PORSA_GEOMETRY[art].time>=12&&PORSA_GEOMETRY[art].time<=14);
}
assert.equal(new Set(Object.values(PORSA_BRANCHES).map(b=>JSON.stringify(b.keys))).size,4);
try {
 for(const [width,height,night] of [[390,844,false],[844,390,true]]) {
  const c=await b.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;sessionStorage.setItem('blacklace-audio','off');},night?23:12);
  await c.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night}}));
  await c.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
  await c.route('**/api/sherlock/visitor-count',r=>r.request().method()==='POST'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*'}}):r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:0,sessions:0}}));
  await c.route('https://www.googletagmanager.com/**',r=>r.abort());
  await c.route('https://www.google-analytics.com/**',r=>r.abort());
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'port/');
  const f=p.frameLocator('#scene');
  await f.locator('#arrival-intro').tap();await f.locator('#enter-without-camera').tap();await f.locator('#walk-to-mj').tap();
  await f.locator('#mj-exterior-explore').tap();
  const marker=f.getByRole('button',{name:'Vers le rond-point ↗',exact:true});await marker.waitFor();
  assert.match(await marker.getAttribute('data-destination'),/porsa-rotas\/#quai$/);
  await marker.tap();
  const spot=async id=>{await f.locator('#porsa[data-place="'+id+'"][data-walk=idle]').waitFor();await f.locator('#porsa-art').evaluate(i=>i.decode());};
  await spot('quai');
  assert.match(await f.locator('#porsa-art').getAttribute('src'),new RegExp('quai-'+(night?'nuit':'jour')+'\\.webp'));
  assert.equal(await f.locator('.rotas-visit').count(),0);
  await f.getByRole('button',{name:'Suivre le quai',exact:true}).tap();await spot('rond');
  assert.match(await f.locator('#porsa-art').getAttribute('src'),new RegExp('rond-point-'+(night?'nuit':'jour')+'\\.webp'));
  const all=await f.locator('#porsa-choices button').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {id:el.dataset.target,x:r.x,y:r.y,w:r.width,h:r.height};}));
  assert.deepEqual(all.map(a=>a.id),['institut','rotas','petit-port','plage']);
  for(const a of all){assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=width+1&&a.y+a.h<=height+1&&a.h>=44,JSON.stringify(a));for(const d of all)if(a.id!==d.id)assert.ok(a.x+a.w<=d.x||d.x+d.w<=a.x||a.y+a.h<=d.y||d.y+d.h<=a.y,JSON.stringify([a,d]));}
  await p.screenshot({path:'artifacts/porsa-rond-'+width+'x'+height+'.png'});
  // Left: real exterior route, then inside the hall, with the reciprocal way back.
  await f.getByRole('button',{name:'Institut du Feuch',exact:true}).tap();
  const far=async k=>await f.locator('#scene-art[src*="'+k+'-"]:not([hidden])').waitFor();
  for(const stop of ['lisiere','virage','parvis']){await far(stop);if(stop!=='parvis')await f.locator('#walk').tap();}
  await f.locator('#door').tap();
  await f.getByRole('link',{name:'Retour au parvis',exact:true}).tap();
  await far('parvis');await f.locator('#back').tap();await far('virage');await f.locator('#back').tap();await far('lisiere');
  await f.getByRole('link',{name:'Revenir au rond-point',exact:true}).tap();await spot('rond');
  // Right: small port (not the village) and reciprocal return.
  await f.getByRole('button',{name:'Petit port de Rotas',exact:true}).tap();
  await f.locator('#scene[data-place=sortie][data-walk=idle]').waitFor();
  assert.equal(await f.locator('.rotas-visit').count(),0);
  const returnToRond=f.getByRole('button',{name:'Retour au rond-point',exact:true});await returnToRond.waitFor();await returnToRond.tap();await spot('rond');
  // Straight: only now can Rotas be entered.
  await f.getByRole('button',{name:'Rotas',exact:true}).tap();await f.locator('.rotas-visit[data-scene=square]').waitFor();
  await f.getByRole('link',{name:'← Rond-point de Porsa Rotas',exact:true}).tap();await spot('rond');
  await f.getByRole('button',{name:'Plage de Max Liberty',exact:true}).tap();await spot('plage');
  await f.getByRole('button',{name:'Longer le sable vers Max Liberty',exact:true}).tap();await f.locator('.max-visit').waitFor();
  await f.getByRole('link',{name:'↙ Plage de Porsa',exact:true}).tap();await spot('plage');await f.locator('#porsa-back').tap();await spot('rond');
  await f.locator('#porsa-back').tap();await spot('quai');await f.locator('#porsa-back').tap();await f.locator('#port[data-phase=explore]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,night?'nuit':'jour','guérite → quai → rond-point (3 branches + plage, retours réciproques)');
  await c.close();
 }
 // Normal motion: actual shared camera advances, pauses and allows independent gaze.
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true});
 await c.addInitScript(()=>sessionStorage.setItem('blacklace-audio','off'));
 await c.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:false}}));
 const p=await c.newPage();
 await p.goto(base+'porsa-rotas/?phase=day#quai');await p.locator('#porsa[data-walk=walking]').waitFor();
 await p.getByRole('button',{name:'Rejoindre le rond-point maintenant',exact:true}).waitFor();
 await p.waitForFunction(()=>Number(document.querySelector('#porsa').dataset.progress)>.025&&document.querySelector('#porsa').dataset.painter==='true',null,{timeout:35000});
 const before=await p.locator('#porsa').getAttribute('data-progress');
 const cdp=await c.newCDPSession(p);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:165,y:260}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:235,y:260}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.ok(Math.abs(Number(await p.locator('#porsa').getAttribute('data-look-x')))>10);
 const pause=p.locator('#porsa-pause');
 const assertPause=async()=>{
  await p.waitForFunction(()=>document.querySelector('#porsa-pause').textContent==='Reprendre'&&document.querySelector('#porsa-pause').getAttribute('aria-pressed')==='false');
  const held=await p.locator('#porsa').getAttribute('data-progress');
  await p.waitForTimeout(500);assert.equal(await p.locator('#porsa').getAttribute('data-progress'),held);
  return held;
 };
 const assertResume=()=>p.waitForFunction(()=>document.querySelector('#porsa-pause').textContent==='Pause'&&document.querySelector('#porsa-pause').getAttribute('aria-pressed')==='true');
 await pause.tap();const paused=await assertPause();
 assert.ok(Number(paused)>=Number(before));
 // Preserve the native keyboard and mouse controls after a tactile drag.
 await pause.press('Space');await assertResume();
 await pause.click();await assertPause();
 await pause.tap();await assertResume();
 await p.locator('#porsa[data-place=rond][data-walk=idle]').waitFor({timeout:90000});await p.locator('#porsa-art').evaluate(i=>i.decode());
 await p.locator('#porsa-back').tap();
 await p.locator('#porsa[data-place=quai][data-walk=idle]').waitFor();
 await p.waitForTimeout(500);
 assert.equal(await p.locator('#porsa').getAttribute('data-progress'),'0.000','return does not auto-loop');
 await p.getByRole('button',{name:'Suivre le quai',exact:true}).tap();
 await p.locator('#porsa[data-walk=walking]').waitFor();
 await p.getByRole('button',{name:'Rejoindre le rond-point maintenant',exact:true}).tap();
 await p.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
 await p.locator('[data-target=plage]').tap();
 await p.locator('[data-target=plage]').tap();
 await p.locator('#porsa[data-place=plage][data-walk=walking]').waitFor();
 await p.getByRole('button',{name:'Rejoindre Max Liberty maintenant',exact:true}).waitFor();
 console.log('PASS automatic walking camera, independent gaze, pause/resume, direct route and no return loop');
 await c.close();
} finally {await b.close()}
