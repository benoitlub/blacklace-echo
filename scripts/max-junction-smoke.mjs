import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const origin=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const captures=process.env.MAX_JUNCTION_CAPTURES;
if(captures)mkdirSync(captures,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl']});
async function prepare(viewport,night,reduce){
 const c=await browser.newContext({viewport,hasTouch:true,reducedMotion:reduce});
 await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;},night?23:12);
 await c.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-reboot',night}}));
 await c.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[]}}));
 return c
}
try{
 for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1640,height:720}])for(const night of [false,true]){
  const c=await prepare(viewport,night,'reduce'),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const phase=night?'night':'day';
  await p.goto(origin+'map?place=max');await p.locator('.max-coast-marker').tap();
  async function scene(id){
   await p.locator('#stage[data-scene='+id+'][data-phase='+phase+'][data-walk=idle]').waitFor();
   let im=p.locator('#decor');await im.evaluate(i=>i.decode());assert.ok(await im.evaluate(i=>i.naturalWidth===1024&&i.naturalHeight===576));
   assert.match(await im.getAttribute('src'),new RegExp(id+'-'+phase+'\\.webp$'));
  }
  async function go(target){await p.locator('#markers button[data-target='+target+']').tap()}
  await scene('junction');
  async function framing(place){
   const screen=await p.locator('#decor').evaluate(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,fit:getComputedStyle(e).objectFit}});
   const isPortrait=viewport.height>viewport.width;
   assert.equal(screen.fit,'cover');
   assert.ok(Math.abs(screen.w-viewport.width)<2);
   assert.ok(Math.abs(screen.h-(isPortrait?viewport.height:viewport.height))<2);
   assert.equal(await p.locator('#markers .direction').count(),await p.locator('#markers button').count());
   assert.ok(await p.locator('#markers .direction').count()>=1);
   assert.equal(await p.locator('#markers .direction').first().evaluate(e=>getComputedStyle(e).animationName),'none');
   if(captures)await p.screenshot({path:captures+'/'+place+'-'+phase+'-'+viewport.width+'.png'});
  }
  await framing('junction');
  const box=await p.locator('#markers button').evaluateAll(a=>a.map(e=>{let b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}}));
  assert.equal(box.length,4);for(let i=0;i<box.length;i++){let b=box[i];assert.ok(b.w>=44&&b.h>=44&&b.x>=0&&b.y>=0&&b.x+b.w<=viewport.width+1&&b.y+b.h<=viewport.height+1,JSON.stringify({viewport,b}));for(let j=i+1;j<box.length;j++){let q=box[j];assert.ok(b.x+b.w<=q.x||q.x+q.w<=b.x||b.y+b.h<=q.y||q.y+q.h<=b.y,'directions overlap')}}  
  await go('plage');await scene('plage');await framing('plage');assert.equal(await p.locator('#wave-clip').isVisible(),false);await go('return');await scene('junction');
  await go('cote');await scene('cote');await framing('cote');await go('coast-exit');await p.locator('#world[data-scene=coast]').waitFor();assert.match(await p.locator('#back-marker').getAttribute('href'),/max-liberty-sortie\/\?scene=cote/);
  await p.locator('#back-marker').tap();await scene('cote');await go('return');await scene('junction');
  await go('port');await scene('port');await framing('port');await go('port-exit');await p.locator('#scene[data-place=sortie][data-walk=idle]').waitFor();assert.match(p.url(),/petit-port-rotas/);
  await p.locator('#markers button[data-target=max-junction]').tap();await scene('port');await go('return');await scene('junction');await go('return');await p.locator('.max-visit').waitFor();
  assert.deepEqual(errors,[]);console.log('PASS three actual branches and reciprocal paths',viewport,phase);await c.close()
 }
 const narrow=await prepare({width:390,height:844},false,'no-preference'),phone=await narrow.newPage();
 await phone.goto(origin+'map?place=max');await phone.locator('.max-coast-marker').tap();
 await phone.locator('#stage[data-scene=junction][data-walk=idle]').waitFor();
 assert.notEqual(await phone.locator('.direction-label').first().evaluate(e=>getComputedStyle(e).animationName),'none');
 await phone.locator('#view').focus();
 await phone.keyboard.press('ArrowRight');
 assert.notEqual(await phone.locator('#decor').evaluate(e=>getComputedStyle(e).objectPosition),'50% 50%');
 await phone.keyboard.press('Home');
 const touchPanel=await narrow.newCDPSession(phone);
 for(const [type,points] of [['touchStart',[{x:285,y:325}]],['touchMove',[{x:140,y:325}]],['touchEnd',[]]])await touchPanel.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 assert.notEqual(await phone.locator('#decor').evaluate(e=>getComputedStyle(e).objectPosition),'50% 50%');
 assert.equal(await phone.locator('#stage').getAttribute('data-scene'),'junction');
 assert.equal(await phone.locator('#stage').getAttribute('data-walk'),'idle');
 await phone.locator('#markers button[data-target=cote]').focus();
 await phone.keyboard.press('Enter');
 await phone.locator('#stage[data-scene=cote][data-walk=idle]').waitFor({timeout:35000});
 // Explicitly cover the user-reported portrait night beach/port scenes
 // with real motion enabled. Original master dimensions are unchanged.
 for(const phase of ['day','night'])for(const id of ['plage','port']){
  await phone.goto(origin+'max-liberty-sortie/?phase='+phase+'&scene='+id);
  await phone.locator('#stage[data-scene='+id+'][data-phase='+phase+'][data-walk=idle]').waitFor();
  await phone.locator('#decor').evaluate(i=>i.decode());
  const initial=await phone.locator('#decor').evaluate(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,fit:getComputedStyle(e).objectFit,pos:getComputedStyle(e).objectPosition}});
  assert.equal(initial.fit,'cover');assert.ok(Math.abs(initial.w-390)<2&&Math.abs(initial.h-844)<2,JSON.stringify(initial));
  assert.equal(await phone.locator('#fill').isVisible(),false);
  assert.equal(await phone.locator('#markers .direction').count(),2);
  assert.notEqual(await phone.locator('.direction-label').first().evaluate(e=>getComputedStyle(e).animationName),'none');
  const controls=await phone.locator('#markers button').evaluateAll(a=>a.map(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}}));
  assert.equal(controls.length,2);for(const b of controls)assert.ok(b.w>=44&&b.h>=44&&b.x>=0&&b.y>=0&&b.x+b.w<=390&&b.y+b.h<=844,JSON.stringify(b));
  const touch=await narrow.newCDPSession(phone);
  for(const [type,points] of [['touchStart',[{x:270,y:320}]],['touchMove',[{x:155,y:320}]],['touchEnd',[]]])await touch.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  assert.notEqual(await phone.locator('#decor').evaluate(e=>getComputedStyle(e).objectPosition),initial.pos);
  assert.equal(await phone.locator('#stage').getAttribute('data-scene'),id);
  if(id==='plage'){
   assert.equal(await phone.locator('#wave-clip').isVisible(),true);
   assert.equal(await phone.locator('#cloud-clip').isVisible(),phase==='day');
   const align=await phone.locator('#wave-clip').evaluate(e=>{const r=e.getBoundingClientRect(),d=document.querySelector('#decor'),a=d.getBoundingClientRect(),pct=parseFloat(getComputedStyle(d).objectPosition)/100;return {x:r.x,expected:a.x+(a.width-r.width)*pct,h:r.height,ah:a.height}});
   assert.ok(Math.abs(align.x-align.expected)<2&&Math.abs(align.h-align.ah)<2,JSON.stringify(align));
  }
  if(captures)await phone.screenshot({path:captures+'/'+id+'-'+phase+'-portrait-active.png'});
  await touch.detach();
 }
 await narrow.close();
 const wide=await prepare({width:1640,height:720},false,'no-preference'),land=await wide.newPage();
 await land.goto(origin+'map?place=max');await land.locator('.max-coast-marker').tap();
 await land.locator('#stage[data-scene=junction][data-walk=idle]').waitFor();
 await land.locator('#view').focus();await land.keyboard.press('ArrowDown');
 assert.notEqual(await land.locator('#decor').evaluate(e=>getComputedStyle(e).objectPosition),'50% 50%');
 await land.keyboard.press('Home');
 const wideTouch=await wide.newCDPSession(land);
 for(const [type,points] of [['touchStart',[{x:800,y:220}]],['touchMove',[{x:800,y:100}]],['touchEnd',[]]])await wideTouch.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 assert.notEqual(await land.locator('#decor').evaluate(e=>getComputedStyle(e).objectPosition),'50% 50%');
 assert.equal(await land.locator('#stage').getAttribute('data-scene'),'junction');
 await wide.close();
 const c=await prepare({width:851,height:393},false,'no-preference'),p=await c.newPage();
 await p.goto(origin+'max-liberty-sortie/?phase=day');await p.locator('#stage[data-walk=idle]').waitFor();
 await p.locator('#markers button[data-target=plage]').tap();await p.locator('#stage[data-walk=walking]').waitFor();
 assert.ok(await p.locator('#vista').evaluate(c=>c.width>0&&c.height>0));
 // A real held touchscreen gesture must move the live camera while distance advances.
 const cdp=await c.newCDPSession(p);
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 await p.waitForFunction(()=>Number(document.querySelector('#stage').dataset.walkProgress)>.03);
 await touch('touchStart',280,250);
 const prior=await p.locator('#stage').evaluate(e=>({progress:+e.dataset.walkProgress,camera:+e.dataset.cameraX}));
 await touch('touchMove',550,250);
 await p.waitForTimeout(800);
 const during=await p.locator('#stage').evaluate(e=>({progress:+e.dataset.walkProgress,camera:+e.dataset.cameraX,scene:e.dataset.scene}));
 assert.ok(during.progress>prior.progress+.025,'progress continues during actual touch drag: '+JSON.stringify({prior,during}));
 assert.ok(during.camera<prior.camera-25,'the painted camera turns in the port convention');
 assert.equal(during.scene,'junction','a swipe cannot choose a path');
 await touch('touchEnd',550,250);
 await p.locator('#stage[data-scene=plage][data-walk=idle]').waitFor({timeout:35000});
 assert.ok(await p.locator('#wave-clip').isVisible());assert.ok(await p.locator('#cloud-clip').isVisible());
 assert.notEqual(await p.locator('#wave').evaluate(e=>getComputedStyle(e).animationName),'none');
 await p.locator('#markers button[data-target=beach-walk]').tap();
 await p.waitForFunction(()=>Number(document.querySelector('#stage').dataset.walkProgress)>.04);
 await p.getByRole('button',{name:'Pause',exact:true}).tap();
 await p.locator('#stage[data-paused=true]').waitFor();
 const stopped=await p.locator('#stage').getAttribute('data-walk-progress');
 await p.waitForTimeout(500);
 assert.equal(await p.locator('#stage').getAttribute('data-walk-progress'),stopped);
 await p.getByRole('button',{name:'Reprendre',exact:true}).tap();
 await p.locator('#stage[data-walk-finished=true][data-scene=plage]').waitFor({timeout:35000});
 await p.getByRole('button',{name:'Retour à la bifurcation',exact:true}).tap();
 await p.locator('#stage[data-scene=junction][data-walk=idle]').waitFor({timeout:35000});
 console.log('PASS animated walking, real localized beach texture and return');await c.close()
}finally{await browser.close()}
