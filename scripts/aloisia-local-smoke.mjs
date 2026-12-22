import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
const sample=page=>page.locator('#world [data-aloisia-living]').evaluate(c=>{
 const {data}=c.getContext('2d').getImageData(0,0,c.width,c.height);
 let bright=0,painted=0;
 for(let i=0;i<data.length;i+=4){if(data[i+3]>35)painted++;if(data[i+3]>70&&data[i+1]>180&&data[i+2]>130)bright++;}
 return {bright,painted};
});
try{
 for(const [w,h] of [[393,851],[851,393]]){
  const cx=await browser.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,timezoneId:'Europe/Paris'});
  await cx.route('**/api/sherlock/public-feed',r=>r.fulfill({json:{entries:[],residents:[]}}));
  await cx.route('**/api/aloisia/ambience',r=>r.fulfill({json:{scope:'local',phase:'phase-sator',zone:'sator',night:true,source:'aloisia-qwen'}}));
  const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-12-22T11:00:00Z')});
  await p.goto(base+'coastal-walk/#sator');
  await p.locator('#world[data-scene="sator"][data-aloisia-intervention="phase-sator"]').waitFor();
  await p.clock.runFor(500);
  const local=await sample(p);
  assert.ok(local.bright>100,'visible local luminous particles');
  assert.match(await p.locator('#world .layer:not([hidden])').first().getAttribute('src'),/\/day\//,'the intervention must not force night');
  await p.goto(base+'coastal-walk/#coast');
  await p.locator('#world[data-scene="coast"][data-aloisia-intervention="phase-signal"]').waitFor();
  await p.clock.runFor(500);
  const elsewhere=await sample(p);
  assert.ok(local.bright>elsewhere.bright*2+30,'luminous activity only in zone');
  assert.deepEqual(errors,[]);
  console.log(`PASS ${w}×${h}: localized visible fireflies, independent daylight, no outside effect (${local.bright} vs ${elsewhere.bright})`);
  await cx.close();
 }
 const sky=await browser.newContext({viewport:{width:851,height:393},timezoneId:'Europe/Paris'});
 let phase='phase-reboot';
 await sky.route('**/api/aloisia/ambience',r=>r.fulfill({json:{scope:'local',phase,zone:'observatoire',night:false}}));
 await sky.route('**/api/sherlock/public-feed',r=>r.fulfill({json:{entries:[],residents:[]}}));
 const plateau=await sky.newPage();await plateau.clock.install({time:new Date('2026-12-22T21:00:00Z')});
 await plateau.goto(base+'coastal-walk/#celestial-plateau');
 await plateau.locator('#world[data-aloisia-sky="aurora"]').waitFor();await plateau.clock.runFor(500);
 assert.match(await plateau.locator('#world .layer:not([hidden])').first().getAttribute('src'),/\/night\//);
 phase='phase-sator';await plateau.reload();
 await plateau.locator('#world[data-aloisia-sky="galaxy"]').waitFor();await plateau.clock.runFor(300);
 assert.ok((await sample(plateau)).bright>100);
 console.log('PASS Plateau Céleste: registered nocturnal aurora and galaxy, not a global filter');
 await sky.close();
 const cx=await browser.newContext({viewport:{width:393,height:851},reducedMotion:'reduce'});
 await cx.route('**/api/aloisia/ambience',r=>r.fulfill({json:{scope:'local',phase:'phase-sator',zone:'sator',night:true}}));
 await cx.route('**/api/sherlock/public-feed',r=>r.fulfill({json:{entries:[],residents:[]}}));
 const p=await cx.newPage();await p.goto(base+'coastal-walk/#sator');
 await p.locator('#world [data-aloisia-living]').waitFor();await p.waitForTimeout(500);
 assert.equal((await sample(p)).painted,0,'reduced motion is respected');
 await cx.close();console.log('PASS reduced motion: no animated manifestation');
} finally { await browser.close(); }
