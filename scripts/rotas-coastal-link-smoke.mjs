import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const origin=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const route='map?place=rotas&room=cote';
try {
 for(const [viewport,reducedMotion] of [[{width:393,height:851},'reduce'],[{width:820,height:360},'no-preference']]){
  const c=await b.newContext({viewport,reducedMotion,hasTouch:true,isMobile:true,timezoneId:'Europe/Paris'});
  await c.addInitScript(()=>sessionStorage.setItem('blacklace-audio','off'));
  await c.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-signal'}}));
  await c.route('**/api/sherlock/public-feed',r=>r.fulfill({json:{entries:[],residents:[],world:{hour:12,feuch:0}}}));
  const p=await c.newPage(),errors=[];p.setDefaultTimeout(16000);
  await p.clock.setFixedTime(new Date('2026-12-26T13:00:00Z'));
  p.on('pageerror',e=>errors.push(String(e)));
  const scene=p.frameLocator('#scene');
  await p.goto(origin+'island/#'+encodeURIComponent(route));
  await scene.locator('.rotas-visit[data-scene="coast"]').waitFor();
  await p.locator('#enter').click();
  const token=await p.evaluate(()=>window.rotasCheck=crypto.randomUUID());
  await scene.getByRole('link',{name:/Longer les maisons blanches/}).tap();
  await scene.locator('#promenade[data-route="aller"]').waitFor();
  await scene.locator('#paysage-fixe').evaluate(x=>x.decode());
  if(reducedMotion==='reduce'){
    assert.equal(await scene.locator('#pause').isHidden(),true);
    assert.notEqual(await scene.locator('#promenade').getAttribute('data-motion'),'marche');
  }else{
    await scene.locator('#promenade[data-motion="marche"]').waitFor();
    await scene.getByRole('button',{name:'Suspendre la marche'}).tap();
    assert.equal(await scene.getByRole('button',{name:'Reprendre la marche'}).count(),1);
  }
  await scene.getByRole('link',{name:/Découvrir la baie/}).tap();
  const overlook=scene.locator('#overlook');
  await overlook.waitFor();
  await scene.locator('#master').evaluate(x=>x.decode());
  assert.equal(await scene.locator('#master').evaluate(x=>x.naturalWidth),2304);
  if(reducedMotion==='reduce') assert.equal(await overlook.getAttribute('data-depth'),'false');
  else await scene.locator('#overlook[data-depth="true"]').waitFor();
  await scene.getByRole('link',{name:/Suivre le sentier/}).tap();
  await scene.locator('#world[data-scene="coast"]').waitFor();
  await scene.getByRole('link',{name:'Vers Rotas par les maisons',exact:true}).tap();
  await scene.locator('#promenade[data-route="retour"]').waitFor();
  const reverse=scene.locator('#paysage-fixe');
  assert.match(await reverse.getAttribute('src'),/rotas-retour.webp$/);
  await reverse.evaluate(x=>x.decode());
  await scene.getByRole('link',{name:'Observer la baie',exact:true}).waitFor();
  if(reducedMotion==='no-preference'){
    await scene.locator('#promenade[data-motion="marche"]').waitFor();
    await scene.getByRole('button',{name:'Suspendre la marche'}).tap();
    await scene.getByRole('button',{name:'Reprendre la marche'}).tap();
    await scene.locator('#sortie[data-arrived=true]').waitFor({timeout:30000});
  }else await p.waitForTimeout(1200);
  assert.equal(await scene.locator('#promenade[data-route="retour"]').count(),1);
  assert.equal(await scene.locator('#overlook').count(),0,'aucun détour automatique par la baie');
  assert.equal(await scene.locator('#sortie').getAttribute('href'),'../map?place=rotas&room=cote');
  await scene.getByRole('link',{name:'Observer la baie',exact:true}).tap();
  await scene.locator('#overlook').waitFor();
  await scene.getByRole('link',{name:'Continuer vers Rotas →',exact:true}).tap();
  await scene.locator('#promenade[data-route="retour"]').waitFor();
  await scene.getByRole('link',{name:/Revenir à Rotas/}).tap();
  await scene.locator('.rotas-visit[data-scene="coast"]').waitFor();
  assert.equal(await p.evaluate(()=>window.rotasCheck),token,'Même session de visite, aucun détour par le port');
  assert.deepEqual(errors,[]);
  console.log(`PASS Rotas → maisons → baie → côte → maisons (baie facultative) → Rotas, même session : ${viewport.width}×${viewport.height}`);
  await c.close();
 }
}finally{await b.close()}
