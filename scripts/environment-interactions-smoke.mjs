import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';import {environmentProfiles,profilesFor,imageGeometry} from '../public/environment-interactions.mjs';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
assert.equal(Object.keys(environmentProfiles).length,18);
assert.equal(profilesFor('siestodrome','day').length,0,'existing Siestodrome module stays independent');
assert.equal(profilesFor('brumeux-library','day').length,0);
for(const [scene,phases] of Object.entries(environmentProfiles))for(const [phase,rows] of Object.entries(phases)){for(const p of rows){assert.ok(p.u>0&&p.u<1&&p.v>0&&p.v<1,`${scene} ${phase}`)}assert.equal(new Set(rows.map(p=>p.id)).size,rows.length)}
assert.deepEqual(imageGeometry({left:0,top:0,width:400,height:800},{left:0,top:0},1600,800,'cover').point(.5,.5),[200,400]);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});await mkdir('artifacts',{recursive:true});
try{
 for(const [name,viewport,night,reducedMotion] of [['portrait',{width:393,height:851},false,'no-preference'],['landscape',{width:851,height:393},true,'reduce']]){
  if(process.env.LIFE_VIEWPORT&&process.env.LIFE_VIEWPORT!==name)continue;
  const c=await b.newContext({viewport,hasTouch:true,reducedMotion});
  await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>30;sessionStorage.setItem('blacklace-audio','off')},night?23:12);
  await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===new URL(base).origin&&r.request().method()==='GET')return r.continue();if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night}});if(u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[]}});return r.abort()});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const f=p.frameLocator('#scene');
  const layer=f.locator('.bl-environment-interactions');
  const hook=id=>f.locator(`[data-environment-id="${id}"]`);
  async function point(id){const marker=hook(id);await marker.waitFor();const bounds=await marker.boundingBox();assert.ok(bounds&&bounds.width>=44&&bounds.height>=44,JSON.stringify(bounds));return [bounds.x+bounds.width/2,bounds.y+bounds.height/2]}
  async function touch(id,kind){
   const marker=hook(id),[x,y]=await point(id);
   // Touch the actual illustrated coordinates, not a synthetic click.
   const hit=await marker.evaluate(el=>{const r=el.getBoundingClientRect();const current=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return current?.closest('button,a,dialog,summary')?.outerHTML||null});assert.equal(hit,null,hit);
   const cv=layer.locator('canvas');const before=await cv.evaluate(el=>el.toDataURL());await p.touchscreen.tap(x,y);
   await layer.locator(':scope').waitFor();
   await p.waitForFunction(({id})=>document.querySelector('#scene').contentDocument.querySelector('.bl-environment-interactions')?.dataset.reaction===id,{id},{timeout:5000});
   await p.waitForTimeout(150);
   assert.equal(await layer.getAttribute('data-reaction-kind'),kind);
   if(kind==='plant'){
    await p.waitForFunction(()=>document.querySelector('#scene').contentDocument.querySelector('.bl-environment-interactions')?.dataset.motionSample==='true',null,{timeout:5000});
    assert.notEqual(await cv.evaluate(el=>el.toDataURL()),before,'real moving artwork pixels painted');
   }
   await p.screenshot({path:`artifacts/environment-${name}-${id}-active.png`});
   await p.waitForTimeout(1600);
   if(kind==='bird')assert.equal(await marker.isHidden(),true,'bird flies away, no immediate respawn');
  }
  await p.goto(base+'island/');await f.locator('#arrival-intro').tap();await f.locator('#enter-without-camera').tap();await f.locator('#port[data-phase=dock]').waitFor();await layer.waitFor({state:'attached'});
  if(!night){await hook('gull').waitFor();await p.screenshot({path:`artifacts/environment-${name}-gull-before.png`});await touch('gull','bird')}
  else assert.equal(await hook('gull').count(),0,'no diurnal gull at night');
  // Existing quest token and modal are still real controls, never a scenery tap.
  const coin=f.getByRole('button',{name:'Examiner la pièce de cuivre',exact:true});await coin.tap();
  const eye=f.getByRole('dialog',{name:'L’Œil égaré de Rotas'});await eye.getByRole('button',{name:'Ramasser la pièce'}).tap();await eye.getByRole('button',{name:'Fermer',exact:true}).tap();
  await f.locator('#walk-to-mj').tap();await f.locator('#port[data-phase=exterior]').waitFor();
  // Existing real route through MJ board protects the continuously animated landmark.
  if(night)await f.locator('#port[data-night-art-ready=true]').waitFor();
  await f.locator('#mj-door').tap();await f.locator('#arrival-guide-ideas').tap();
  await f.getByRole('dialog',{name:'Quelques idées de visite'}).getByRole('button',{name:'Continuer vers le rond-point ↗'}).tap();
  await f.locator('#porsa[data-place=quai]').waitFor();
  if(reducedMotion!=='reduce'){await f.locator('#porsa[data-walk=walking]').waitFor();await f.locator('#porsa-pause').tap()}
  else await f.locator('#porsa[data-walk=idle]').waitFor();
  // The actual window box in the base master and the actual painter (day)
  // versus object-cover (night/reduced) sample their own visible pixels.
  await hook('quay-vine').waitFor();
  await p.screenshot({path:`artifacts/environment-${name}-quay-vine-before.png`});await touch('quay-vine','plant');
  // Prove ordinary touch navigation immediately after a real plant reaction,
  // separately from the CDP drag. Chromium can suppress the synthetic click
  // immediately following a captured drag (already documented in crossroads).
  await f.locator('[data-target=rond]').tap();await f.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
  if(reducedMotion!=='reduce'){
   await f.locator('#porsa-back').tap();await f.locator('#porsa[data-place=quai][data-walk=idle]').waitFor();
   const [x,y]=await point('quay-vine'),count=await layer.getAttribute('data-reaction-count'),previous=Number(await f.locator('#porsa').getAttribute('data-look-x'));
   const cdp=await c.newCDPSession(p);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+52,y:y+3,id:1}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.ok(Math.abs(Number(await f.locator('#porsa').getAttribute('data-look-x'))-previous)>10,'drag starting on plant still moves the real camera');
   assert.equal(await layer.getAttribute('data-reaction-count'),count,'drag is not another activation');
   // The genuine keyboard controls remain available after the same gesture.
   await f.getByRole('button',{name:'Suivre le quai',exact:true}).press('Enter');
   await f.locator('#porsa[data-place=quai][data-walk=walking]').waitFor();
   await f.getByRole('button',{name:'Rejoindre le rond-point maintenant',exact:true}).press('Enter');
   await f.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
  }
  const rondPlant=name==='portrait'?'arch-flowers':'vase-flowers';await hook(rondPlant).waitFor();await touch(rondPlant,'plant');
  const count=await layer.getAttribute('data-reaction-count');
  await f.locator('[data-eye-marker=rond]:not([hidden])').tap();await eye.getByRole('button',{name:'Approcher la pièce'}).tap();await eye.getByRole('button',{name:'Fermer',exact:true}).tap();
  assert.equal(await layer.getAttribute('data-reaction-count'),count,'quest is separate');
  assert.deepEqual(await f.locator('body').evaluate(()=>JSON.parse(localStorage.getItem('blacklace:lost-eye:v1')).clues),['rond']);
  await f.locator('[data-target=rotas]').tap();if(reducedMotion!=='reduce'){await f.locator('#porsa[data-walk=walking][data-branch=rotas]').waitFor();await f.locator('[data-target=rotas]').tap()}
  await f.locator('.rotas-visit[data-scene=square]').waitFor();await layer.waitFor({state:'attached'});
  // The square's point can be below the natural landscape crop in landscape;
  // the market is an existing clearly visible real route.
  if(name==='portrait'){await hook('dome-ivy').waitFor();await touch('dome-ivy','plant')}
  await f.locator('.rv-paths summary').tap();await f.getByRole('navigation',{name:'Étapes de la promenade'}).getByRole('button',{name:'Marché',exact:true}).tap();await f.locator('.rotas-visit[data-scene=market]').waitFor();
  const leaf=hook('market-flowers');await leaf.waitFor();await leaf.press('Enter');
  await p.waitForFunction(()=>document.querySelector('#scene').contentDocument.querySelector('.bl-environment-interactions')?.dataset.motionSample==='true');
  await p.screenshot({path:`artifacts/environment-${name}-market-keyboard.png`});await p.waitForTimeout(1600);assert.deepEqual(await f.locator('body').evaluate(()=>JSON.parse(localStorage.getItem('blacklace:lost-eye:v1')).clues),['rond']);
  await f.getByRole('link',{name:'← Rond-point de Porsa Rotas'}).tap();await f.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
  await f.locator('[data-target=plage]').tap();if(reducedMotion!=='reduce'){await f.locator('#porsa[data-walk=walking][data-branch=plage]').waitFor();await f.locator('[data-target=plage]').tap();await f.locator('#porsa[data-place=plage][data-walk=walking]').waitFor();await f.locator('#porsa-pause').tap();}
  else await f.locator('#porsa[data-place=plage][data-walk=idle]').waitFor();
  if(!night&&await hook('beach-gull').isVisible()){await touch('beach-gull','bird')}
  await f.locator('[data-target=max]').tap();if(reducedMotion!=='reduce'&&await f.locator('#porsa[data-place=plage][data-walk=walking]').isVisible())await f.locator('[data-target=max]').tap();
  await f.locator('.max-visit').waitFor();await f.getByRole('link',{name:'Sortir du Max ↗'}).tap();await f.locator('#stage[data-scene=junction][data-walk=idle]').waitFor();
  await f.locator('[data-target=cote]').tap();await f.locator('#stage[data-scene=cote][data-walk=idle]').waitFor({timeout:30000});
  await f.locator('[data-target=coast-exit]').tap();await f.locator('#world[data-scene=coast]').waitFor({timeout:30000});
  // Direct actual walking route; stop first so interaction cannot be confused
  // with automatically progressing camera.
  if(reducedMotion!=='reduce'){await f.locator('#stage[data-walk=walking]').waitFor();await f.locator('#walk-pause').tap()}
  await hook('coast-fern').waitFor();await touch('coast-fern','plant');
  await f.locator('#forward-marker').tap();await f.locator('#world[data-scene=coast-forest]').waitFor();
  if(reducedMotion!=='reduce'){await f.locator('#stage[data-walk=walking]').waitFor();await f.locator('#walk-pause').tap()}
  // The orchid is in a real middle layer. If the true frame crops it, the
  // module must not fake a position. A direct static view covers this case.
  if(await hook('orchid').isVisible())await touch('orchid','plant');
  assert.deepEqual(errors,[]);await c.close();console.log('PASS',name,'ordinary route, real art touch, bird/plant, native projections, keyboard, reduced motion and return');
 }
} finally{await b.close()}
