import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { CAMERA_INVITATION, CAMERA_RETURN, CAMERA_PORT, CAMERA_KEY } from '../public/island-camera-album.mjs';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const home=new URL(base);
const local=link=>{
  const canonical=new URL(link);
  assert.equal(canonical.origin,'https://benoitlub.github.io');
  assert.equal(canonical.pathname,'/blacklace-echo/island/');
  assert.equal(canonical.search,'');
  return new URL(canonical.pathname+canonical.hash,home.origin).href;
};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('artifacts',{recursive:true});
const contexts=[];
try {
  async function fresh(){
    const ctx=await browser.newContext({viewport:{width:393,height:851},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
    contexts.push(ctx);
    const blocked=[];
    // Real shell and assets served locally; only read-only fixtures accepted.
    // Even an unexpected visitor-count POST would be aborted, never counted.
    await ctx.route('**/*',route=>{
      const r=route.request(),u=new URL(r.url());
      if(r.method()!=='GET'){blocked.push({method:r.method(),url:r.url()});return route.abort();}
      if(u.origin===home.origin)return route.continue();
      if(u.pathname.endsWith('/api/sherlock/public-feed'))return route.fulfill({json:{entries:[],residents:[{id:'marie-jeanne',place:'rotas',occupation:'repos',available:true}]},headers:{'access-control-allow-origin':'*'}});
      if(u.pathname.endsWith('/api/aloisia/ambience'))return route.fulfill({json:{phase:'phase-signal',night:false},headers:{'access-control-allow-origin':'*'}});
      if(u.pathname.endsWith('/api/sherlock/visitor-count'))return route.fulfill({json:{entries:0,sessions:0},headers:{'access-control-allow-origin':'*'}});
      return route.abort();
    });
    await ctx.addInitScript(()=>{Date.prototype.getHours=()=>12;localStorage.setItem('blacklace-audio','off');sessionStorage.setItem('blacklace-audio','off');window.__nativeCalls=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__nativeCalls++;return Promise.reject(Error('Native camera forbidden'))}});
    const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    return {ctx,page,frame:page.frameLocator('#scene'),blocked,errors};
  }
  async function enter(run,link){
    await run.page.goto(local(link));
    if(await run.page.locator('#enter').isVisible())await run.page.locator('#enter').tap();
  }
  async function borrow(run,link){
    await enter(run,link);
    const f=run.frame;
    await f.locator('#arrival-intro').tap();await f.locator('#enter-without-camera').tap();
    await f.locator('#port[data-phase=dock]').waitFor();await f.locator('#walk-to-mj').tap();
    await f.locator('#port[data-phase=exterior]').waitFor();await f.locator('#mj-door').tap();
    await f.locator('#mj-scene[data-presence=away]').waitFor();
    await f.getByRole('button',{name:'Emprunter l’appareil photo · gratuit'}).tap();
    await run.page.getByRole('button',{name:'Sac · 1',exact:true}).waitFor();
    assert.equal(await run.page.evaluate(key=>localStorage.getItem(key),CAMERA_KEY),'borrowed');
  }
  async function waterfall(run,link){
    await enter(run,link);
    await run.frame.locator('#world[data-scene=waterfall] > img[data-layer=far]:not([hidden])').waitFor();
    await run.page.waitForFunction(()=>document.querySelector('#scene')?.contentWindow?.blacklaceCameraCapture?.isSupported());
  }
  async function photograph(run){
    const p=run.page,album=p.locator('#camera-album');
    await p.locator('#island-bag').tap();
    await p.getByRole('button',{name:'Viser le décor'}).tap();
    await p.getByRole('button',{name:'📷 Photographier'}).tap();
    await album.getByText('Photo conservée dans ton album.').waitFor();
    await album.getByRole('img',{name:'Photo souvenir : Cascade du Reboot'}).evaluate(img=>img.decode());
    return album;
  }
  const author=await fresh();
  await author.ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:home.origin});
  await borrow(author,CAMERA_PORT);
  await waterfall(author,CAMERA_RETURN);
  const album=await photograph(author);
  const before=author.blocked.length;
  await album.getByRole('button',{name:'Copier l’invitation'}).tap();
  await album.getByText('Invitation copiée. Tu peux la coller avec ta carte souvenir.').waitFor();
  const copied=await author.page.evaluate(()=>navigator.clipboard.readText());
  assert.equal(copied,CAMERA_INVITATION);
  assert.deepEqual(copied.split('\n').filter(l=>l.startsWith('https://')),[CAMERA_RETURN,CAMERA_PORT]);
  assert.ok(!copied.includes('?')||copied.split('\n').filter(l=>l.startsWith('https://')).every(l=>!new URL(l).search));
  // Browser denial test: simulate denied clipboard, not an external send.
  await author.page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new DOMException('Denied','NotAllowedError'))}}));
  await album.getByRole('button',{name:'Copier l’invitation'}).tap();
  const fallback=album.getByRole('textbox',{name:'Invitation à copier manuellement'});
  await fallback.waitFor();
  assert.equal(await fallback.inputValue(),copied);
  assert.deepEqual(await fallback.evaluate(e=>[e.selectionStart,e.selectionEnd,e.value.length,document.activeElement===e]),[0,copied.length,copied.length,true]);
  await author.page.screenshot({path:'artifacts/camera-invitation-fallback.png'});
  assert.equal(author.blocked.length,before,'copy/fallback must not request the network');
  // New browser context: recipient has no device-local photo or loan.
  const guest=await fresh();
  const [cascadeLink,portLink]=copied.split('\n').filter(l=>l.startsWith('https://'));
  await waterfall(guest,cascadeLink);
  assert.equal(await guest.page.evaluate(key=>localStorage.getItem(key),CAMERA_KEY),null);
  await guest.page.locator('#island-bag').tap();
  assert.ok(await guest.page.getByText('À emprunter gratuitement au comptoir de la guérite de Marie-Jeanne.').isVisible());
  assert.equal(await guest.page.getByRole('button',{name:'Appareil photo · ouvrir l’album'}).count(),0);
  await guest.page.getByRole('button',{name:'Fermer',exact:true}).tap();
  // Follow the copied invitation's explicit port entry, then the real quay
  // and guérite controls (not a fabricated route or resident appearance).
  await borrow(guest,portLink);
  await waterfall(guest,cascadeLink);
  const guestBefore=guest.blocked.length;
  const guestAlbum=await photograph(guest);
  assert.equal(guest.blocked.length,guestBefore,'photo must not add mutations');
  assert.ok(await guestAlbum.getByText('1/20 photos',{exact:false}).isVisible());
  await guest.page.screenshot({path:'artifacts/camera-invitation-guest.png'});
  for(const run of [author,guest]){
    assert.deepEqual(run.errors,[]);
    for(const frame of run.page.frames())assert.equal(await frame.evaluate(()=>window.__nativeCalls),0);
    // All non-GET traffic is intercepted before it can reach any service.
    assert.ok(run.blocked.every(r=>r.method==='POST'&&new URL(r.url).pathname==='/api/sherlock/visitor-count'),JSON.stringify(run.blocked));
  }
  console.log('PASS actual mobile clipboard, denied clipboard selection, fixed deep links, fresh guest without loan, real port→quay→MJ absent, free borrow, real return/capture; only existing visitor-count attempts blocked locally, no copy/capture mutations or native camera.');
}finally{for(const context of contexts)await context.close();await browser.close()}
