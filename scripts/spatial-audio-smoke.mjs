import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
async function page(width,height){
 const c=await b.newContext({viewport:{width,height},reducedMotion:'no-preference'});
 await c.addInitScript(()=>{sessionStorage.setItem('blacklace-audio','on');Date.prototype.getHours=()=>12;window.audioContexts=0;const Native=window.AudioContext;window.AudioContext=class extends Native{constructor(...a){super(...a);window.audioContexts++}}});
 await c.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:false}}));
 await c.route('**/api/sherlock/visitor-count',r=>r.fulfill({json:{entries:0}}));
 const p=await c.newPage();return {c,p};
}
const son=base+'balade/son.js?v=studio-spatial-1',birdy=base+'cafe-birdy/nature.js?v=studio-spatial-1';
const read=(p,which='shore')=>p.evaluate(async({son,which})=>(await import(son)).spatialSnapshot()[which],{son,which});
async function poll(p,fn,arg,label){for(let i=0;i<100;i++){if(await p.evaluate(fn,arg))return;await new Promise(r=>setTimeout(r,200))}throw Error('timeout '+label)}
const wait=(p,which='shore')=>poll(p,async({son,which})=>{const s=(await import(son)).spatialSnapshot()[which];return s&&s.actualGain>.01&&s.contextState==='running'},{son,which},which);
try{
 for(const [w,h] of [[393,851],[851,393]]){
  const {c,p}=await page(w,h);
  for(const name of ['sortie','quai','terrasse','retour']){
   await p.goto(base+'petit-port-rotas/?phase=day&scene='+name);
   await p.locator('#scene[data-walk="idle"]').waitFor();await p.mouse.click(w*.5,h*.12);await wait(p);
   const v=await read(p);assert.equal(v.mode,'spatial');assert.equal(await p.evaluate(()=>audioContexts),1);
   console.log('petit-port',w,h,name,v);
   if(name==='quai'){
    let changed=v;for(const direction of ['ArrowLeft','ArrowRight']){for(let i=0;i<14;i++)await p.keyboard.press(direction);await p.waitForTimeout(800);changed=await read(p);if(Math.abs(changed.pan-v.pan)>.03)break;}assert.equal(changed.distance,v.distance);assert.equal(changed.gain,v.gain);assert.ok(Math.abs(changed.pan-v.pan)>.03,'turn changes stereo pan');
   }
  }
  await c.close();
 }
 const {c,p}=await page(851,393);
 await p.goto(base+'balade/?depart=waterfall&phase=day&auto=0');
 await p.locator('#auto').waitFor({state:'visible'});await p.locator('#auto').click();await wait(p,'waterfall');
 const falls=await read(p,'waterfall');assert.equal(falls.mode,'spatial');assert.equal(await p.evaluate(()=>audioContexts),1);console.log('cascade',falls);
 await p.goto(base+'cafe-birdy/?phase=day#terrasse');
 await p.locator('#terrasse:not([hidden])').waitFor();
 await poll(p,async birdy=>{const s=(await import(birdy)).birdySpatialSnapshot().sea;return s&&s.actualGain>.01&&s.contextState==='running'},birdy,'Birdy direct');
 const sea=await p.evaluate(async birdy=>(await import(birdy)).birdySpatialSnapshot(),birdy);
 assert.equal(sea.sea.mode,'spatial');assert.equal(await p.evaluate(()=>audioContexts),1);assert.equal(sea.mediaCount,10);console.log('birdy',sea);
 await c.close();
 // The real island shell owns both its original audio contexts, never an
 // additional AudioContext in the frame. Mute pauses the shared nature bus.
 const host=await page(851,393),p2=host.p;let oceanRequests=0;p2.on('request',r=>{if(new URL(r.url()).pathname.endsWith('/assets/audio/ocean.ogg'))oceanRequests++});
 await p2.goto(base+'island/?qa=1#'+encodeURIComponent('petit-port-rotas/?phase=day&scene=quai'));
 await p2.locator('#enter').click();
 const frame=p2.frames().find(f=>f.parentFrame()&&new URL(f.url()).pathname.includes('/petit-port-rotas/'));assert.ok(frame);
 try{await poll(frame,async son=>{const s=(await import(son)).spatialSnapshot();return s.shared&&s.shore?.actualGain>.01},son,'port shared')}catch(e){console.log('SHARED PORT DIAGNOSTIC',await frame.evaluate(async son=>({snapshot:(await import(son)).spatialSnapshot(),contexts:audioContexts,parentPlaying:parent.blacklaceSharedAudio?.playing,parentEnabled:parent.blacklaceSharedAudio?.enabled,stage:document.querySelector('#scene')?.dataset.walk}),son),await p2.evaluate(()=>({contexts:audioContexts,sound:document.querySelector('#sound').getAttribute('aria-pressed')})));throw e}
 assert.equal(await frame.evaluate(()=>audioContexts),0);assert.equal(await p2.evaluate(()=>audioContexts),2);assert.equal(oceanRequests,1,'one ocean recording in host, not a second local loop');
 await p2.locator('#sound').click();
 await poll(frame,async son=>(await import(son)).spatialSnapshot().shore.contextState==='suspended',son,'port muted');
 await p2.locator('#sound').click();
 await poll(frame,async son=>(await import(son)).spatialSnapshot().shore.contextState==='running',son,'port resumed');
 console.log('shared shell mute and resume validated');
 await p2.evaluate(url=>blacklaceImmersion.navigate(url),base+'cafe-birdy/?phase=day#terrasse');
 await p2.frameLocator('#scene').locator('#terrasse:not([hidden])').waitFor();
 const cafeFrame=p2.frames().find(f=>f.parentFrame()&&new URL(f.url()).pathname.includes('/cafe-birdy/'));assert.ok(cafeFrame);
 await poll(cafeFrame,async birdy=>{const s=(await import(birdy)).birdySpatialSnapshot();return s.shared&&s.sea?.actualGain>.01&&s.sea.contextState==='running'},birdy,'Birdy shared');
 assert.equal(await cafeFrame.evaluate(()=>audioContexts),0);assert.equal(await p2.evaluate(()=>audioContexts),2);
 await cafeFrame.locator('#sound').click();await poll(cafeFrame,async birdy=>(await import(birdy)).birdySpatialSnapshot().sea.contextState==='suspended',birdy,'Birdy muted');
 await cafeFrame.locator('#sound').click();await poll(cafeFrame,async birdy=>(await import(birdy)).birdySpatialSnapshot().sea.contextState==='running',birdy,'Birdy resumed');
 console.log('shared Birdy context and mute validated');await host.c.close();
}finally{await b.close()}
