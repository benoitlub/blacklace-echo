import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl']});
try{for(const viewport of [{width:393,height:851},{width:851,height:393}])for(const night of [false,true]){
 const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'reduce'});await ctx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;},night?23:12);
 await ctx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-reboot',night}}));
 await ctx.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));let external=0;page.on('request',r=>{if(r.url().includes('fee-belette-sable-sonore'))external++});
 for(const [path,site] of [['map?place=rotas&room=boutiques','rotas'],['route-institut/?phase='+(night?'night':'day')+'#parvis','institut'],['coastal-walk/?halte=1#waterfall','cascade']]){
  await page.goto(base+path);const st=page.locator('.bl-rbs-station[data-site='+site+'][data-phase='+(night?'night':'day')+']');await st.waitFor();const btn=st.getByRole('button',{name:'Ouvrir la borne Fée Belette'});await btn.locator('img').evaluate(i=>i.decode());assert.ok(await btn.locator('img').evaluate(i=>i.naturalWidth===960));
  const box=await btn.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44&&box.x+box.width>0&&box.y+box.height>0&&box.x<viewport.width&&box.y<viewport.height,JSON.stringify({site,box,viewport}));
  const dial=page.getByRole('dialog',{name:'Borne Fée Belette'});assert.equal(await dial.isVisible(),false);assert.equal(await st.getAttribute('data-interacting'),null);await btn.tap();await dial.waitFor();assert.equal(await st.getAttribute('data-interacting'),'');await dial.locator('img').evaluate(i=>i.decode());const link=dial.getByRole('link',{name:/Commencer le Sable sonore/});assert.equal(await link.getAttribute('href'),'https://fee-belette-sable-sonore.fairy-frog-8671.chatgpt.site/#seances');assert.equal(await link.getAttribute('target'),'_blank');assert.equal(external,0);
  await dial.getByRole('button',{name:'Retour au décor'}).tap();await dial.waitFor({state:'hidden'});assert.equal(await st.getAttribute('data-interacting'),null);
  if(site==='cascade'){await page.locator('#forward-marker').tap();await page.locator('#world[data-scene=mangrove]').waitFor();assert.equal(await st.count(),0);}
  if(site==='institut'){await page.locator('#back').tap();await page.locator('#scene-art[src*="virage-"]:not([hidden])').waitFor();assert.equal(await st.count(),0);}
 }
 assert.deepEqual(errors,[]);console.log('PASS three actual RBS stations',viewport,night?'night':'day','source, gesture, outbound link and return');await ctx.close();
}}finally{await browser.close()}
