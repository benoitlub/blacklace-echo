import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
 for(const [name,width,height]of[['mobile',393,851],['desktop',1440,900]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference',timezoneId:'Europe/Paris'});
  let polls=0,externalWrites=0;let payload={phase:'phase-feuch',night:false,sky:'eclaircie',skyUpdatedAt:new Date().toISOString()};
  // No real service writes during tests. Existing GETs are stubbed only; not a claim about live weather.
  await context.route('**/*',route=>{const req=route.request(),url=req.url();if(url.startsWith(new URL(base).origin+'/'))return route.continue();if(url.includes('/api/aloisia/ambience')){polls++;return route.fulfill({json:payload});}if(url.includes('/api/sherlock/public-feed'))return route.fulfill({json:{entries:[],residents:[],world:{hour:12,feuch:0}}});if(req.method()!=='GET')externalWrites++;return route.abort();});
  await context.addInitScript(()=>{
   const original=WebGL2RenderingContext.prototype.drawArrays;let number=0;
   WebGL2RenderingContext.prototype.drawArrays=function(...args){const result=original.apply(this,args);const canvas=this.canvas;if(canvas?.classList?.contains('rv-livingfx-water')){number++;if(number===1||number%8===0){const w=canvas.width,h=canvas.height,b=new Uint8Array(w*h*4);this.readPixels(0,0,w,h,this.RGBA,this.UNSIGNED_BYTE,b);let hash=2166136261,alpha=0;for(let i=0;i<b.length;i+=4){if(b[i+3]){alpha++;hash=Math.imul(hash^b[i],16777619);hash=Math.imul(hash^b[i+1],16777619);hash=Math.imul(hash^b[i+2],16777619);}}const protectedPixel=b[((Math.floor(h*.12))*w+Math.floor(w*.5))*4+3];window.__waterProof??=[];window.__waterProof.push({number,hash,alpha,w,h,protectedPixel,err:this.getError()});if(window.__waterProof.length>30)window.__waterProof.shift();}}return result;};
  });
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'map?place=rotas&room=cote');await page.locator('.rotas-visit[data-scene="coast"]').waitFor();await page.locator('img.rv-scene').first().waitFor();assert.equal(await page.locator('.rv-livingfx-water').count(),0,'no opt-in: no canvas');
  const startPolls=polls;
  await page.goto(base+'map?place=rotas&room=cote&livingfx=1');
  await page.locator('.rotas-visit[data-scene="coast"]').waitFor();const water=page.locator('.rv-livingfx-water');await water.waitFor({state:'attached'});await page.waitForFunction(()=>window.__waterProof?.length>=2,{},{timeout:90000});
  const proof=await page.evaluate(()=>window.__waterProof);assert.ok(proof.every(p=>p.alpha>100&&p.alpha<p.w*p.h*.12&&p.protectedPixel===0&&p.err===0));assert.notEqual(proof[0].hash,proof.at(-1).hash,'actual water pixels animate');assert.equal(await water.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  assert.ok((await page.locator('img.rv-scene').first().getAttribute('src')).endsWith('/assets/rotas/coast.webp'));await page.waitForFunction(()=>Number(document.querySelector('.rv-livingfx-water')?.dataset.waterSea)>1.3);assert.ok(Number(await water.getAttribute('data-water-cover'))<.4);assert.equal(await water.getAttribute('data-water-night'),'false');
  assert.ok(polls-startPolls<=2,'no new polling loop');
  await page.screenshot({path:`artifacts/rotas-coast-water-${name}.png`});
  // Exercise the existing event consumed by the module without waiting for a real remote clock.
  await page.evaluate(()=>document.querySelector('.rv-viewport').dispatchEvent(new CustomEvent('blacklace:ambience',{detail:{phase:'phase-reboot',sea:.62,wind:.55,sky:'cumulus',night:true}})));
  await page.waitForFunction(()=>document.querySelector('.rv-livingfx-water')?.dataset.waterNight==='true');await page.waitForFunction(()=>Number(document.querySelector('.rv-livingfx-water')?.dataset.waterSea)<.9,{},{timeout:25000});assert.ok(Number(await water.getAttribute('data-water-cover'))>1);
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('.rv-livingfx-water')?.dataset.waterStatus==='reduced');const frozen=await water.getAttribute('data-water-frame');await page.waitForTimeout(500);assert.equal(await water.getAttribute('data-water-frame'),frozen);assert.equal(await water.evaluate(e=>getComputedStyle(e).visibility),'hidden');await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(()=>document.querySelector('.rv-livingfx-water')?.dataset.waterStatus==='active');
  // Canonical routes, not new teleport links; the canvas unmounts and remounts with the scene.
  const go=async(label,id)=>{await page.locator('.rv-paths summary').click();await page.getByRole('navigation',{name:'Étapes de la promenade'}).getByRole('button',{name:label,exact:true}).click();await page.locator(`.rotas-visit[data-scene="${id}"]`).waitFor();};
  await go('Marché','market');await water.waitFor({state:'detached'});await go('La place','square');await water.waitFor({state:'attached'});await page.waitForFunction(()=>Number(document.querySelector('.rv-livingfx-water')?.dataset.waterFrame)>1);assert.ok((await page.locator('img.rv-scene').first().getAttribute('src')).endsWith('/assets/rotas/square.webp'));await page.screenshot({path:`artifacts/rotas-square-water-${name}.png`});
  await page.getByRole('button',{name:'Fontaine centrale',exact:true}).click();await page.getByRole('button',{name:'Fermer le détail'}).waitFor();await page.getByRole('button',{name:'Fermer le détail'}).click();await page.getByRole('link',{name:'← Port de Porsa Rotas',exact:true}).click();await page.waitForURL('**/island/**');assert.equal(await water.count(),0);assert.deepEqual(errors,[]);console.log(JSON.stringify({name,pixelSamples:proof.length,alphaRange:[Math.min(...proof.map(p=>p.alpha)),Math.max(...proof.map(p=>p.alpha))],polls,blockedExternalWrites:externalWrites,errors}));await context.close();
 }
}finally{await browser.close();}
