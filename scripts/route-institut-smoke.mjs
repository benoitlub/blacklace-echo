import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
try {
 for(const [width,height,night] of [[393,851,false],[820,360,true]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;sessionStorage.setItem('blacklace-audio','off');},night?23:12);
  await c.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night}}));
  await c.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  // The actual upper-Rotas entry inside the shared island shell.
  await p.goto(base+'island/#'+encodeURIComponent('map?place=rotas&room=hauteurs'));
  const f=p.frameLocator('#scene'),enter=p.locator('#enter');
  if(await enter.isVisible())await enter.tap();
  await f.getByRole('link',{name:'Vers l’Institut du Feuch',exact:true}).tap();
  const far=async k=>await f.locator('#scene-art[src$="/'+k+'-'+(night?'nuit':'jour')+'.webp"]:not([hidden]), #scene-art[src$="./assets/'+k+'-'+(night?'nuit':'jour')+'.webp"]:not([hidden])').first().waitFor();
  await far('lisiere');assert.equal(await f.locator('#door').isVisible(),false);
  await f.locator('#walk').tap();await far('virage');assert.equal(await f.locator('#door').isVisible(),false);
  await f.locator('#walk').tap();await far('parvis');
  await f.locator('#door').tap();
  const porch=f.getByRole('link',{name:'Retour au parvis',exact:true});
  await f.locator('.portal-games').tap();
  const terminal=f.getByRole('button',{name:'Ouvrir la borne de jeux',exact:true});await terminal.waitFor();
  await terminal.press('Enter');const games=f.getByRole('dialog',{name:'Borne de jeux Blacklace'});await games.waitFor();
  assert.equal(await games.getByRole('link').count(),4);await games.getByRole('button',{name:'Retour au décor'}).click();await games.waitFor({state:'hidden'});
  await porch.tap();await far('parvis');
  for(const stop of ['virage','lisiere']){await f.locator('#back').tap();await far(stop);}
  await f.locator('#back').tap();
  await f.getByRole('link',{name:'Vers l’Institut du Feuch',exact:true}).waitFor();
  assert.equal(await f.locator('.rotas-visit').count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS Institut',width,height,night?'nuit':'jour','Rotas → dehors → hall facultatif → même escalier');
  await c.close();
 }
} finally { await b.close(); }
