import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const names=['marie-jeanne','natasha','slobodane','lolo','nikolas','ludmila','max','marty'];
const fixture={world:{cycle:97,hour:3,feuch:0},residents:names.map(id=>({id,place:id==='marty'?'ludmila':'rotas',available:true,occupation:null})),entries:names.map(actor=>({id:'presence:97:'+actor,cycle:97,actor,kind:'waited',place:actor==='marty'?'ludmila':'rotas'})),dialogues:[{id:'97:0:0',cycle:97,place:'rotas',speaker:'lolo',text:'Parole de test archivée par Sherlock.'},{id:'26:0:0',cycle:26,place:'rotas',speaker:'natasha',text:'Parole plus ancienne pour le test.'}],signals:[]};
const payload=process.env.REAL_SIGNAL?JSON.parse(await readFile(process.env.REAL_SIGNAL,'utf8')):fixture;
await mkdir('artifacts',{recursive:true});
try{
 for(const [w,h] of [[393,851],[851,393]]){
  const c=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  await c.addInitScript(()=>{sessionStorage.setItem('blacklace-audio','off');localStorage.setItem('blacklace-audio','off')});
  let gets=0,offline=false;const writes=[],errors=[];
  await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/api/sherlock/public-feed')){if(r.request().method()!=='GET')writes.push(r.request().method());gets++;return offline?r.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:'offline'}):r.fulfill({headers:{'access-control-allow-origin':'*'},json:payload});}if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal'}});return u.hostname==='127.0.0.1'&&r.request().method()==='GET'?r.continue():r.abort()});
  const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));await p.goto(base+'island/?qa=1#'+encodeURIComponent('map?place=rotas'),{waitUntil:'domcontentloaded'});
  await p.locator('#enter').click();
  const frame=p.frameLocator('#scene'),button=frame.getByRole('button',{name:'Consulter le signal des habitants'});
  await button.waitFor();assert.match(await button.innerText(),/Habitants · 7/);
  await p.screenshot({path:'artifacts/resident-signal-closed-'+w+'.png',timeout:120000});
  await p.waitForTimeout(350);
  assert.equal(await frame.getByRole('region',{name:'Dialogue du lieu'}).count(),0,'aggregate does not pretend a physical conversation');
  const start=gets;await button.tap();
  const panel=frame.getByRole('complementary',{name:'Signal des habitants'});
  await panel.waitFor();assert.match(await panel.innerText(),/cycle 97/);
  assert.match(await panel.innerText(),/7 disponibles au dernier signal/);
  assert.match(await panel.innerText(),/Chez Ludmila/);assert.match(await panel.innerText(),/Marty/);
  const select=panel.getByRole('combobox',{name:'Choisir un habitant du signal'});
  const selectBox=await select.boundingBox(),panelBox=await panel.boundingBox();assert.ok(selectBox&&panelBox&&selectBox.y>=panelBox.y&&selectBox.y+selectBox.height<=panelBox.y+panelBox.height+1,'resident selector visible without scrolling');
  await select.selectOption('lolo');
  assert.match(await panel.innerText(),/Emplacement précis non confirmé/);
  const actual=payload.dialogues.filter(d=>d.speaker==='lolo').at(-1)?.text;
  if(actual)assert.ok((await panel.innerText()).includes(actual),'display persisted line, not generated');
  assert.match(await panel.innerText(),/non réponses à ta visite/);
  assert.equal(await panel.locator('.bl-two-options').count(),0);
  assert.ok(gets-start<=1,'opening directory does not trigger a new fetch');
  const bounds=await panel.boundingBox();assert.ok(bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=w+1&&bounds.y+bounds.height<=h+1);
  await p.screenshot({path:'artifacts/resident-signal-'+w+'.png',timeout:120000});
  await select.selectOption('marty');assert.match(await panel.locator('.rv-signal-location').innerText(),/Marty.*Chez Ludmila/);
  await select.selectOption('natasha');assert.match(await panel.locator('.rv-signal-location').innerText(),/Natasha.*Rotas.*Emplacement précis non confirmé/);
  await panel.getByRole('button',{name:'Fermer le détail'}).tap();await panel.waitFor({state:'hidden'});await button.waitFor();await p.waitForTimeout(100);
  assert.equal(await button.evaluate(e=>document.activeElement===e),true,'focus returns');
  // Existing real route menu still works, no teleport added.
  await frame.locator('.rv-paths summary').tap();
  await frame.getByRole('navigation',{name:'Étapes de la promenade'}).getByRole('button',{name:'Marché',exact:true}).tap();await frame.locator('.rotas-visit[data-scene=market]').waitFor();
  await button.tap();await panel.waitFor();assert.match(await panel.innerText(),/cycle 97/);
  await panel.getByRole('combobox').focus();await p.keyboard.press('Escape');await panel.waitFor({state:'hidden'});await button.waitFor();await p.waitForTimeout(100);assert.equal(await button.evaluate(e=>document.activeElement===e),true,'Escape returns focus');
  await button.tap();await panel.waitFor();
  if(w===393){offline=true;await panel.getByText(/Le dernier signal n’est pas accessible/).waitFor({timeout:22000});assert.equal(await panel.locator('blockquote').count(),0,'no stale unavailable dialogue');}
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);console.log('PASS actual shell',w,h,'8 residents, 7 Rotas, Marty Ludmila, persisted quote, no fabricated scene, no new polling or POST, route and focus');
  await c.close();
 }
}finally{await browser.close()}
