import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';mkdirSync('artifacts',{recursive:true});
// Compare the real rendered contact point with the master image coordinates.
async function shopAnchor(st){
 return st.evaluate(el=>{
  const art=el.closest('.rv-canvas').querySelector('img.rv-scene');
  const a=art.getBoundingClientRect(),b=el.getBoundingClientRect();
  return {x:b.x+b.width/2,y:b.bottom,artX:a.x+a.width*.58,artY:a.y+a.height*.67};
 });
}
function assertAnchor(a,label,tolerance=1.5){
 assert.ok(Math.abs(a.x-a.artX)<tolerance&&Math.abs(a.y-a.artY)<tolerance,label+': '+JSON.stringify(a));
}
async function institutAnchor(st,projected){
 return st.evaluate(async(el,projected)=>{
  const stage=el.parentElement,w=stage.clientWidth,h=stage.clientHeight,b=el.getBoundingClientRect(),r=stage.getBoundingClientRect();
  let artX,artY;
  if(projected){
   const mod=await import(new URL('../balade/paysage.js',location.href).href);
   const {STOPS}=await import(new URL('contract.mjs?v=2',location.href).href);
   const info=STOPS.find(s=>s.id==='parvis');const scene={index:22,keys:info.keys,z:info.z,walkTerrain:'paved',stride:1.12};
   const state={f:0,panX:parseFloat(stage.style.getPropertyValue('--look-x'))*15,panY:parseFloat(stage.style.getPropertyValue('--look-y'))*15,yaw:0,pitch:0,phase:0,motion:0,intro:0};
   const cam=mod.camera(scene,state,w/h,performance.now()/1000);
   [artX,artY]=mod.projectScenePoint(scene,cam,.48,.64,w,h);
  }else{
   const art=stage.querySelector('#scene-art'),scale=Math.max(w/art.naturalWidth,h/art.naturalHeight);
   artX=(w-art.naturalWidth*scale)/2+art.naturalWidth*scale*.48;
   artY=(h-art.naturalHeight*scale)/2+art.naturalHeight*scale*.64;
  }
  return {x:b.x+b.width/2-r.x,y:b.bottom-r.y,artX,artY,projected:el.dataset.projected};
 },projected);
}
async function swipe(page,stage,dx,dy){
 const box=await stage.boundingBox(),x=Math.round(box.x+box.width*.22),y=Math.round(box.y+box.height*.22);
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await cdp.detach();
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl']});
try{for(const viewport of [{width:393,height:851},{width:851,height:393}])for(const night of [false,true]){
 const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'reduce'});await ctx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;},night?23:12);
 await ctx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-reboot',night}}));
 await ctx.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));let external=0;page.on('request',r=>{if(r.url().includes('fee-belette-sable-sonore'))external++});
 for(const [path,site] of [['map?place=rotas&room=boutiques','rotas'],['route-institut/?phase='+(night?'night':'day')+'#parvis','institut'],['coastal-walk/?halte=1#waterfall','cascade']]){
  await page.goto(base+path);const st=page.locator('.bl-rbs-station[data-site='+site+'][data-phase='+(night?'night':'day')+']');await st.waitFor();const btn=st.getByRole('button',{name:'Ouvrir la borne Fée Belette'});await btn.locator('img').evaluate(i=>i.decode());assert.ok(await btn.locator('img').evaluate(i=>i.naturalWidth===960));
  const box=await btn.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44&&box.x+box.width>0&&box.y+box.height>0&&box.x<viewport.width&&box.y<viewport.height,JSON.stringify({site,box,viewport}));
  if(site==='rotas')assertAnchor(await shopAnchor(st),'Rotas reduced');
  if(site==='institut'){
   assertAnchor(await institutAnchor(st,false),'Institut reduced');
   const control=await page.locator('#door').boundingBox();
   assert.ok(control&&(box.x+box.width<=control.x||control.x+control.width<=box.x||box.y+box.height<=control.y||control.y+control.height<=box.y),'station must not hide entrance control');
  }
  if(site==='rotas'){const sign=await page.locator('.rv-pepin-sign').boundingBox();assert.ok(sign&&box&&(box.x+box.width<=sign.x||sign.x+sign.width<=box.x||box.y+box.height<=sign.y||sign.y+sign.height<=box.y),'station must not hide the sign');}
  const dial=page.getByRole('dialog',{name:'Borne Fée Belette'});assert.equal(await dial.isVisible(),false);assert.equal(await st.getAttribute('data-interacting'),null);await btn.tap();await dial.waitFor();assert.equal(await st.getAttribute('data-interacting'),'');await dial.locator('img').evaluate(i=>i.decode());const link=dial.getByRole('link',{name:/Commencer le Sable sonore/});assert.equal(await link.getAttribute('href'),'https://fee-belette-sable-sonore.fairy-frog-8671.chatgpt.site/#seances');assert.equal(await link.getAttribute('target'),'_blank');assert.equal(external,0);
  await dial.getByRole('button',{name:'Retour au décor'}).tap();await dial.waitFor({state:'hidden'});assert.equal(await st.getAttribute('data-interacting'),null);
  if(site==='cascade'){await page.locator('#forward-marker').tap();await page.locator('#world[data-scene=mangrove]').waitFor();assert.equal(await st.count(),0);}
  if(site==='institut'){await page.locator('#back').tap();await page.locator('#scene-art[src*="virage-"]:not([hidden])').waitFor();assert.equal(await st.count(),0);}
 }
 assert.deepEqual(errors,[]);console.log('PASS three actual RBS stations',viewport,night?'night':'day','source, gesture, outbound link and return');await ctx.close();
}
 // Full-motion mobile regression through the real Rotas -> Institut entry,
 // including walking, stop change, tactile gaze, idle and actual dialog.
 for(const [viewport,night] of [[{width:393,height:851},false],[{width:851,height:393},true]]){
  const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  await ctx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;sessionStorage.setItem('blacklace-audio','off');},night?23:12);
  await ctx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-reboot',night}}));
  await ctx.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'island/?qa=1#'+encodeURIComponent('map?place=rotas&room=hauteurs'));
  const f=page.frameLocator('#scene'),enter=page.locator('#enter');
  if(await enter.isVisible())await enter.tap();
  await f.getByRole('link',{name:'Vers l’Institut du Feuch',exact:true}).tap();
  const far=async k=>await f.locator('#scene-art[src$="/'+k+'-'+(night?'nuit':'jour')+'.webp"]:not([hidden]), #scene-art[src$="./assets/'+k+'-'+(night?'nuit':'jour')+'.webp"]:not([hidden])').first().waitFor({timeout:60000});
  const st=f.locator('.bl-rbs-station[data-site=institut]');
  await far('lisiere');await f.locator('#route[data-stop=lisiere][data-walk=walking]').waitFor();
  await f.getByRole('button',{name:'Pause',exact:true}).waitFor();assert.equal(await st.count(),0);
  await far('virage');await f.locator('#route[data-stop=virage][data-walk=walking]').waitFor();await far('parvis');
  await f.locator('.bl-rbs-station[data-site=institut][data-projected=true]').waitFor({timeout:60000});
  const initial=await institutAnchor(st,true);assertAnchor(initial,'Institut projected initial',2.5);
  await page.waitForTimeout(300);
  const idle=await institutAnchor(st,true);assert.ok(Math.hypot(idle.x-initial.x,idle.y-initial.y)<.2,'station drifting while idle');
  await swipe(page,f.locator('#route'),35,12);
  await page.waitForTimeout(250);
  const looked=await institutAnchor(st,true);assert.ok(Math.hypot(looked.x-initial.x,looked.y-initial.y)>10,'touch did not change camera');
  assertAnchor(looked,'Institut projected after touch',2.5);
  await st.evaluate(el=>{
   window._rbsDebug=[];
   for(const name of ['pointerdown','pointerup','pointercancel','lostpointercapture','click'])document.addEventListener(name,e=>window._rbsDebug.push({name,tag:e.target?.tagName,pointer:e.pointerType,id:e.pointerId,at:[e.clientX,e.clientY]}),true);
  });
  await st.getByRole('button',{name:'Ouvrir la borne Fée Belette'}).tap();
  const dial=f.getByRole('dialog',{name:'Borne Fée Belette'});
  try{await dial.waitFor({timeout:5000})}catch(err){
   console.error('RBS tap trace',await st.evaluate(el=>({events:window._rbsDebug,dialog:[...document.querySelectorAll('dialog')].map(d=>({open:d.open,label:d.getAttribute('aria-label')})),button:el.querySelector('button').getBoundingClientRect().toJSON(),interacting:el.getAttribute('data-interacting')})),errors);
   throw err;
  }
  assert.equal(await dial.getByRole('link',{name:/Commencer le Sable sonore/}).getAttribute('target'),'_blank');
  await dial.getByRole('button',{name:'Retour au décor'}).tap();await dial.waitFor({state:'hidden'});
  await f.locator('#back').tap();await far('virage');assert.equal(await st.count(),0);
  // Rotas shop has no independent moving plane: its station follows the exact
  // image overscan across the scene's existing pan/zoom interactions.
  await page.goto(base+'island/?qa=1#'+encodeURIComponent('map?place=rotas&room=boutiques'));
  if(await enter.isVisible())await enter.tap();
  const shop=f.locator('.bl-rbs-station[data-site=rotas]');
  await shop.waitFor();await page.waitForTimeout(750);
  const shopBefore=await shopAnchor(shop);assertAnchor(shopBefore,'Rotas initial');
  await swipe(page,f.locator('.rv-viewport'),viewport.width<viewport.height?-23:0,-24);
  await page.waitForTimeout(750);
  const shopAfter=await shopAnchor(shop);assertAnchor(shopAfter,'Rotas after tactile pan');
  assert.ok(Math.hypot(shopAfter.x-shopBefore.x,shopAfter.y-shopBefore.y)>5,'shop did not pan');
  assert.deepEqual(errors,[]);console.log('PASS actual mobile Institut/Rotas anchoring, walking, tactile view, rest, dialogue',viewport,night?'night':'day');
  await ctx.close();
 }
 const ctx=await browser.newContext({viewport:{width:851,height:393},reducedMotion:'no-preference'});const p=await ctx.newPage();await p.goto(base+'coastal-walk/?halte=1#waterfall');const st=p.locator('.bl-rbs-station[data-site=cascade]');await st.waitFor();await p.locator('#world [data-layer=far]:not([hidden])').waitFor();
 const delta=await st.evaluate(el=>{const stage=el.parentElement,far=stage.querySelector('[data-layer=far]'),rect=n=>n.getBoundingClientRect();const a=rect(el),b=rect(far);stage.style.setProperty('--x','.65');stage.style.setProperty('--y','.35');const c=rect(el),d=rect(far);return {dx:c.x-a.x,dy:c.y-a.y,artDx:d.x-b.x,artDy:d.y-b.y}});
 assert.ok(Math.abs(delta.dx-delta.artDx)<1&&Math.abs(delta.dy-delta.artDy)<1,JSON.stringify(delta));
 await p.goto(base+'coastal-walk/#waterfall');await p.locator('.bl-rbs-station[data-site=cascade][data-projected=true]').waitFor({state:'attached',timeout:12000});
 console.log('PASS cascade station registered to the real static art and walking camera projection');await ctx.close();
}finally{await browser.close()}
