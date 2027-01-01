import {chromium,devices} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const home=new URL(base);const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
mkdirSync('artifacts',{recursive:true});
async function profile(name,viewport,night){
 const c=await browser.newContext({...devices['Pixel 7'],viewport,serviceWorkers:'block',reducedMotion:'reduce'});
 const mutations=[],gazetteRequests=[];const errors=[];
 await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;try{localStorage.setItem('blacklace-audio','off');sessionStorage.setItem('blacklace-audio','off')}catch{};},night?23:12);
 await c.route('**/*',r=>{
  const q=r.request(),u=new URL(q.url());if(u.pathname.includes('/api/blacklace-newsletter')){gazetteRequests.push([q.method(),u.pathname]);if(q.method()==='GET'&&u.pathname.endsWith('/status'))return r.fulfill({status:503,json:{status:'closed'},headers:{'access-control-allow-origin':'*'}});return r.abort()}
  if(q.method()!=='GET'){mutations.push([q.method(),u.pathname]);return r.abort()}
  if(/\.(mp3|wav|ogg)$/i.test(u.pathname))return r.abort();
  if(u.origin===home.origin)return r.continue();
  if(u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({json:{entries:[],residents:[]},headers:{'access-control-allow-origin':'*'}});
  if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({json:{phase:'phase-signal',night},headers:{'access-control-allow-origin':'*'}});
  if(u.pathname.endsWith('/api/sherlock/visitor-count'))return r.fulfill({json:{entries:0,sessions:0},headers:{'access-control-allow-origin':'*'}});
  return r.abort();
 });
 const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));
 const f=p.frameLocator('#scene');
 // Each independent venue starts at its existing public entry URL, with the
 // same browser/storage but a fresh shell document. Within each visit all
 // routes/returns remain real touch and keyboard actions. The prior hash-only
 // race after a child return was reproduced on unchanged main: the parent URL
 // can point to Rotas while the iframe remains in the loft. This does not
 // model a fresh link visit. Wait for the child load and then tap actual entry.
 const enter=async(route,ready)=>{await p.goto('about:blank');await p.goto(base+'island/?qa=1#'+encodeURIComponent(route),{waitUntil:'domcontentloaded'});await f.locator(ready).waitFor();await p.locator('#enter').waitFor({state:'visible'});await p.locator('#enter').tap();await p.locator('html[data-visitor-entered]').waitFor();await f.locator(ready).waitFor();};
 async function check(selector,source,label,openTab=false){
  const a=f.locator(selector);await a.waitFor();
  const panel=f.locator('.bl-gazette-dialog');assert.equal(await f.locator('.bl-gazette-dialog[open]').count(),0,'no panel before explicit invitation click');await f.locator('link[href*=invite-overlay]').waitFor({state:'attached'});
  const b=await a.boundingBox();assert.ok(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=viewport.width+1&&b.y+b.height<=viewport.height+1,JSON.stringify({name,label,b}));
  const hit=await a.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});assert.ok(hit,'real anchor hit '+label);
  for(const s of ['#island-bag','#full','#face-tool','#sound']){const other=p.locator(s);if(await other.isVisible()){const r=await other.boundingBox();assert.ok(b.x+b.width<=r.x||r.x+r.width<=b.x||b.y+b.height<=r.y||r.y+r.height<=b.y,'shell overlap '+label+' '+s)}}
  await p.screenshot({path:`artifacts/gazette-invite-${name}-${label}-rest.png`});
  await a.tap();await panel.waitFor();assert.equal(await panel.getAttribute('open'),'');assert.match(await panel.innerText(),/après vérification de sa disponibilité/);assert.equal(await panel.locator('input,form').count(),0);
  const link=panel.getByRole('link',{name:'Lire ou demander un abonnement (nouvel onglet)'});const url=new URL(await link.getAttribute('href'));assert.equal(url.searchParams.get('from'),source);assert.equal(url.hash,'#subscribe');assert.equal(url.origin,home.origin);
  const r=await panel.boundingBox();assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=viewport.width+1&&r.y+r.height<=viewport.height+1,JSON.stringify({name,label,r}));
  await p.screenshot({path:`artifacts/gazette-invite-${name}-${label}-open.png`});
  if(openTab){const opened=c.waitForEvent('page');await link.tap();const tab=await opened;await tab.locator('#subscribe').waitFor();assert.equal(new URL(tab.url()).searchParams.get('from'),source);await tab.waitForFunction(()=>document.querySelector('#email-status').textContent.includes('momentanément indisponible'));assert.ok(await tab.locator('#signup').isHidden());await tab.close();}else await panel.getByRole('button',{name:'Fermer la Gazette'}).tap();
  await panel.waitFor({state:'hidden'});assert.equal(await a.evaluate(el=>document.activeElement===el),true,'focus restored '+label);
  // Closing retains actual scene state, no navigation.
  assert.ok(await a.isVisible());console.log('PASS',name,label,source);
 }
 await p.clock.setFixedTime(new Date(night?'2027-01-01T22:00:00Z':'2027-01-01T11:00:00Z'));
 await enter('petit-port-rotas/?scene=quai','button[data-target=loft]');
 await f.locator('button[data-target=loft]').press('Enter');await f.locator('body[data-loft-stage=approche][data-loft-master]').waitFor();
 await f.locator('#forward').tap();await f.locator('body[data-loft-stage=seuil][data-loft-master]').waitFor();
 await f.locator('#forward').tap();await f.locator('body[data-loft-stage=interieur][data-loft-master]').waitFor();
 await check('#loft-gazette','loft','loft',true);
 await f.locator('#back').tap();await f.locator('body:not([data-loft-stage="interieur"])').waitFor();assert.ok(await f.locator('#loft-gazette').isHidden());
 await enter('map?place=rotas&room=boutiques','.rotas-visit[data-scene="shop"]');
 await check('.rv-gazette-note','boutiques','boutiques');
 // Actual store entrance; no fake departure or teleport.
 await f.getByRole('button',{name:'Entrer dans la boutique',exact:true}).tap();await f.locator('.rotas-visit[data-scene="shop-interior"]').waitFor();
 const a=f.locator('.rv-gazette-note');await a.waitFor();assert.equal(await a.getAttribute('data-gazette-invite'),'boutiques');
 await a.tap();await f.locator('.bl-gazette-dialog[open]').waitFor();await f.locator('.bl-gazette-close').press('Escape');await f.locator('.bl-gazette-dialog').waitFor({state:'hidden'});
 await f.getByRole('button',{name:'← Rue des boutiques',exact:true}).tap();await f.locator('.rotas-visit[data-scene="shop"]').waitFor();
 await f.locator('.rv-paths summary').tap();await f.locator('.rv-stops').getByRole('button',{name:'Salon de thé',exact:true}).tap();await f.locator('.rotas-visit[data-scene="tea-interior"]').waitFor();
 await a.tap();const tea=f.locator('.bl-gazette-dialog[open]');await tea.waitFor();assert.equal(new URL(await tea.locator('.bl-gazette-continue').getAttribute('href')).searchParams.get('from'),'salon-the');await p.screenshot({path:`artifacts/gazette-invite-${name}-tea-open.png`});await tea.locator('.bl-gazette-close').tap();
 await enter('feuch-rolls/','#counter');await check('#pepin-gazette','pepin','pepin');
 await f.locator('#switch').tap();await f.locator('#lab').waitFor();assert.ok(await f.locator('#pepin-gazette').isHidden());
 await enter('cafe-birdy/#baie','#baie:not([hidden])');await check('#birdy-gazette-baie','birdy','birdy');
 // Dismiss across all places; this is one preference, not a visitor record.
 await f.locator('#nav[href="#balade"]').tap();await f.locator('#balade:not([hidden])').waitFor();await f.locator('#nav[href="#comptoir"]').tap();await f.locator('#comptoir:not([hidden])').waitFor();await f.locator('#birdy-gazette-comptoir').waitFor();await f.locator('#birdy-gazette-comptoir').tap();await f.locator('.bl-gazette-dialog[open]').waitFor();await p.screenshot({path:`artifacts/gazette-invite-${name}-birdy-comptoir-open.png`});await f.locator('.bl-gazette-close').tap();
 await f.locator('#comptoir a[href="#terrasse"]').tap();
 const birdySeat=f.locator('#terrasse:not([hidden]) [data-gazette-invite],#soiree:not([hidden]) [data-gazette-invite]');await birdySeat.waitFor();await birdySeat.tap();await f.locator('.bl-gazette-dialog[open]').waitFor();await p.screenshot({path:`artifacts/gazette-invite-${name}-birdy-table-open.png`});await f.locator('.bl-gazette-hide').tap();assert.ok(await birdySeat.isHidden());
 await enter('map?place=rotas&room=boutiques','.rotas-visit[data-scene="shop"]');assert.ok(await f.locator('.rv-gazette-note').isHidden());
 assert.deepEqual(gazetteRequests,[['GET','/api/blacklace-newsletter/status']]);assert.ok(mutations.every(([method,path])=>method==='POST'&&path==='/api/sherlock/visitor-count'),JSON.stringify(mutations));
 assert.deepEqual(errors,[]);await c.close();
}
try{await profile('portrait',{width:393,height:851},false);await profile('landscape',{width:851,height:393},true);console.log('PASS all invitation routes, source, closed DOI, focus, voluntary global hide, original routes, only isolated GET status; no production requests');}finally{await browser.close()}
