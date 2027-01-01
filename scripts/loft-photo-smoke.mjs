import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const shots=process.env.LOFT_PHOTO_SHOTS||'artifacts/loft-photo';await mkdir(shots,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{for(const [width,height,night] of [[393,851,false],[851,393,true]]){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:night?'no-preference':'reduce',acceptDownloads:true});
 try{
  const payload={world:{cycle:97,hour:11,feuch:0},residents:[{id:'natasha',place:'rotas',occupation:null,available:true},{id:'marie-jeanne',place:'rotas',occupation:'repos',available:true}],sceneProps:[]};
  await ctx.addInitScript(night=>{window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL='/test-feed';window.__native=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__native++;return Promise.reject(Error('forbidden'))};localStorage.setItem('blacklace-audio','off');sessionStorage.setItem('blacklace-audio','off');
   // Fixture only: test native night artwork independently of the already elapsed canonical 18h15 appointment.
   if(night){const format=Intl.DateTimeFormat.prototype.formatToParts;Intl.DateTimeFormat.prototype.formatToParts=function(...args){const parts=format.apply(this,args);if(this.resolvedOptions().timeZone==='Europe/Paris'&&this.resolvedOptions().hour)for(const part of parts)if(part.type==='hour')part.value='22';return parts};}
  },night);
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/world-feed-config.js'))return r.fulfill({contentType:'application/javascript',body:'window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL="/test-feed";'});if(u.pathname==='/test-feed'||u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({json:payload,headers:{'access-control-allow-origin':'*'}});if(u.origin===new URL(base).origin&&r.request().method()==='GET')return r.continue();if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({json:{phase:'phase-signal',night},headers:{'access-control-allow-origin':'*'}});return r.abort()});
  const page=await ctx.newPage(),mutations=[],errors=[];page.on('request',r=>{if(!['GET','HEAD','OPTIONS'].includes(r.method()))mutations.push(r.url())});page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-31T17:20:00Z'));
  await page.goto(base+'island/?qa=1');const loft=page.frameLocator('#scene');
  await loft.locator('#arrival-intro').tap();await loft.locator('#enter-without-camera').tap();await loft.locator('#port[data-phase=dock]').waitFor();await loft.locator('#walk-to-mj').tap();await loft.locator('#port[data-phase=exterior]').waitFor();await loft.locator('#mj-door').tap();await loft.getByRole('button',{name:'Emprunter l’appareil photo · gratuit'}).tap();await page.getByRole('button',{name:'Sac · 1',exact:true}).waitFor();
  await page.goto(base+'island/?qa=1#petit-port-rotas%2F%3Fscene%3Dquai');await loft.locator('button[data-target="loft"]').waitFor();if(await page.locator('#enter').isVisible())await page.locator('#enter').tap();await loft.locator('button[data-target="loft"]').press('Enter');
  await loft.locator('body[data-loft-stage="approche"][data-loft-master]').waitFor();await loft.locator('#forward').tap();await loft.locator('body[data-loft-stage="seuil"][data-loft-master]').waitFor();await loft.locator('#forward').tap();await loft.locator(`body[data-loft-stage="interieur"][data-loft-master="${night?'night':'day'}"]`).waitFor();await loft.locator('#loft[data-presence=around]').waitFor();
  const supported=()=>page.evaluate(()=>Boolean(document.querySelector('#scene').contentWindow.blacklaceCameraCapture?.isSupported()));
  assert.equal(await supported(),false,'no photo before opted-in scene');
  const novel=loft.locator('#loft-rendezvous');await novel.locator('[data-appointment-enter]').tap();const figure=loft.locator('#appointment-figure');await figure.evaluate(img=>img.decode());await page.waitForFunction(()=>document.querySelector('#scene').contentWindow.blacklaceCameraCapture?.isSupported());
  assert.equal(await loft.locator('#loft').getAttribute('data-presence'),'around');
  await page.evaluate(()=>localStorage.removeItem('blacklace.camera.loan.v1'));assert.equal(await supported(),false,'no loan, no photo');
  await page.evaluate(()=>localStorage.setItem('blacklace.camera.loan.v1','borrowed'));assert.equal(await supported(),true);
  await novel.getByRole('button',{name:'Le studio',exact:true}).tap();await figure.evaluate(img=>img.decode());assert.equal(await supported(),false,'micro pose not photo');await novel.getByRole('button',{name:'Portrait souvenir',exact:true}).tap();await figure.evaluate(img=>img.decode());assert.equal(await supported(),true);
  await page.screenshot({path:`${shots}/natasha-scene-${width}.png`});
  const bag=page.locator('#island-bag');await bag.tap();const before=mutations.length;
  await page.getByRole('button',{name:'Viser le décor'}).tap();await page.getByRole('button',{name:'📷 Photographier'}).tap();const album=page.locator('#camera-album');await album.getByText('Photo conservée dans ton album.').waitFor({timeout:15000});await album.getByRole('img',{name:'Photo souvenir : Natasha · portrait scénarisé'}).evaluate(img=>img.decode());
  await page.screenshot({path:`${shots}/natasha-album-${width}.png`});const promise=page.waitForEvent('download');await album.getByRole('button',{name:'Exporter la carte'}).tap();const download=await promise;assert.match(download.suggestedFilename(),/^blacklace-natasha-\d+\.jpg$/);await download.saveAs(`${shots}/natasha-carte-${width}.jpg`);
  assert.equal(await album.getByRole('link',{name:'Revenir au loft'}).getAttribute('href'),'https://benoitlub.github.io/blacklace-echo/island/#loft-natasha%2F%23interieur');await album.getByRole('button',{name:'Préparer un brouillon BNN24'}).tap();await album.getByText('Portrait de Natasha dans une rencontre fictionnelle scénarisée, Blacklace Island.',{exact:false}).waitFor();assert.equal(mutations.length,before);for(const frame of page.frames())assert.equal(await frame.evaluate(()=>window.__native),0);
  await album.getByRole('button',{name:'Fermer'}).tap();await novel.getByRole('button',{name:'Terminer la scène'}).tap();assert.equal(await supported(),false);await novel.locator('[data-appointment-enter]').tap();await figure.evaluate(img=>img.decode());assert.equal(await supported(),true);
  await page.clock.setFixedTime(new Date('2026-12-31T17:30:00Z'));assert.equal(await supported(),false,'expires immediately');await novel.waitFor({state:'hidden'});await loft.locator('#back').tap();await loft.locator('body[data-loft-stage="retour-interieur"][data-loft-master]').waitFor();assert.equal(await supported(),false);assert.equal(await loft.locator('#figure').isHidden(),true);assert.deepEqual(errors,[]);
  console.log(`PASS ${width}×${height} ${night?'native night art fixture':'day appointment fixture'}; borrowed camera, real quay→loft, opted-in pose, actual album/card/export/local BNN draft, expiry and return; no new POST or device camera`);
 }finally{await ctx.close()}
}}finally{await browser.close()}
