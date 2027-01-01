import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const base='http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir('artifacts',{recursive:true});
try{
 for(const [width,height,phase] of [[393,851,'day'],[851,393,'night']]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:width<600?'no-preference':'reduce'});
  const media=/\.(?:mp3|ogg|wav|flac|m4a|aac|webm|mp4)(?:$|\?)/i;
  await context.route('**/*',route=>{
   const req=route.request(), url=req.url();
   return req.method()==='GET'&&url.startsWith(base)&&!media.test(url)?route.continue():route.abort();
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const area=async locator=>{const box=await locator.boundingBox();assert.ok(box);return box.width*box.height/(width*height);};
  await page.goto(base+'island/?qa=1');
  const scene=page.frameLocator('#scene'),g=scene.locator('[data-blacklace-notebook=greeting]');
  await g.locator('details[open]').waitFor();
  assert.equal(await g.getAttribute('data-chapter'),'1');
  assert.match(await g.innerText(),/Aloisia a façonné/);
  assert.ok(await scene.getByRole('button',{name:"Toucher l'écran pour débarquer."}).isVisible());
  assert.ok(await area(g)<.40,'Introduction occupies a limited part of the original welcome');
  await page.screenshot({path:`artifacts/arrival-notebook-${width}x${height}.png`});
  await g.getByRole('button',{name:'Chapitre suivant'}).tap();assert.match(await g.innerText(),/Les habitants ont oublié Aloisia/);
  await g.getByRole('button',{name:'Chapitre suivant'}).tap();assert.match(await g.innerText(),/Romans, jeux, vidéos, musique/);assert.match(await g.innerText(),/BNN24.*YouTube.*Instagram.*TikTok/);
  assert.equal(await g.getByRole('button',{name:'Chapitre suivant'}).isDisabled(),true);
  await g.getByRole('button',{name:'Chapitre précédent'}).tap();
  await g.locator('summary').tap();assert.equal(await g.locator('details').getAttribute('open'),null);
  await scene.getByRole('button',{name:'Aller directement au quai'}).tap();
  await scene.locator('#port[data-phase=dock]').waitFor();
  assert.ok(await scene.getByRole('button',{name:'Marcher vers la guérite →'}).isVisible());
  await page.goto(base+'porsa-rotas/?phase='+phase+'#quai');
  const p=page.locator('[data-blacklace-notebook=porsa]');
  await page.locator(width<600?'#porsa[data-place=quai][data-walk=walking]':'#porsa[data-place=quai][data-walk=idle]').waitFor();
  assert.equal(await p.getAttribute('data-chapter'),'2');
  assert.equal(await p.locator('details').getAttribute('open'),null);
  assert.ok(await area(p)<.05,'Collapsed chapter is a small nonblocking tab');
  await p.locator('summary').tap();assert.match(await p.innerText(),/Une mémoire oubliée/);
  assert.ok(await area(p)<.30,'Reading panel remains small');
  await page.screenshot({path:`artifacts/arrival-quai-${width}x${height}.png`});
  if(width>600){const [summary,prev]=await Promise.all([p.locator('summary').boundingBox(),p.getByRole('button',{name:'Chapitre précédent'}).boundingBox()]);assert.ok(summary.x+summary.width<=prev.x+2,'Disclosure does not overlap navigation controls');}
  await p.locator('summary').tap();
  const destination=page.getByRole('button',{name:width<600?'Rejoindre le rond-point maintenant':'Suivre le quai'});
  if(await destination.isVisible())await destination.tap();
  await page.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
  await page.waitForFunction(()=>document.querySelector('[data-blacklace-notebook=porsa]')?.getAttribute('data-chapter')==='3');
  assert.equal(await p.locator('details').getAttribute('open'),null);
  assert.ok(await area(p)<.05);
  await p.locator('summary').tap();
  assert.match(await p.innerText(),/Un monde de créations/);
  await page.screenshot({path:`artifacts/arrival-rond-${width}x${height}.png`});
  await p.locator('summary').tap();
  for(const name of ['Institut du Feuch','Rotas','Petit port de Rotas','Plage de Max Liberty']){
   const b=page.getByRole('button',{name,exact:name==='Rotas'});assert.ok(await b.isVisible(),name);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS arrival notebook, real port and quay, chapter navigation, nonblocking routes',width,height,phase);
  await context.close();
 }
} finally {await browser.close();}
