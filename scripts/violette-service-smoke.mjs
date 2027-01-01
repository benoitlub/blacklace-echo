import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{for(const [phase,w,h,fail] of [['day',393,851,false],['night',851,393,false],['day',393,851,true]]){
 const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:phase==='night'?'reduce':'no-preference'});
 const attempts=[],errors=[];let atlasRequests=0;
 await context.addInitScript(hour=>{Date.prototype.getHours=()=>hour;Date.prototype.getMonth=()=>0;Date.prototype.getDate=()=>8;localStorage.setItem('blacklace-audio','off');sessionStorage.setItem('blacklace-audio','off');window.__native=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__native++;return Promise.reject(Error('native camera forbidden in test'));};},phase==='night'?22:14);
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().method()!=='GET'){attempts.push(r.request().url());return r.abort()}if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({json:{phase:'phase-feuch',night:phase==='night'}});if(u.pathname.endsWith('/api/sherlock/public-feed')||u.pathname==='/test-feed')return r.fulfill({json:{entries:[],residents:[],world:{cycle:97,hour:14,feuch:0}}});if(u.origin!==new URL(base).origin||r.request().resourceType()==='media')return r.abort();if(u.pathname.endsWith('/violette-service.webp')){atlasRequests++;if(fail)return r.abort();}return r.continue()});
 try{
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'island/?qa=1#map%3Fplace%3Drotas');const scene=page.frameLocator('#scene');await scene.locator('.rotas-visit[data-scene=square]').waitFor();await page.locator('#enter').tap();const button=n=>scene.getByRole('button',{name:n,exact:true});await button('Salon de thé').press('Enter');await button('Entrer dans le salon de thé').press('Enter');
 const view=scene.locator('.rotas-visit[data-scene=tea-interior]'),depth=view.locator('.rv-tea-depth[data-tea-depth-ready=true]');await depth.waitFor({timeout:30000});const atlas=view.locator('.rv-violette-service');const cup=button('Tasse : infusion de feuline marbré'),viewport=view.locator('.rv-viewport');await cup.waitFor();await viewport.press('Home');await page.waitForTimeout(600);const baseline=attempts.length;
 assert.equal(await atlas.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
 if(fail){assert.ok(atlasRequests>=1);assert.equal(await atlas.getAttribute('data-violette-ready'),null);assert.match(await view.locator('.rv-tea-dialogue').innerText(),/La serveuse/i);await cup.press('Enter');await view.locator('.rv-feuline-surface').waitFor();assert.equal(await cup.getAttribute('aria-pressed'),'true');}
 else{
 await view.locator('.rv-violette-service[data-violette-ready=true]').waitFor();assert.equal(await atlas.getAttribute('data-violette-stage'),'welcome');assert.equal(await atlas.getAttribute('data-violette-night'),String(phase==='night'));assert.match(await view.locator('.rv-tea-dialogue').innerText(),/Violette.*scène locale/i);
 const alpha=await atlas.evaluate(el=>{const c=el.getContext('2d');const sum=(x,y,w,h)=>{const a=c.getImageData(x,y,w,h).data;let n=0;for(let i=3;i<a.length;i+=4)n+=a[i];return n};return {face:sum(1410,335,120,150),counter:sum(1410,530,120,130),cup:sum(730,625,70,42),far:sum(25,25,100,100)}});assert(alpha.face>10000);assert.equal(alpha.counter,0);assert.equal(alpha.cup,0);assert.equal(alpha.far,0);
 if(w<h){await button('Voir Violette').press('Enter');await page.waitForTimeout(750);assert.equal(await button('À table').count(),1);assert(await atlas.evaluate(el=>{const r=el.getBoundingClientRect(),v=el.closest('.rv-viewport').getBoundingClientRect();const x=r.left+1472/1672*r.width;return x>v.left&&x<v.right}));await button('À table').press('Enter');await page.waitForTimeout(650);}
 await cup.press('Enter');assert.equal(await cup.getAttribute('aria-pressed'),'true');await view.locator('.rv-feuline-surface').waitFor();
 if(phase==='day'){
 await view.locator('.rv-violette-service[data-violette-stage=carry]').waitFor({timeout:8000});await view.locator('.rv-violette-service[data-violette-stage=serve]').waitFor({timeout:15000});assert.equal(await atlas.getAttribute('data-violette-pose'),'2');assert(await atlas.evaluate(el=>Number(el.dataset.violetteX)<800));await page.emulateMedia({reducedMotion:'reduce'});
 }
 await view.locator('.rv-violette-service[data-violette-stage=served]').waitFor();assert.equal(await atlas.getAttribute('data-violette-pose'),'0');assert.equal(await atlas.getAttribute('data-violette-x'),'763');
 // The compositor is still the separate real Cata layer; its native cup patch has not moved.
 assert.deepEqual(await depth.evaluate(el=>JSON.parse(el.dataset.teaDepthOffsets).table),[0,0]);
 }
 await button('Retour aux terrasses').press('Enter');await scene.locator('.rotas-visit[data-scene=tea]').waitFor();assert.equal(await atlas.count(),0);assert.equal(await depth.count(),0);assert.equal(attempts.length,baseline,'no new network mutation');for(const frame of page.frames())assert.equal(await frame.evaluate(()=>window.__native),0);assert.deepEqual(errors,[]);
 console.log('PASS',phase,w,h,fail?'atlas fallback / actual cup / route':'art layer / native alpha / framed actor / service / reduced / route');
 }finally{await context.close()}
}}finally{await browser.close()}
