import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';
import {appointmentState,NATASHA_APPOINTMENT} from '../public/loft-natasha/loft-appointment.mjs';
assert.equal(appointmentState(NATASHA_APPOINTMENT.opens-1),'closed');
assert.equal(appointmentState(NATASHA_APPOINTMENT.opens),'announced');
assert.equal(appointmentState(NATASHA_APPOINTMENT.starts-1),'announced');
assert.equal(appointmentState(NATASHA_APPOINTMENT.starts),'open');
assert.equal(appointmentState(NATASHA_APPOINTMENT.ends-1),'open');
assert.equal(appointmentState(NATASHA_APPOINTMENT.ends),'closed');
assert.equal(appointmentState(Date.parse('2027-12-31T17:20:00Z')),'closed');
assert.equal(appointmentState(NaN),'closed');
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const shots=process.env.LOFT_APPOINTMENT_SHOTS;
if(shots)await mkdir(shots,{recursive:true});
try{
 for(const [width,height,reducedMotion] of [[393,851,'reduce'],[851,393,'no-preference']]){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion,timezoneId:'America/New_York'});
  try{
   await ctx.addInitScript(()=>{window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL='/test-feed';sessionStorage.setItem('blacklace-audio','off');});
   await ctx.route('https://blacklace-sherlock.benoitlubert.workers.dev/**',r=>r.abort());
   const payload={world:{cycle:97,hour:11,feuch:0},residents:[{id:'natasha',place:'rotas',occupation:null,available:true}],sceneProps:[{scene:'natasha-loft',kind:'frunch-letter',recipient:'natasha'},{scene:'natasha-loft',kind:'frunch-letter',recipient:'marty'}]};
   await ctx.route('**/test-feed',r=>r.fulfill({json:payload}));
   const page=await ctx.newPage(),errors=[],writes=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(r.method()==='POST'&&/sherlock|visitor-dialogue/i.test(r.url()))writes.push(r.url())});
   await page.clock.setFixedTime(new Date('2026-12-31T17:14:00Z'));
   await page.goto(base+'island/?qa=1#petit-port-rotas%2F%3Fscene%3Dquai');
   const loft=page.frameLocator('#scene');
   await loft.locator('button[data-target="loft"]').waitFor();await page.locator('#enter').tap();
   await loft.locator('button[data-target="loft"]').press('Enter');
   await loft.locator('body[data-loft-stage="approche"][data-loft-master]').waitFor();
   const panel=loft.locator('#loft-rendezvous');
   await panel.waitFor();assert.equal(await panel.getAttribute('data-appointment-state'),'announced');
   assert.match(await panel.innerText(),/18h15–18h30.*Paris/);
   assert.equal(await panel.locator('[data-appointment-enter]').isHidden(),true);
   await loft.locator('#forward').tap();await loft.locator('body[data-loft-stage="seuil"][data-loft-master]').waitFor();
   await loft.locator('#forward').tap();await loft.locator('body[data-loft-stage="interieur"][data-loft-master="day"]').waitFor();
   await loft.locator('#loft[data-presence="around"]').waitFor();
   const auto=loft.locator('#figure'),figure=loft.locator('#appointment-figure');
   assert.equal(await auto.isHidden(),true);assert.equal(await figure.isHidden(),true);
   assert.match(await loft.locator('[data-loft-presence]').innerText(),/ne la confirme pas au loft/);
   await page.clock.setFixedTime(new Date('2026-12-31T17:20:00Z'));
   const enter=panel.locator('[data-appointment-enter]');
   await enter.waitFor();assert.equal(await enter.isEnabled(),true);
   assert.equal(await figure.isHidden(),true,'no auto-participation');
   if(reducedMotion!=='reduce'){
    await loft.locator('#loft-living[data-ready=true]').waitFor();
    await loft.locator('#loft-look').tap();assert.equal(await loft.locator('#loft-look').getAttribute('aria-pressed'),'true');
   }
   await enter.tap();await figure.waitFor();await figure.evaluate(img=>img.decode());
   if(reducedMotion!=='reduce')assert.equal(await loft.locator('#loft-look').getAttribute('aria-pressed'),'false');
   assert.match(await figure.getAttribute('src'),/03-Natasha-accueille.png$/);
   const geometry=await figure.evaluate(el=>({width:el.naturalWidth,height:el.naturalHeight,position:getComputedStyle(el).objectPosition,master:getComputedStyle(document.querySelector('#decor')).objectPosition,fit:getComputedStyle(el).objectFit}));
   assert.deepEqual(geometry,{width:1672,height:941,position:geometry.master,master:geometry.master,fit:'cover'});
   assert.equal(await auto.isHidden(),true);
   assert.equal(await loft.locator('#loft').getAttribute('data-presence'),'around','autonomous status untouched');
   assert.match(await panel.locator('[data-appointment-signal]').innerText(),/ne la confirme pas au loft/);
   const dialogue=panel.locator('[data-appointment-scene]');assert.equal(await dialogue.isVisible(),true);
   const overlap=await dialogue.evaluate(el=>{
    const sc=el.getBoundingClientRect();const buttons=[...el.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return {w:r.width,h:r.height}});
    return {visible:sc.top>=0&&sc.bottom<=innerHeight+1,buttons};
   });assert.equal(overlap.visible,true);assert.ok(overlap.buttons.every(b=>b.w>=44&&b.h>=44));
   if(shots)await page.screenshot({path:shots+'/natasha-'+width+'x'+height+'-welcome.png'});
   await dialogue.getByRole('button',{name:'Le studio',exact:true}).tap();await figure.evaluate(img=>img.decode());
   assert.match(await figure.getAttribute('src'),/01-Natasha-au-micro.png$/);
   await dialogue.getByRole('button',{name:'Le carnaval',exact:true}).tap();await figure.evaluate(img=>img.decode());
   assert.match(await figure.getAttribute('src'),/02-Natasha-lit-ses-notes.png$/);
   if(shots)await page.screenshot({path:shots+'/natasha-'+width+'x'+height+'-carnaval.png'});
   await dialogue.getByRole('button',{name:'Terminer la scène'}).tap();assert.equal(await figure.isHidden(),true);
   await loft.locator('#conversation').waitFor();
   assert.equal(await loft.locator('#natasha-free-dialogue').isHidden(),true);
   await enter.tap();await figure.waitFor();
   await page.clock.setFixedTime(new Date('2026-12-31T17:30:00Z'));
   await panel.waitFor({state:'hidden'});assert.equal(await figure.isHidden(),true);
   await loft.locator('#conversation').waitFor();assert.equal(await auto.isHidden(),true);
   assert.equal(await loft.locator('#loft').getAttribute('data-presence'),'around');
   await loft.locator('#back').tap();
   await loft.locator('body[data-loft-stage="retour-interieur"][data-loft-master]').waitFor();
   assert.equal(await panel.isHidden(),true);
   assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
   console.log('Appointment confirmed: actual quay → loft, announced → opt-in → 3 registered poses → close/expiry → return, no POST',width,height,reducedMotion);
  }finally{await ctx.close();}
 }
}finally{await browser.close();}
