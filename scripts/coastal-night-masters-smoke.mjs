import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const stops=['volcanic-descent','celestial-plateau','lantern-path'];
try{
 for(const [name,viewport,motion] of [
  ['portrait',{width:393,height:851},'no-preference'],
  ['paysage',{width:820,height:360},'reduce']
 ]){
  const c=await browser.newContext({viewport,reducedMotion:motion,hasTouch:true,isMobile:true});
  await c.addInitScript(()=>{Date.prototype.getHours=()=>sessionStorage.getItem('test-night')==='1'?23:12;localStorage.setItem('blacklace-audio','off')});
  await c.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-signal'}}));
  const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const coast=base+'coastal-walk/';
  const master=(scene,phase)=>p.locator(`#world>.layer[data-layer="far"][src$="/${scene}/${phase}/master.webp"]:not([hidden])`);
  async function check(scene,phase){
   await p.locator(`#world[data-scene="${scene}"]`).waitFor();
   const img=master(scene,phase);
   await img.waitFor();
   const image=await img.evaluate(async el=>{await el.decode();return {width:el.naturalWidth,filter:getComputedStyle(el).filter}});
   assert.ok(image.width>1500,JSON.stringify(image));
   if(phase==='night')for(const [,level] of image.filter.matchAll(/brightness\(([\d.]+)\)/g))assert.ok(Number(level)>=.98,JSON.stringify(image));
   assert.ok(await p.locator('#notice').isHidden());
  }
  await p.goto(coast+'?halte=1#volcanic-descent');await check(stops[0],'day');
  await p.locator('#forward-marker').tap();await check(stops[1],'day');
  await p.locator('#back-marker').tap();await check(stops[0],'day');
  await p.goto(coast+'?halte=1#lantern-path');await check(stops[2],'day');
  await p.locator('#world[data-lantern-delivered=true]').waitFor();
  await p.evaluate(()=>sessionStorage.setItem('test-night','1'));
  await p.goto(coast+'?halte=1#volcanic-descent');await check(stops[0],'night');
  await p.locator('#forward-marker').tap();await check(stops[1],'night');
  await p.locator('#back-marker').tap();await check(stops[0],'night');
  await p.goto(coast+'?halte=1#lantern-path');await check(stops[2],'night');
  assert.equal(await p.locator('#world[data-lantern-delivered=true]').count(),0);
  assert.match(await p.locator('#film-walk').getAttribute('href'),/phase=night/);
  const loaded=await p.evaluate(async()=>{
    const {getScene}=await import('../balade/paysage.js?v=masters-nuit-1');
    const s=await getScene(0,'night');
    return [s.lanternNight,s.depth,s.image.src];
  });
  assert.deepEqual(loaded.slice(0,2),[true,null]);
  assert.match(loaded[2],/lantern-path\/night\/master\.webp$/);
  if(motion!=='reduce'){
   await p.goto(coast+'#lantern-path');
   await check(stops[2],'night');
   await p.locator('#walk-surface.visible').waitFor();
   assert.equal(await p.locator('#walk-surface.dusk').count(),0);
   await p.locator('#walk-pause').tap();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS trois décors jour/nuit, raccords aller-retour et marche des lanternes : '+name);
  await c.close();
 }
}finally{await browser.close()}
