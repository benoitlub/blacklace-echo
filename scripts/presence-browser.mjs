import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const production=process.env.PRESENCE_TEST_PRODUCTION==='1';
const root=production?'https://benoitlub.github.io/blacklace-echo/island/?qa=1':'http://127.0.0.1:8080/blacklace-echo/island/?qa=1';
const dest='#'+encodeURIComponent('petit-port-rotas/index.html?scene=quai&phase=day');
const a=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),b=await browser.newContext({viewport:{width:844,height:390},reducedMotion:'reduce'});
try{
 const p=await a.newPage(),q=await b.newPage();
 let visitorRequests=0, presenceRequests=0;
 for(const page of [p,q]){await page.route('**/api/sherlock/visitor-count',route=>route.abort());page.on('request',req=>{if(req.url().includes('/api/sherlock/visitor-count'))visitorRequests++;if(req.url().includes(':8789')||req.url().includes('blacklace-presence.benoitlubert.workers.dev'))presenceRequests++;});}
 await p.goto(root+dest);await p.locator('#presence-toggle').waitFor();
 assert.equal(presenceRequests,0,'solo must not contact worker');
 await p.locator('#presence-toggle').click();
 await p.locator('#presence-name').fill('Benoît');
 await p.locator('#presence-enter').click();
 await p.locator('#presence-link').waitFor({state:'visible',timeout:15000});
 const invite=new URL(await p.locator('#presence-link').inputValue());
 assert.match(invite.hash,/party=[a-f0-9]{64}/);
 const hash=new URLSearchParams(invite.hash.slice(1));hash.set('at','petit-port-rotas/index.html?scene=quai&phase=night');
 await q.goto(root+'#'+hash);await q.locator('#presence-name').fill('André');
 assert(!q.url().includes('party='),'capability removed from address immediately');
 await q.locator('#presence-enter').click();
 await q.locator('#presence-link').waitFor({state:'visible'});
 await p.locator('#presence-close').click();await q.locator('#presence-close').click();
 await p.locator('#enter').click();await q.locator('#enter').click();
 for(const page of [p,q]){
  const button=page.locator('#presence-toggle');const box=await button.boundingBox();
  assert.ok(box&&box.width>=44&&box.height>=44,'accessible 44px group control');
  for(const ctl of ['#full','#face-tool','#sound','#island-bag','#island-calm']){
   const other=page.locator(ctl);if(!await other.isVisible())continue;
   const b=await other.boundingBox();assert.ok(!b||box.x+box.width<=b.x||b.x+b.width<=box.x||box.y+box.height<=b.y||b.y+b.height<=box.y,'group control must not cover '+ctl);
  }
 }
 await p.getByText('André',{exact:true}).waitFor();await q.getByText('Benoît',{exact:true}).waitFor();
 await q.locator('#presence-medallions .presence-medallion').waitFor({state:'visible'});
 await p.locator('#presence-medallions .presence-medallion').waitFor({state:'visible'});
 const target=q.frameLocator('#scene').locator('button[data-target="abords"]');
 await target.click(); 
 await q.waitForFunction(()=>document.querySelector('#scene').contentWindow.location.search.includes('scene=abords'),{},{timeout:20000});
 await q.locator('#presence-medallions .presence-medallion').waitFor({state:'detached'});
 await p.locator('#presence-medallions .presence-medallion').waitFor({state:'detached'});
 await q.frameLocator('#scene').locator('button[data-target="quai"]').click();
 await q.waitForFunction(()=>document.querySelector('#scene').contentWindow.location.search.includes('scene=quai'),{},{timeout:20000});
 await q.locator('#presence-medallions .presence-medallion').waitFor({state:'visible'});
 await q.locator('#presence-toggle').click();await q.locator('#presence-leave').click();
 await p.locator('#presence-medallions .presence-medallion').waitFor({state:'detached'});
 assert.equal(visitorRequests,0,'QA must not count visits');
 console.log('2 independent browser contexts, actual Worker sockets; portrait/landscape, join, walk apart, walk back, leave, QA no traffic: OK');
}catch(error){
 // The production QA invite is a temporary private capability. Never print it in public CI.
 if(production){console.error(String(error).replace(/[a-f0-9]{64}/g,'[private test token]'));process.exitCode=1;}
 else throw error;
}finally{await browser.close();}
