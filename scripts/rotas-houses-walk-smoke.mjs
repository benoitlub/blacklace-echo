import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts',{recursive:true});
const origin=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
const route='map?place=rotas&room=cote';
try{
 for(const [width,height,reducedMotion] of [[393,851,'no-preference'],[844,390,'no-preference'],[393,851,'reduce']]){
  const cx=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion,timezoneId:'Europe/Paris'});
  await cx.addInitScript(()=>sessionStorage.setItem('blacklace-audio','off'));
  await cx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal'}}));
  await cx.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[],world:{hour:12,feuch:0}}}));
  const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(30000);
  await p.clock.setFixedTime(new Date('2026-12-26T13:00:00Z'));
  await p.goto(origin+'island/?qa=1#'+encodeURIComponent(route));
  const f=p.frameLocator('#scene');
  await f.locator('.rotas-visit[data-scene="coast"]').waitFor();
  if(await p.locator('#enter').isVisible())await p.locator('#enter').tap();
  await f.getByRole('link',{name:/Longer les maisons blanches/}).tap();
  const path=f.locator('#promenade[data-route=aller]');await path.waitFor();
  await f.locator('#paysage-fixe').evaluate(i=>i.decode());
  const sample=()=>f.locator('#promenade').evaluate(e=>({progress:+e.dataset.progress,z:+e.dataset.cameraZ,x:+e.dataset.cameraX,look:+e.dataset.lookX,walk:e.dataset.walk,art:e.querySelector('#paysage-fixe').getAttribute('src')}));
  const tap=(id)=>f.locator(id).tap();
  if(reducedMotion==='reduce'){
   assert.equal(await f.locator('#pause').isVisible(),false);
   assert.match(await f.locator('#paysage-fixe').getAttribute('src'),/rotas-maisons\.webp/);
   await f.getByRole('link',{name:/Découvrir la baie/}).tap();
   await f.locator('#overlook').waitFor();
   await f.locator('#overlook[data-depth=false]').waitFor();
   assert.equal(await f.locator('#overlook').getAttribute('data-depth'),'false');
  }else{
   await path.locator('#look').waitFor({state:'visible'});
   const first=await sample(); await p.waitForTimeout(1400);const second=await sample();
   assert.ok(second.progress>first.progress+.04&&second.z>first.z,'walking changes real projected camera');
   const cdp=await cx.newCDPSession(p),x=Math.round(width*.64),y=Math.round(height*.48);
   // Free look on the photograph while motion continues, not a navigation gesture.
   const drag=async(dx,dy)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
   const preLook=await sample();await drag(-Math.round(width*.23),8);await p.waitForTimeout(500);const postLook=await sample();
   assert.ok(postLook.look>preLook.look+35&&postLook.progress>preLook.progress&&postLook.z>preLook.z,'drag look independent from movement');
   assert.equal(postLook.art,preLook.art);
   await tap('#pause');await f.getByRole('button',{name:'Reprendre la marche'}).waitFor();
   const held=await sample();await p.waitForTimeout(500);assert.equal((await sample()).progress,held.progress,'pause freezes actual walking progression');
   await drag(Math.round(width*.30),-5);await p.waitForTimeout(400);const looked=await sample();
   assert.equal(looked.progress,held.progress);assert.ok(Math.abs(looked.look-held.look)>35&&Math.abs(looked.x-held.x)>8,'paused camera looks around without walking');
   await p.screenshot({path:`artifacts/houses-${width}x${height}-look.png`});
   await f.locator('#pause').press('Space');await f.getByRole('button',{name:'Suspendre la marche'}).waitFor();
   await f.locator('#pause').click();await f.getByRole('button',{name:'Reprendre la marche'}).waitFor();
   // Midway the far-end reverse photograph cannot be opened. Walk backwards
   // along exactly this camera path, then cancel/continue at the same spot.
   await f.getByRole('link',{name:/Revenir sur ses pas/}).tap();
   await f.locator('#promenade[data-walk=reversing]').waitFor();
   const revA=await sample();await p.waitForTimeout(700);const revB=await sample();
   assert.ok(revB.progress<revA.progress-.01&&revB.z<revA.z,'genuine same-path retrace');assert.equal(revB.art,revA.art);
   await f.getByRole('link',{name:/Reprendre le chemin/}).tap();
   await f.locator('#promenade[data-walk=walking]').waitFor();const again=await sample();await p.waitForTimeout(400);assert.ok((await sample()).progress>again.progress);
   const early=await sample();assert.ok(early.progress<.85);
   if(width>height){
    // At the authored far threshold a real counterview is available. This
    // is the only point where the opposite photograph may replace the first.
    await f.locator('#sortie[data-arrived=true]').waitFor({timeout:30000});
    await f.getByRole('link',{name:/Demi-tour/}).tap();
    await f.locator('#promenade[data-route=retour]').waitFor();assert.match(await f.locator('#paysage-fixe').getAttribute('src'),/rotas-retour\.webp$/);
    await f.getByRole('link',{name:'Observer la baie',exact:true}).tap();
   }else{
    await f.getByRole('link',{name:/Découvrir la baie/}).tap();
    // Selection is not a transition until the camera crosses the threshold.
    await path.waitFor();assert.ok((await sample()).progress<.95);
   }
   await f.locator('#overlook').waitFor();await f.locator('#bay-weather[data-weather-ready=true]').waitFor();
   await p.screenshot({path:`artifacts/houses-${width}x${height}-bay.png`});
   await cdp.detach();
  }
  if(width>height&&reducedMotion==='no-preference')await f.getByRole('link',{name:/Continuer vers Rotas/}).tap();
  else await f.getByRole('link',{name:/Vers les maisons/i}).tap();
  await f.locator('#promenade[data-route=retour]').waitFor();
  await f.locator('#paysage-fixe').evaluate(i=>i.decode());
  assert.match(await f.locator('#paysage-fixe').getAttribute('src'),/rotas-retour\.webp$/);
  if(reducedMotion==='no-preference'){
   await f.locator('#promenade[data-walk=walking]').waitFor();
   const a=await sample();await p.waitForTimeout(1000);const z=await sample();assert.ok(z.progress>a.progress+.03&&z.z>a.z);
   await p.screenshot({path:`artifacts/houses-${width}x${height}-return.png`});
   await f.getByRole('link',{name:/Revenir à Rotas/}).tap();assert.ok((await sample()).progress<.95);
  }else await f.getByRole('link',{name:/Revenir à Rotas/}).tap();
  await f.locator('.rotas-visit[data-scene=coast]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS houses via real Rotas threshold',width,height,reducedMotion);
  await cx.close();
 }
}finally{await b.close();}
