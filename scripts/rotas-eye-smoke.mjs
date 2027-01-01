import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir('artifacts',{recursive:true});
try{
 for(const [name,viewport,night,reducedMotion] of [['portrait',{width:393,height:851},false,'reduce'],['landscape',{width:851,height:393},true,'no-preference']]){
  if(process.env.EYE_VIEWPORT&&process.env.EYE_VIEWPORT!==name)continue;
  const ctx=await browser.newContext({viewport,hasTouch:true,reducedMotion});
  await ctx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>30;Object.defineProperty(navigator,'vibrate',{value:()=>{window.__vibrated=(window.__vibrated||0)+1;return true}})},night?23:12);
  await ctx.route('**/*',async r=>{const url=new URL(r.request().url());if(url.origin===new URL(base).origin&&r.request().method()==='GET')return r.continue();if(url.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({json:{entries:[],residents:[]}});if(url.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({json:{phase:'phase-signal',night}});return r.abort()});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'island/');
  const scene=page.frameLocator('#scene'),find=(name)=>scene.getByRole('button',{name,exact:true});
  const state=()=>scene.locator('body').evaluate(()=>JSON.parse(localStorage.getItem('blacklace:lost-eye:v1')));
  const dialog=scene.getByRole('dialog',{name:'L’Œil égaré de Rotas'});
  const close=()=>dialog.getByRole('button',{name:'Fermer',exact:true}).tap();
  const hit=async(locator)=>{
   await locator.waitFor();
   // After the scene's camera framing transition, require a true clickable
   // centre in two consecutive samples. Do not force any pointer action.
   let result,consecutive=0;
   for(let n=0;n<40;n++){
    result=await locator.evaluate(el=>{const r=el.getBoundingClientRect(),actual=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {w:r.width,h:r.height,x:r.x,y:r.y,actual:actual?.outerHTML?.slice(0,200),hit:el.contains(actual)}});
    if(result.w>=44&&result.h>=44&&result.hit){if(++consecutive===2)return}else consecutive=0;
    await page.waitForTimeout(100);
   }
   assert.fail('No accessible 44px centre after framing: '+JSON.stringify(result));
  };
  await scene.locator('#arrival-intro').tap();await scene.locator('#enter-without-camera').tap();await scene.locator('#port[data-phase=dock]').waitFor();
  const coin=find('Examiner la pièce de cuivre');await hit(coin);await coin.locator('img').evaluate(i=>i.decode());
  await page.screenshot({path:`artifacts/rotas-eye-${name}-coin.png`});
  if(name==='portrait')await coin.press('Enter');else await coin.tap();
  await dialog.waitFor();await dialog.getByRole('button',{name:'Laisser la pièce'}).tap();assert.equal(await state(),null);
  await coin.tap();await dialog.getByRole('button',{name:'Ramasser la pièce'}).tap();assert.equal((await state()).mode,'active');
  assert.match(await dialog.innerText(),/rond-point/);assert.equal(await scene.locator('body').evaluate(()=>window.__vibrated||0),0);
  await page.screenshot({path:`artifacts/rotas-eye-${name}-take.png`});
  if(name==='landscape'){await dialog.getByLabel('Vibration tactile (facultative)').check();assert.equal((await state()).haptic,true)}
  await close();await scene.locator('#walk-to-mj').tap();await scene.locator('#port[data-phase=exterior]').waitFor();
  if(name==='landscape'){
   if(night)await scene.locator('#port[data-night-art-ready=true]').waitFor();
   await scene.locator('#mj-door').tap();await scene.locator('#arrival-guide-ideas').tap();
   await scene.getByRole('dialog',{name:'Quelques idées de visite'}).getByRole('button',{name:'Continuer vers le rond-point ↗'}).tap();
  }else{
   await scene.locator('#mj-exterior-explore').tap();await scene.locator('[data-place=roundabout]').tap();
  }
  await scene.locator('#porsa[data-place=quai]').waitFor();await scene.locator('[data-target=rond]').tap();await scene.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
  const mark=scene.locator('[data-eye-marker=rond]');await hit(mark);await page.screenshot({path:`artifacts/rotas-eye-${name}-rond.png`});
  // The actual animated guide has a new optional meaning only while a clue awaits.
  await scene.locator('.arrival-guide-follow').tap();await dialog.waitFor();await dialog.getByRole('button',{name:'Approcher la pièce'}).tap();assert.deepEqual((await state()).clues,['rond']);assert.match(await dialog.innerText(),/ACCUEILLIR/);
  assert.equal(await scene.locator('body').evaluate(()=>window.__vibrated||0),name==='landscape'?1:0);
  await close();assert.equal(await mark.isHidden(),true);
  const notebook=scene.locator('[data-blacklace-notebook=porsa]');
  await notebook.locator('summary').tap();await notebook.getByRole('button',{name:'Œil égaré · 1/3'}).tap();await dialog.waitFor();await dialog.getByRole('button',{name:'Mettre de côté'}).tap();assert.equal((await state()).mode,'paused');
  await notebook.getByRole('button',{name:'Œil égaré · 1/3'}).tap();await dialog.getByRole('button',{name:'Reprendre'}).tap();assert.equal((await state()).mode,'active');await close();await notebook.locator('summary').tap();
  await scene.locator('[data-target=rotas]').tap();if(reducedMotion!=='reduce'){await scene.locator('#porsa[data-walk=walking][data-branch=rotas]').waitFor();await scene.locator('[data-target=rotas]').tap()}
  await scene.locator('.rotas-visit[data-scene=square]').waitFor({timeout:30000});assert.match(await page.locator('#scene').getAttribute('src'),/map\?place=rotas&from=porsa-rotas/);
  const fountain=find('Fontaine centrale');await fountain.waitFor();await scene.locator('.rv-eye-resonant').waitFor();
  await page.screenshot({path:`artifacts/rotas-eye-${name}-fontaine.png`});await fountain.tap();await find('Relever le motif dans le carnet').tap();await find('Écouter la résonance de l’Œil').tap();await dialog.getByRole('button',{name:'Approcher la pièce'}).tap();assert.deepEqual((await state()).clues,['rond','fontaine']);await close();await find('Fermer le détail').tap();
  await find('Entrer dans la Maison de l’Œil').tap();await scene.locator('.rotas-visit[data-scene=eye-interior]').waitFor();const mosaic=find('Examiner la mosaïque');await mosaic.waitFor();const dome=find('Observer la résonance sous le dôme');await dome.waitFor();await page.screenshot({path:`artifacts/rotas-eye-${name}-maison.png`});await hit(dome);await dome.tap();await dialog.getByRole('button',{name:'Approcher la pièce'}).tap();assert.deepEqual((await state()).clues,['rond','fontaine','maison']);assert.match(await dialog.innerText(),/Que la pierre conserve/);await page.screenshot({path:`artifacts/rotas-eye-${name}-memory.png`});await close();
  await find('Retour à la place').tap();await scene.locator('.rotas-visit[data-scene=square]').waitFor();
  await scene.locator('.rv-paths summary').tap();await scene.getByRole('button',{name:/^Carnet · 2 trouvailles$/}).tap();
  const journal=scene.locator('[data-find=field-notebook]');await journal.waitFor();assert.match(await journal.innerText(),/La spirale du bassin/);assert.match(await journal.innerText(),/Que la pierre conserve/);await page.screenshot({path:`artifacts/rotas-eye-${name}-journal.png`});
  await find('Fermer le détail').tap();await scene.getByRole('link',{name:'← Rond-point de Porsa Rotas'}).tap();await scene.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();assert.equal(await mark.isHidden(),true);
  await notebook.locator('summary').tap();await notebook.getByRole('button',{name:'Œil égaré · mémoire retrouvée'}).tap();await dialog.waitFor();assert.match(await dialog.innerText(),/Que la pierre conserve/);
  await dialog.getByText('Recommencer cette découverte',{exact:true}).tap();await dialog.getByRole('button',{name:'Effacer les traces de l’Œil'}).tap();assert.equal((await state()).mode,'new');assert.deepEqual((await state()).clues,[]);
  await notebook.locator('summary').tap();await scene.locator('[data-target=rotas]').tap();if(reducedMotion!=='reduce'){await scene.locator('#porsa[data-walk=walking][data-branch=rotas]').waitFor();await scene.locator('[data-target=rotas]').tap()}
  await scene.locator('.rotas-visit[data-scene=square]').waitFor();await scene.locator('.rv-paths summary').tap();await scene.getByRole('button',{name:/^Carnet · 1 trouvaille$/}).tap();assert.match(await journal.innerText(),/La spirale du bassin/);assert.doesNotMatch(await journal.innerText(),/La pierre conserve/i);
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS',name,'ordinary shell, pickup/ignore, actual guide and three route clues, journal, return, haptic opt-in, reset preserves existing finds');
 }
}finally{await browser.close()}
