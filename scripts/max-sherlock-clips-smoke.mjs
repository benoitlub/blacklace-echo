import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const cors={'access-control-allow-origin':'*'};
const rows=[
 {id:'max',place:'max',available:true,occupation:'cocktails'},
 {id:'marty',place:'max',available:true,occupation:'chat'},
 {id:'natasha',place:'max',available:true,occupation:'chat'},
];
try{
 for(const [w,h] of [[393,851],[851,393]]){
  const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  let residents=rows,offline=false;
  await context.route('**/api/sherlock/public-feed',r=>offline?r.fulfill({status:503,headers:cors}):r.fulfill({json:{world:{hour:16,feuch:0},residents,entries:[],dialogues:[],signals:[]},headers:cors}));
  await context.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-feuch',night:false},headers:cors}));
  await context.route('**/api/sherlock/visitor-count',r=>r.abort());
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'map?place=max');
  const dock=page.getByRole('region',{name:'Dialogue du lieu'});
  const people=dock.getByRole('combobox',{name:'Avec qui parler'});
  await people.locator('option[value="max"]').waitFor({state:'attached'});
  await people.selectOption('marty');
  const portrait=dock.locator('.bl-inline-portrait');
  await portrait.evaluate(img=>img.decode());
  assert.equal(await portrait.getAttribute('alt'),'Marty');
  await people.selectOption('natasha');
  await portrait.evaluate(img=>img.decode());
  assert.equal(await portrait.getAttribute('alt'),'Natasha');
  await people.selectOption('max');
  await portrait.evaluate(img=>img.decode());
  assert.equal(await portrait.getAttribute('alt'),'Max');
  await dock.getByRole('button',{name:'Voir la préparation'}).click();
  const clip=page.locator('.max-encounter-clip');
  await clip.waitFor();
  await page.waitForFunction(()=>{const v=document.querySelector('.max-encounter-clip');return v?.readyState>=2&&v.currentTime>0;});
  assert.equal(await clip.getAttribute('aria-label'),'Max prépare un cocktail');
  // Sherlock moves Max elsewhere: no voice, portrait or Max video remaining.
  residents=rows.map(r=>r.id==='max'?{...r,place:'rotas'}:r);
  await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
  await clip.waitFor({state:'detached'});
  assert.equal(await dock.getByRole('button',{name:'Voir la préparation'}).count(),0);
  assert.equal(await people.locator('option[value="max"]').count(),0);
  assert.notEqual(await portrait.getAttribute('alt'),'Max');
  assert.equal(await dock.getByRole('textbox').count(),1);
  // A rest state is also unavailable even at the bar.
  residents=[{...rows[0],occupation:'rest'}];
  await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
  await dock.getByText('Personne à qui parler ici pour le moment.').waitFor();
  assert.equal(await portrait.count(),0);
  await dock.getByRole('button',{name:'Voir les cocktails'}).click();
  await page.getByRole('button',{name:'Observer les agrumes'}).click();
  await clip.waitFor();await page.waitForFunction(()=>{const v=document.querySelector('.max-encounter-clip');return v?.readyState>=2&&v.currentTime>0;});
  await page.getByRole('button',{name:'Retour au décor'}).click();
  await clip.waitFor({state:'detached'});
  // Restore Max, then lose the feed while his clip is playing.
  residents=[rows[0]];
  await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
  await dock.getByRole('button',{name:'Voir la préparation'}).click();
  await clip.waitFor();
  offline=true;
  await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
  await clip.waitFor({state:'detached'});
  await dock.getByText('Personne à qui parler ici pour le moment.').waitFor();
  assert.equal(await portrait.count(),0);
  assert.equal(await dock.getByRole('textbox').count(),0);
  await dock.getByRole('button',{name:'Voir les cocktails'}).click();
  await page.getByRole('button',{name:'Observer le verre lumineux'}).click();
  await clip.waitFor();await page.waitForFunction(()=>{const v=document.querySelector('.max-encounter-clip');return v?.readyState>=2&&v.currentTime>0;});
  await page.getByRole('button',{name:'Retour au décor'}).click();
  await clip.waitFor({state:'detached'});
  assert.equal(await page.locator('.max-world--bar').count(),1);
  assert.deepEqual(errors,[]);
  console.log(`PASS ${w}×${h}: trois portraits autorisés, vidéo Max retirée lors du départ/absence, deux clips indépendants et bar accessible sans Sherlock.`);
  await context.close();
 }
}finally{await browser.close();}
