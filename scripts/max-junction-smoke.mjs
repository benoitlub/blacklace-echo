import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const origin=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl']});
async function prepare(viewport,night,reduce){
 const c=await browser.newContext({viewport,hasTouch:true,reducedMotion:reduce});
 await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;},night?23:12);
 await c.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-reboot',night}}));
 await c.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[]}}));
 return c
}
try{
 for(const viewport of [{width:393,height:851},{width:851,height:393}])for(const night of [false,true]){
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
  const box=await p.locator('#markers button').evaluateAll(a=>a.map(e=>{let b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}}));
  assert.equal(box.length,4);for(let i=0;i<box.length;i++){let b=box[i];assert.ok(b.w>=44&&b.h>=44&&b.x>=0&&b.y>=0&&b.x+b.w<=viewport.width+1&&b.y+b.h<=viewport.height+1,JSON.stringify({viewport,b}));for(let j=i+1;j<box.length;j++){let q=box[j];assert.ok(b.x+b.w<=q.x||q.x+q.w<=b.x||b.y+b.h<=q.y||q.y+q.h<=b.y,'directions overlap')}}  
  await go('plage');await scene('plage');assert.equal(await p.locator('#wave-clip').isVisible(),false);await go('return');await scene('junction');
  await go('cote');await scene('cote');await go('coast-exit');await p.locator('#world[data-scene=coast]').waitFor();assert.match(await p.locator('#back-marker').getAttribute('href'),/max-liberty-sortie\/\?scene=cote/);
  await p.locator('#back-marker').tap();await scene('cote');await go('return');await scene('junction');
  await go('port');await scene('port');await go('port-exit');await p.locator('#scene[data-place=sortie][data-walk=idle]').waitFor();assert.match(p.url(),/petit-port-rotas/);
  await p.locator('#markers button[data-target=max-junction]').tap();await scene('port');await go('return');await scene('junction');await go('return');await p.locator('.max-visit').waitFor();
  assert.deepEqual(errors,[]);console.log('PASS three actual branches and reciprocal paths',viewport,phase);await c.close()
 }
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
 await p.waitForTimeout(360);
 const during=await p.locator('#stage').evaluate(e=>({progress:+e.dataset.walkProgress,camera:+e.dataset.cameraX,scene:e.dataset.scene}));
 assert.ok(during.progress>prior.progress+.025,'progress continues during actual touch drag: '+JSON.stringify({prior,during}));
 assert.ok(during.camera<prior.camera-25,'the painted camera turns in the port convention');
 assert.equal(during.scene,'junction','a swipe cannot choose a path');
 await touch('touchEnd',550,250);
 await p.locator('#stage[data-scene=plage][data-walk=idle]').waitFor({timeout:15000});
 assert.ok(await p.locator('#wave-clip').isVisible());assert.ok(await p.locator('#cloud-clip').isVisible());
 assert.notEqual(await p.locator('#wave').evaluate(e=>getComputedStyle(e).animationName),'none');
 await p.locator('#markers button[data-target=return]').tap();await p.locator('#stage[data-scene=junction][data-walk=idle]').waitFor({timeout:15000});
 console.log('PASS animated walking, real localized beach texture and return');await c.close()
}finally{await browser.close()}
