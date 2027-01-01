import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const home=new URL(base);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
await mkdir('artifacts',{recursive:true});
try {
 for(const [name,width,height,night] of [['portrait',393,851,false],['landscape',851,393,true]]){
  const c=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const mj={id:'marie-jeanne',place:'rotas',occupation:'repos',available:true};let feed={entries:[],residents:[mj]};
  const mutations=[],gazetteRequests=[],errors=[];
  await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;try{localStorage.setItem('blacklace-audio','off');sessionStorage.setItem('blacklace-audio','off')}catch{/* A noopener popup begins with an opaque about:blank document. */}if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>Promise.reject(Error('Camera forbidden in Gazette QA'));},night?23:12);
  await c.route('**/*',r=>{
   const request=r.request(),u=new URL(request.url());
   if(u.pathname.includes('/api/blacklace-newsletter')){gazetteRequests.push({method:request.method(),url:u.href});if(request.method()==='GET'&&u.pathname.endsWith('/status'))return r.fulfill({status:503,json:{status:'closed'},headers:{'access-control-allow-origin':'*'}});return r.abort();}
   if(request.method()!=='GET'){mutations.push({method:request.method(),url:u.href});return r.abort();}
   if(u.origin===home.origin)return r.continue();
   if(u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({json:feed,headers:{'access-control-allow-origin':'*'}});
   if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({json:{phase:'phase-signal',night},headers:{'access-control-allow-origin':'*'}});
   if(u.pathname.endsWith('/api/sherlock/visitor-count'))return r.fulfill({json:{entries:0,sessions:0},headers:{'access-control-allow-origin':'*'}});
   return r.abort();
  });
  const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));
  const f=p.frameLocator('#scene');
  await p.goto(base+'island/');
  await f.locator('#arrival-intro').tap();await f.locator('#enter-without-camera').tap();
  await f.locator('#port[data-phase=dock]').waitFor();await f.locator('#walk-to-mj').tap();
  await f.locator('#port[data-phase=exterior]').waitFor();
  if(night)await f.locator('#port[data-night-art-ready=true]').waitFor();
  await f.locator('#mj-door').tap();await f.locator('#mj-scene[data-presence=away]').waitFor();
  assert.ok(await f.locator('#mj-actor-plane').isHidden());
  const invite=f.getByRole('link',{name:'Ouvrir les options de la Gazette de Blacklace'});
  const disjoint=(a,b)=>a.x+a.width<=b.x+.5||b.x+b.width<=a.x+.5||a.y+a.height<=b.y+.5||b.y+b.height<=a.y+.5;
  const inBounds=(a,b)=>a.x>=b.x-.5&&a.y>=b.y-.5&&a.x+a.width<=b.x+b.width+.5&&a.y+a.height<=b.y+b.height+.5;
  async function geometry(){
   const a=await invite.boundingBox(),v=await f.locator('#mj-view').boundingBox();
   assert.ok(a&&v&&a.width>=44&&a.height>=44&&inBounds(a,v),JSON.stringify({name,a,v}));
   for(const selector of ['#mj-camera-loan','[data-mj-desk=pepin]','[data-mj-desk=frequency]','#ring-mj','#mj-dock']){const other=f.locator(selector);if(await other.isVisible())assert.ok(disjoint(a,await other.boundingBox()),'Gazette covers '+selector);}
   for(const selector of ['#island-bag','#full','#face-tool','#sound']){const other=p.locator(selector);if(await other.isVisible())assert.ok(disjoint(a,await other.boundingBox()),'Gazette covers shell '+selector);}
  }
  await geometry();
  await p.screenshot({path:'artifacts/gazette-mj-'+name+'-away.png'});
  await invite.tap();const panel=f.locator('.bl-gazette-dialog[open]');await panel.waitFor();assert.match(await panel.innerText(),/après vérification de sa disponibilité/);await p.screenshot({path:'artifacts/gazette-invite-'+name+'-mj-open.png'});const opened=c.waitForEvent('page');await panel.getByRole('link',{name:'Lire ou demander un abonnement (nouvel onglet)'}).tap();const gazette=await opened;gazette.on('pageerror',e=>errors.push(String(e)));
  await gazette.locator('#edition-02').waitFor();
  assert.equal(new URL(gazette.url()).searchParams.get('from'),'mj');
  assert.match(await gazette.locator('#edition-02').innerText(),/17h30 à 18h00, heure de Paris/);
  assert.match(await gazette.locator('#edition-01').innerText(),/Édition archivée/);
  await gazette.waitForFunction(()=>document.querySelector("#email-status").textContent.includes("momentanément indisponible"));assert.ok(await gazette.locator('#signup').isHidden());
  assert.equal(await gazette.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
  // Actual three editorial plates, decoded from the built site's static assets.
  const plates=await gazette.locator('.edition-visual img').evaluateAll(async imgs=>{
   const result=[];
   for(const img of imgs){img.scrollIntoView({block:'center'});await img.decode();const r=img.getBoundingClientRect();const url=new URL(img.currentSrc,location.href);result.push({file:url.pathname.split('/').pop(),sameOrigin:url.origin===location.origin,search:url.search,w:img.naturalWidth,h:img.naturalHeight,alt:img.alt,referrer:img.referrerPolicy,inside:r.x>=-1&&r.right<=innerWidth+1,ratio:Math.abs(r.width/r.height-img.naturalWidth/img.naturalHeight)<.015,caption:img.closest('figure')?.querySelector('figcaption')?.textContent});}
   return result;
  });
  assert.deepEqual(plates.map(p=>[p.file,p.w,p.h]),[['reboot.jpg',900,510],['plateau.jpg',900,507],['birdy.jpg',900,600]]);
  assert.ok(plates.every(p=>p.sameOrigin&&!p.search&&p.alt.length>18&&p.referrer==='no-referrer'&&p.inside&&p.ratio&&p.caption?.length>12),JSON.stringify(plates));
  assert.match(plates[1].caption,/décor nocturne.*sans représentation d’une séance réelle/);
  await gazette.screenshot({path:'artifacts/gazette-jan01-'+name+'.png',fullPage:true});
  await gazette.locator('#edition-02').screenshot({path:'artifacts/gazette-edition02-'+name+'.png'});
  await gazette.locator('#edition-01').screenshot({path:'artifacts/gazette-archive01-'+name+'.png'});
  // Real RSS link and XML parsed from the combined Vite build.
  const xml=await gazette.evaluate(async()=>{const r=await fetch(document.querySelector('#rss').href);const d=new DOMParser().parseFromString(await r.text(),'application/xml');return {status:r.status,error:!!d.querySelector('parsererror'),guids:[...d.querySelectorAll('item guid')].map(e=>e.textContent)};});
  assert.deepEqual(xml,{status:200,error:false,guids:['blacklace-gazette-2027-01-01','blacklace-gazette-2026-12-30']});
  await gazette.close();
  assert.ok(await f.locator('#mj-scene[data-presence=away]').isVisible(),'original shell remains at guérite');
  // Real Sherlock presence signal fixture, not a local forced scene.
  feed={entries:[],residents:[{...mj,place:'port',scene:'marie-jeanne-booth',occupation:'welcome'}]};
  await f.locator('#mj-scene').evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await f.locator('#mj-scene[data-presence=here]').waitFor();
  await geometry();await p.screenshot({path:'artifacts/gazette-mj-'+name+'-here.png'});
  await f.locator('#leave-kiosk').tap();await f.locator('#port[data-phase=exterior]').waitFor();
  // BNN24 has its own existing direct visit; the actual optional link opens
  // the Gazette here, then the Gazette's real return reopens BNN24.
  await p.goto(base+'bnn24-studios/');
  await p.locator('#decor').evaluate(img=>img.decode());
  await p.locator('#newsletter').tap();
  await p.waitForURL(/newsletter\/\?from=bnn24$/);
  await p.locator('#edition-02').waitFor();
  await p.waitForFunction(()=>document.querySelector('#email-status').textContent.includes('momentanément indisponible'));assert.ok(await p.locator('#signup').isHidden());assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
  await p.locator('header a[href="../bnn24-studios/"]').tap();
  await p.locator('#newsletter').waitFor();
  await p.locator('#newsletter').tap();await p.locator('#edition-02').waitFor();
  if(name==='portrait'){
   await p.locator('#edition-02').getByRole('link',{name:/Découvrir la cascade/}).tap();
   if(await p.locator('#enter').isVisible())await p.locator('#enter').tap();
   await p.frameLocator('#scene').locator('#world[data-scene=waterfall] > img[data-layer=far]:not([hidden])').waitFor();
  }else{
   await p.locator('#edition-02').getByRole('link',{name:/Vers le Plateau Céleste/}).tap();
   await p.locator('#world[data-scene=celestial-plateau] > img[data-layer=far]:not([hidden])').waitFor();
  }
  assert.equal(gazetteRequests.length,3);assert.ok(gazetteRequests.every(r=>r.method==='GET'&&new URL(r.url).pathname.endsWith('/status')),JSON.stringify(gazetteRequests));assert.ok(mutations.every(r=>r.method==='POST'&&new URL(r.url).pathname==='/api/sherlock/visitor-count'),JSON.stringify(mutations));
  assert.deepEqual(errors,[]);await c.close();
  console.log('PASS',name,'MJ absent/present fixtures and geometry, real popup, preserved parent/exit, BNN24 actual visit/link/return, RSS XML, three exact illustrated plates and real onward link; only mock GET status; zero production mutations');
 }
}finally{await browser.close()}
