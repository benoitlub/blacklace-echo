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
