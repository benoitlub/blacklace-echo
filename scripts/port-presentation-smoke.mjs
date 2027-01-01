import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const wait=async(fn,timeout=15000,label='Condition de marche')=>{
 const start=Date.now();do{if(await fn())return;await new Promise(r=>setTimeout(r,90));}while(Date.now()-start<timeout);
 throw Error(label+' : délai dépassé');
};
await mkdir('artifacts',{recursive:true});
try {
 for(const [viewport,motion,completeLoop] of [
  [{width:390,height:844},'reduce',false],
  [{width:844,height:390},'no-preference',true]
 ]){
  const context=await browser.newContext({viewport,hasTouch:true,reducedMotion:motion});
  let traffic=0;
  await context.route('**/api/sherlock/visitor-count', route=>{if(route.request().method()==='POST')traffic++;return route.fulfill({status:200,json:{entries:0,sessions:0}})});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'island/?qa=1');
  const scene=page.frameLocator('#scene'), port=scene.locator('#port');
  const dialog=scene.getByRole('dialog',{name:'Présentation de Blacklace Island'});
  const open=scene.getByRole('button',{name:'Visite automatique de l’île'});
  const play=dialog.locator('#port-presentation-play'),canvas=dialog.locator('#port-presentation-vista');
  const motionState=()=>dialog.getAttribute('data-tour-motion');
  const f=async()=>Number(await dialog.getAttribute('data-tour-progress'));
  const z=async()=>Number(await dialog.getAttribute('data-tour-camera-z'));
  const look=async()=>Number(await dialog.getAttribute('data-tour-look-x'));
  await open.tap();
  await dialog.waitFor();
  await dialog.getByText('1 / 18',{exact:true}).waitFor();
  await wait(async()=>await dialog.getAttribute('data-tour-scene')==='porsa-quai',15000,'Quai projeté');
  assert.match(await dialog.locator('#port-presentation-title').textContent(),/Porsa Rotas/);
  assert.equal(await dialog.locator('img').count(),0,'Le guide ne doit plus être un diaporama');
  assert.equal(await play.getAttribute('aria-pressed'),String(motion==='no-preference'));
  assert.ok(await canvas.evaluate(c=>c.width>1&&c.height>1));
  if(motion==='reduce'){
   const held=await f(); await page.waitForTimeout(500); assert.equal(await f(),held,'Mouvement réduit : départ volontaire');
   await play.tap();
  }
  await wait(async()=>(await f())>.035,12000,'Camera initiale en marche');
  const f0=await f(),z0=await z(),first=await canvas.evaluate(c=>c.toDataURL());
  await wait(async()=>(await f())>f0+.045,12000,'La caméra doit progresser sur les pavés');
  const f1=await f(),z1=await z(),second=await canvas.evaluate(c=>c.toDataURL());
  assert.ok(f1>f0&&z1>z0&&first!==second,'La projection et les pixels se déplacent réellement');
  // Touch input on a moving viewport, not a click on a static frame.
  const box=await dialog.locator('#port-presentation-world').boundingBox();
  assert.ok(box&&box.width>120&&box.height>100,JSON.stringify(box));
  const client=await context.newCDPSession(page), x=box.x+box.width*.42, y=box.y+box.height*.52;
  const beforeDrag=await f(), priorLook=await look();
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  for(let i=1;i<=5;i++){
   await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*13,y,id:1}]});
   await page.waitForTimeout(100);
  }
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.ok((await f())>beforeDrag,'Le regard ne bloque pas la marche');
  assert.ok(Math.abs((await look())-priorLook)>10,'Le regard latéral se déplace indépendamment');
  assert.equal(await dialog.getAttribute('data-tour-scene'),'porsa-quai');
  await play.tap();
  assert.equal(await motionState(),'paused');
  const stopped=await f();await page.waitForTimeout(550);assert.equal(await f(),stopped,'Pause stable');
  const beforeCenter=Math.abs(await look());
  await dialog.getByRole('button',{name:'Recentrer le regard'}).tap();
  assert.ok(Math.abs(await look())<1||Math.abs(await look())<beforeCenter,'Le regard revient vers son axe naturel');
  assert.equal(await f(),stopped,'Recentrer ne fait pas avancer');
  await play.tap();
  // The host's bag remains usable without the guide moving behind the dialogue.
  const bag=page.locator('#bag-dialog');await page.locator('#island-bag').tap();await bag.waitFor();
  await page.waitForTimeout(100);const bagPosition=await f();await page.waitForTimeout(450);
  assert.equal(await f(),bagPosition,'Le sac ouvert suspend la marche sans perdre la position');
  await bag.getByRole('button',{name:'Fermer',exact:true}).tap();await bag.waitFor({state:'hidden'});
  await wait(async()=>await dialog.getAttribute('data-tour-scene')==='porsa-rond-point',25000,'Raccord réel quai → rond-point');
  assert.match(await dialog.locator('#port-presentation-title').textContent(),/rond-point/);
  await wait(async()=>(await f())>.025,10000,'Marche autour du rond-point');
  await page.screenshot({path:'artifacts/port-tour-'+viewport.width+'x'+viewport.height+'.png'});
  for(const control of ['#port-presentation-close','#port-presentation-play','#port-presentation-center']){
   const b=await dialog.locator(control).boundingBox();
   assert.ok(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=viewport.width&&b.y+b.height<=viewport.height,JSON.stringify(b));
  }
  if(completeLoop&&process.env.PORT_TOUR_QUICK!=='1'){
   // Let every remaining real leg finish in actual time, no artificial scene jump.
   const observed=new Set([1,2]);
   await wait(async()=>{
    // The final leg closes the native dialog asynchronously. A separate
    // role-locator visibility/read pair races that close and waits for a dialog
    // that has correctly disappeared. Sample both values in one browser tick
    // from the still-mounted port; only record a step while the tour is open.
    const snapshot=await port.evaluate(el=>{
     const view=el.querySelector('#port-presentation');
     return {open:view.open,label:view.querySelector('#port-presentation-count').textContent};
    });
    if(!snapshot.open)return true;
    observed.add(Number(snapshot.label.split('/')[0]));return false;
   },300000,'Retour naturel du sentier au quai');
   assert.deepEqual([...observed].sort((a,b)=>a-b),Array.from({length:18},(_,i)=>i+1),'Le parcours entier passe par les raccords');
  }else{
   await dialog.getByRole('button',{name:'Retour au port'}).tap();
  }
  assert.equal(await dialog.isVisible(),false);
  assert.equal(await port.getAttribute('data-phase'),'quay');
  assert.equal(await open.isVisible(),true);
  assert.equal(traffic,0,'La promenade guidée ne simule pas une entrée');
  // Both phases use complete original scenes. This verifies all loaded route
  // masters, without forcing a new day/night setting on the user's island.
  const assets=await port.evaluate(async()=>{
   const base=new URL('../',location.href);
   const {buildPortTour}=await import(new URL('port-tour-route.js?v=port-tour-1',base).href);
   const out=[];
   for(const phase of ['day','night']){
    const legs=buildPortTour(phase);
    for(const leg of legs){
     const scene=await leg.load();
     out.push({phase,id:leg.id,scene:scene.id,width:scene.image.naturalWidth,height:scene.image.naturalHeight});
    }
   }
   return out;
  });
  assert.equal(assets.length,36);
  assert.ok(assets.every(a=>a.width>0&&a.height>0));
  assert.equal(assets[0].id,'porsa:quai');
  assert.equal(assets[1].id,'porsa:rond-point');
  assert.equal(assets[17].id,'coastal:lantern-return');
  await scene.getByRole('button',{name:'Aller directement au quai'}).tap();
  await scene.locator('#port[data-phase="dock"]').waitFor();
  await scene.getByRole('button',{name:'Visite automatique',exact:true}).tap();
  await dialog.waitFor();
  await dialog.getByRole('button',{name:'Retour au port'}).tap();
  assert.equal(await port.getAttribute('data-phase'),'dock');
  assert.equal(await scene.getByRole('button',{name:'Marcher vers la guérite →'}).isVisible(),true);
  assert.equal(traffic,0);
  assert.deepEqual(errors,[]);
  console.log('PASS guided port walk',viewport,motion,{assets:assets.length,completeLoop:completeLoop&&process.env.PORT_TOUR_QUICK!=='1'});
  await context.close();
 }
} finally { await browser.close(); }
