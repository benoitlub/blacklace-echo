import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';
const root=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/',out=process.env.WILDLIFE_ARTIFACTS||'artifacts/forest-wildlife';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try {
 for(const [name,viewport,hour] of [['SATOR-jour',{width:1280,height:720},12],['SATOR-nuit',{width:851,height:393},23],['Foret-portrait',{width:393,height:851},23]]) {
  const cx=await browser.newContext({viewport,hasTouch:viewport.width!==1280,isMobile:viewport.width!==1280});
  await cx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;sessionStorage.setItem('blacklace-audio','off');},hour);
  await cx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==new URL(root).origin)return u.pathname.includes('/api/')?r.fulfill({json:{entries:[],residents:[],phase:'phase-signal',scope:'local',world:{hour,cycle:1,feuch:0}},headers:{'access-control-allow-origin':'*'}}):r.abort();if(/\.(ogg|mp3|wav|bin)$/.test(u.pathname))return r.abort();return r.continue()});
  const p=await cx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));const scene=name.startsWith('Foret')?'forest':'sator';
  await p.goto(root+'island/?qa=1#'+encodeURIComponent('coastal-walk/?halte=1&faune=etude#'+scene));await p.locator('#enter').click();
  const f=p.frames().find(f=>f.url().includes('/coastal-walk/'));await f.waitForFunction(()=>window.blacklaceWildlifeStudy?.snapshot().active);
  const snap=()=>f.evaluate(()=>window.blacklaceWildlifeStudy.snapshot());let small=false,large=false,animal=false,flies=false,hidden=false;
  for(let i=0;i<28;i++){await p.waitForTimeout(500);const s=await snap();if(!small&&s.eyes.some(e=>e.kind==='pair'&&e.opacity>.8&&e.open>.8)){small=true;await p.screenshot({path:out+'/'+name+'-yeux.png'});}
   if(!large&&s.eyes.some(e=>e.kind==='single'&&e.opacity>.8&&e.open>.8)){large=true;await p.screenshot({path:out+'/'+name+'-grand-oeil.png'});}
   if(!animal&&s.creature&&s.animalOpacity>.85){animal=true;await p.screenshot({path:out+'/'+name+'-feulette.png'});}
   flies ||=s.flies.length>0;hidden ||=s.flies.length<3;
   if(i===2||i===6||i===12||i===19)console.log(name,i,s);
  }
  assert.ok(small&&large&&flies&&hidden);if(scene==='sator')assert.ok(animal);
  const pos=await f.locator('[data-forest-wildlife]').evaluateAll(cs=>cs.map(c=>({pointer:getComputedStyle(c).pointerEvents,next:c.nextElementSibling?.dataset.layer})));
  assert.deepEqual(pos,[{pointer:'none',next:'middle'},{pointer:'none',next:'near'}]);
  await p.emulateMedia({reducedMotion:'reduce'});await f.waitForFunction(()=>window.blacklaceWildlifeStudy.snapshot().reduced);
  const stationary=await snap();await p.waitForTimeout(450);assert.deepEqual(await snap(),stationary);assert.equal(stationary.flies.length,0);assert.equal(stationary.creature,false);
  assert.ok(await f.locator('#forward-marker').isVisible());await p.evaluate(()=>window.blacklaceImmersion.navigate('coastal-walk/?halte=1&faune=etude#furnace'));await f.waitForFunction(()=>window.blacklaceWildlifeStudy.snapshot().scene==='furnace');assert.equal((await snap()).active,false);
  assert.deepEqual(errors,[]);if(name==='SATOR-jour'){await p.goto(root+'island/?qa=1#'+encodeURIComponent('coastal-walk/?halte=1#sator'));await p.frameLocator('#scene').locator('#world[data-scene=sator]').waitFor();await p.waitForTimeout(500);assert.equal(await p.frameLocator('#scene').locator('[data-forest-wildlife]').count(),0,'normal route remains unchanged');}console.log('PASS',name);await cx.close();
 }
}finally{await browser.close()}

