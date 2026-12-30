import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const launchOptions={headless:true,args:['--no-sandbox','--disable-dev-shm-usage']};
if(process.env.CHROMIUM_PATH)launchOptions.executablePath=process.env.CHROMIUM_PATH;
const browser=await chromium.launch(launchOptions);
const dir=process.env.SCREENSHOT_DIR;
const mushroom='forest:Champignon du Feuch';
const key='blacklace.reading.chroniques-du-feuch-2026';
const screenshots=[];
async function screenshot(page,name){
 if(!dir)return;await page.screenshot({path:dir+'/'+name+'.png',animations:'disabled'});screenshots.push(name);
}
async function context(viewport,unlocked=false,night=false){
 const cx=await browser.newContext({viewport,hasTouch:true,isMobile:viewport.width<viewport.height,reducedMotion:'no-preference'});
 await cx.addInitScript(({mushroom,unlocked,night,key})=>{
  sessionStorage.setItem('blacklace-audio','off');
  localStorage.setItem('blacklace-audio','off');
  if(unlocked)localStorage.setItem('blacklace.passages.v1',JSON.stringify({'brumeux-library':true}));
  if(!localStorage.getItem('blacklace.finds.v1'))localStorage.setItem('blacklace.finds.v1',JSON.stringify({[mushroom]:{name:'Champignon du Feuch',kind:'mushroom',scene:'forest'}}));
  Object.defineProperty(Date.prototype,'getHours',{value:()=>night?23:12});
 },{mushroom,unlocked,night,key});
 // Never count QA visitors, call the Worker or fetch protected audio. No external
 // service is contacted; the existing public scene receives a deterministic fixture.
 await cx.route('**/*',route=>{
  const url=route.request().url();
  if(/\/api\//.test(url))return route.fulfill({json:{entries:[],residents:[],phase:'phase-signal',scope:'local',night,world:{hour:night?23:12,feuch:0}}});
  if(/\.(mp3|wav|ogg|mp4|mov|m4a|opus)(?:\?|$)/i.test(url))return route.abort();
  if(url.startsWith(base)||url.startsWith('data:')||url.startsWith('blob:'))return route.continue();
  return route.abort();
 });
 return cx;
}
async function ready(page,id){
 await page.locator('#world[data-scene="'+id+'"]').waitFor({timeout:60000});
}
async function libraryReady(page,night=false){
 await ready(page,'brumeux-library');
 await page.waitForFunction(()=>['far','middle','near'].every(name=>{
   const i=document.querySelector('#world .layer[data-layer="'+name+'"]');
   return i&&!i.hidden&&i.naturalWidth===1672&&i.naturalHeight===941;
 }),null,{timeout:60000});
 assert.ok(await page.locator('#world .layer[data-layer=far]').getAttribute('src').then(x=>x.includes('/brumeux-library/day/')));
 await page.locator('#brumeux-book:not([disabled])').waitFor();
 await page.waitForFunction(()=>document.querySelector('#brumeux-book img').naturalWidth>0,null,{timeout:60000});
 assert.equal(await page.locator('#brumeux-phase').isVisible(),night);
}
async function open(page,pages){
 await page.locator('#brumeux-book').tap();
 await page.getByRole('button',{name:'Lire '+pages+' pages',exact:true}).tap();
 await page.locator('#brumeux-reader:not([hidden])').waitFor();
 assert.equal(await page.locator('#stage').getAttribute('data-reading'),'true');
 assert.equal(await page.locator('#forward-marker').isVisible(),false);
 assert.equal(await page.locator('#island-bag').isVisible(),false);
 const box=await page.locator('#brumeux-reader').boundingBox();
 assert.ok(box.y>10&&box.y+box.height<=page.viewportSize().height+2,'book within viewport and view stays visible '+JSON.stringify(box));
 assert.ok(await page.locator('#brumeux-reading-paper .birdy-book-paragraph').count());
}
async function next(page){
 await page.locator('#brumeux-next-page').tap();
}
try{
 const portrait=await context({width:390,height:844}),p=await portrait.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 // A direct hash must not unlock an unvisited secret.
 await p.goto(base+'coastal-walk/#brumeux-library',{waitUntil:'domcontentloaded',timeout:120000});
 await ready(p,'coast');
 assert.equal(await p.locator('#brumeux-reading').isVisible(),false);
 await p.goto(base+'coastal-walk/#forest',{waitUntil:'domcontentloaded',timeout:120000});
 await ready(p,'forest');
 await p.getByRole('button',{name:'Sac · 1',exact:true}).tap();
 await p.getByRole('button',{name:'Manger · Champignon du Feuch',exact:true}).tap();
 const resonance=p.getByRole('button',{name:'✧ Résonance',exact:true});
 await resonance.waitFor({timeout:45000});await resonance.tap();
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('blacklace.passages.v1'))['brumeux-library']),true);
 await p.locator('#branch-marker[href="#brumeux-library"]').tap();await libraryReady(p);
 await p.waitForTimeout(6800);
 await screenshot(p,'Brumeux-portrait-halte');
 await p.locator('#brumeux-book').tap();
 await screenshot(p,'Brumeux-portrait-choix');
 await p.locator('#brumeux-dismiss').tap();
 await open(p,2);
 assert.match(await p.locator('#brumeux-reading-count').innerText(),/Page 1 · 1\/2/);
 await screenshot(p,'Brumeux-portrait-lecture');
 await next(p);
 assert.match(await p.locator('#brumeux-reading-count').innerText(),/Page 2 · 2\/2/);
 await next(p);assert.match(await p.locator('#brumeux-reading-status').innerText(),/La suite/);
 assert.equal(await p.locator('#brumeux-reading-buy').isVisible(),false);
 await next(p);
 assert.equal(await p.locator('#brumeux-reader').isVisible(),false);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'2');
 assert.equal(await p.locator('#brumeux-book').evaluate(e=>e===document.activeElement),true);
 await open(p,3);
 assert.match(await p.locator('#brumeux-reading-count').innerText(),/Page 3 · 1\/3/);
 await p.locator('#brumeux-put-book').tap();
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'2');
 assert.equal(await p.locator('#forward-marker').evaluate(e=>new URL(e.href).hash),'#forest');
 await p.locator('#forward-marker').tap();await ready(p,'forest');
 assert.equal(await p.locator('#brumeux-reading').isVisible(),false);
 assert.equal(await p.locator('#brumeux-reader').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('PASS portrait: locked direct hash, actual bag/Feuch resonance unlock, three exact layers, 2/3 pages, shared bookmark, close/return');
 await portrait.close();

 const landscape=await context({width:844,height:390},true,true),l=await landscape.newPage();
 l.on('pageerror',e=>errors.push(e.message));
 await l.goto(base+'coastal-walk/#brumeux-library',{waitUntil:'domcontentloaded',timeout:120000});await libraryReady(l,true);
 await screenshot(l,'Brumeux-paysage-halte');
 await open(l,3);await screenshot(l,'Brumeux-paysage-lecture');
 assert.match(await l.locator('#brumeux-reading-count').innerText(),/Page 1 · 1\/3/);
 await l.locator('#brumeux-reading-paper').press('ArrowRight');
 assert.match(await l.locator('#brumeux-reading-count').innerText(),/Page 2 · 2\/3/);
 assert.equal(await l.locator('#world').getAttribute('data-scene'),'brumeux-library');
 await l.locator('#brumeux-reading-paper').press('Escape');
 assert.equal(await l.locator('#brumeux-reader').isVisible(),false);
 assert.equal(await l.evaluate(k=>localStorage.getItem(k),key),'1');
 assert.equal(await l.locator('#forward-marker').evaluate(e=>new URL(e.href).hash),'#forest');
 await l.locator('#forward-marker').tap();await ready(l,'forest');
 assert.deepEqual(errors,[]);
 await landscape.close();
 console.log('PASS paysage: honest day fallback at night, book readable, keyboard navigation stays in room, Escape restores scene. Screenshots:',screenshots.join(', '));
}finally{await browser.close()}
