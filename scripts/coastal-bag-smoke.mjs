import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const launchOptions = { headless: true, args: ['--no-sandbox'] };
if (process.env.CHROMIUM_PATH) launchOptions.executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(launchOptions);
const mushroom = 'forest:Champignon du Feuch';
const amber = 'refuge:Champignon ambré';

async function fixture() {
  const cx = await browser.newContext({
    viewport: { width: 393, height: 851 }, isMobile: true, hasTouch: true,
    reducedMotion: 'no-preference',
  });
  await cx.addInitScript(({ mushroom, amber }) => {
    localStorage.setItem('blacklace-audio','off');
    if (localStorage.getItem('blacklace.finds.v1')) return;
    const bag = Object.fromEntries(Array.from({ length: 7 }, (_, i) =>
      ['test-prism-'+i, { name: 'Éclat de test '+i, kind: 'crystal', scene: 'coast' }]));
    bag[mushroom] = { name: 'Champignon du Feuch', kind: 'mushroom', scene: 'forest' };
    bag[amber] = { name: 'Champignon ambré', kind: 'mushroom', scene: 'refuge' };
    bag['pepin-feuch-roll'] = { name: 'Feuch Roll de Pépin', kind: 'feuch-roll', scene: 'feuch-rolls' };
    localStorage.setItem('blacklace.finds.v1', JSON.stringify(bag));
  }, { mushroom, amber });
  await cx.route('**/api/**', route => route.fulfill({ json: { entries: [], residents: [], world: { hour: 12, feuch: 0 }, phase: 'phase-signal' } }));
  return cx;
}
function bagButton(page, number) {
  return page.getByRole('button', { name: 'Sac · '+number, exact: true });
}
async function eat(page, previous, label) {
  await bagButton(page, previous).tap();
  await page.getByRole('button', { name: 'Manger · '+label, exact: true }).tap();
  await bagButton(page, previous-1).waitFor();
}
async function consumed(page, key) {
  assert.equal(await page.evaluate(k => Number.isFinite(JSON.parse(localStorage.getItem('blacklace.finds.v1'))[k].consumedAt), key), true);
}
try {
  // Test physical drag in motion, before the accelerated-clock continuity check.
  for(const viewport of [{width:393,height:851},{width:851,height:393}]){
    const c=await browser.newContext({viewport,hasTouch:true,isMobile:viewport.width<viewport.height,reducedMotion:'no-preference'});
    await c.addInitScript(()=>sessionStorage.setItem('blacklace-audio','off'));
    await c.route('**/api/**',route=>route.fulfill({json:{entries:[],residents:[],phase:'phase-signal',night:false}}));
    const page=await c.newPage();
    await page.goto(base+'coastal-walk/#coast');
    await page.locator('#stage[data-walk="walking"]').waitFor();
    await page.waitForFunction(()=>Number(document.querySelector('#walk-progress').style.transform.match(/scaleX\((.+)\)/)?.[1])>.015);
    const cdp=await c.newCDPSession(page);
    const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(x),y:Math.round(y)}]});
    const read=()=>page.locator('#stage').evaluate(e=>({progress:Number(document.querySelector('#walk-progress').style.transform.match(/scaleX\((.+)\)/)?.[1]),look:Number(e.style.getPropertyValue('--x')),camera:+e.dataset.cameraX,scene:document.querySelector('#world').dataset.scene}));
    const y=viewport.height*.68,x=viewport.width*.43;
    await touch('touchStart',x,y);
    const prior=await read();
    await touch('touchMove',viewport.width*.72,y);
    await page.waitForTimeout(400);
    const during=await read();
    assert.ok(during.progress>prior.progress+.012,'walk continues while finger is held '+JSON.stringify({prior,during}));
    assert.ok(Math.abs(during.look-prior.look)>.3&&Math.abs(during.camera-prior.camera)>12,'same camera changes direction');
    assert.equal(during.scene,'coast','drag stays on current trail segment');
    await touch('touchEnd',viewport.width*.72,y);
    await page.locator('#walk-pause').tap();
    const paused=await read();await page.waitForTimeout(200);assert.equal((await read()).progress,paused.progress,'explicit pause still works');
    console.log('PASS marche et regard simultanés',viewport);await c.close();
  }
  const cx=await fixture(), coastal=await cx.newPage();
  const errors=[];
  coastal.on('pageerror', e => errors.push(e.message));
  await coastal.goto(base+'coastal-walk/#coast-forest');
  await coastal.locator('#world[data-scene="coast-forest"] .layer:not([hidden])').first().waitFor();
  await eat(coastal, 10, 'Champignon du Feuch');
  await consumed(coastal, mushroom);
  await coastal.waitForFunction(()=>getComputedStyle(document.querySelector('#world .layer:not([hidden])')).filter.includes('blacklace-liquid'));
  await bagButton(coastal,9).tap();
  assert.equal(await coastal.getByRole('button',{name:'Manger · Champignon du Feuch',exact:true}).count(),0);
  await coastal.getByRole('button',{name:'Activer · Feuch Roll de Pépin',exact:true}).tap();
  await coastal.waitForFunction(()=>getComputedStyle(document.documentElement).getPropertyValue('--roll-warm').includes('sepia'));
  assert.equal(await bagButton(coastal,9).isVisible(),true);
  assert.deepEqual(errors,[]);
  await cx.close();

  // Check continuous walking in a fresh mobile session, with no film button or start tap.
  const journey=await fixture(), tour=await journey.newPage();
  tour.on('pageerror', e => errors.push(e.message));
  await tour.addInitScript(()=>{
    // Use real frames, but accelerate the camera clock. Keep other timing APIs intact.
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>raf(t=>fn(t*9));
  });
  await tour.goto(base+'island/#'+encodeURIComponent('coastal-walk/#coast'));
  const child=tour.frameLocator('#scene');
  await child.locator('#walk-surface.visible').waitFor();
  await tour.locator('#enter').tap();
  await child.locator('#stage[data-walk="walking"]').waitFor();
  await child.locator('#walk-pause').tap();
  await child.locator('#stage[data-walk="paused"]').waitFor();
  assert.ok(await child.locator('#film-walk').isHidden());
  const progress=await child.locator('#walk-progress').getAttribute('style');
  await tour.waitForTimeout(250);
  assert.equal(await child.locator('#walk-progress').getAttribute('style'),progress);
  await child.locator('#walk-pause').tap();
  await child.locator('#world[data-scene="coast-forest"]').waitFor();
  await child.locator('#world[data-scene="sator"]').waitFor();
  await child.locator('#stage[data-walk="arrived"]').waitFor();
  assert.equal(await child.locator('#forward-marker').getAttribute('href'),'#forest');
  await child.locator('#forward-marker').tap();
  await child.locator('#world[data-scene="forest"]').waitFor();
  // Forest is now a local walk, not a still photograph (#225). Wait
  // for the active state rather than observing the brief loading state.
  await child.locator('#stage[data-walk="walking"]').waitFor();
  assert.ok(await child.locator('#walk-controls').isVisible(),'local forest walk exposes pause and progress');
  assert.ok(await child.locator('#walk-surface.visible').isVisible(),'local forest uses the animated painter');
  await child.locator('#stage[data-walk="arrived"]').waitFor();
  await tour.goto(base+'balade/');
  await tour.locator('#stage[data-scene="lantern-path"]').waitFor();
  await tour.locator('#stage[data-scene="coast"]').waitFor();
  await tour.locator('#stage[data-scene="coast-forest"]').waitFor();
  await tour.locator('#stage[data-scene="sator"]').waitFor();
  await tour.locator('#stage[data-scene="waterfall"] #fork').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS marche continue, pause et reprise, arrêt à SATOR sur le sentier et à la cascade en balade complète');
  await journey.close();

  const filmCx=await fixture(), film=await filmCx.newPage();
  film.on('pageerror', e => errors.push(e.message));
  await film.goto(base+'island/#'+encodeURIComponent('balade/?depart=coast'));
  await film.frameLocator('#scene').locator('#stage[data-filmed-trail]').waitFor();
  await film.locator('#enter').tap();
  assert.equal(await film.frameLocator('#scene').locator('#island-bag').count(),0,'pas de second sac dans le cadre');
  await eat(film,10,'Champignon du Feuch');
  await consumed(film,mushroom);
  await film.waitForFunction(()=>{
    const doc=document.querySelector('#scene')?.contentDocument;
    const win=doc?.defaultView;
    const vista=doc?.querySelector('#vista'),hud=doc?.querySelector('#hud');
    return vista&&hud&&win.getComputedStyle(vista).filter.includes('blacklace-liquid')&&win.getComputedStyle(hud).filter==='none';
  });
  await film.goto(base+'balade/?depart=coast');
  await bagButton(film,9).waitFor(); // Retour direct : stock inchangé, pas d'effet persistant.
  assert.equal(await film.locator('#vista').evaluate(el=>getComputedStyle(el).filter),'none');
  await eat(film,9,'Champignon ambré');
  await consumed(film,amber);
  await film.waitForFunction(()=>getComputedStyle(document.querySelector('#vista')).filter.includes('blacklace-liquid'));
  await film.emulateMedia({reducedMotion:'reduce'});
  await film.waitForFunction(()=>getComputedStyle(document.querySelector('#vista')).filter==='none');
  assert.equal(await bagButton(film,8).isVisible(),true,'mouvement réduit n’annule pas la consommation');
  assert.deepEqual(errors,[]);
  await filmCx.close();
  console.log('PASS sac côtier : 10→9 au sentier et au film, effets sur le décor seul, passage direct 9→8 et respect du mouvement réduit');
} finally { await browser.close(); }
