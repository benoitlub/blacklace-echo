import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

mkdirSync('artifacts', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true });
const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const scenes = [
  ['Salon de thé', 'tea'], ['Marché', 'market'], ['Escaliers', 'stairs'],
  ['La côte', 'coast'], ['Boutiques', 'shop'], ['La place', 'square'],
];
try {
  for (const [name, width, height, motion] of [['mobile',393,851,'reduce'], ['desktop',1440,900,'no-preference']]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: motion, timezoneId: 'Europe/Paris' });
    await context.route('**/api/sherlock/public-feed',route=>route.fulfill({json:{entries:[],residents:[],world:{hour:12,feuch:0}}}));
    const page = await context.newPage();
    const errors = [], missing = [];
    let payload = { phase: 'phase-feuch', night: true };
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.url().includes('/assets/rotas/') && response.status() >= 400) missing.push(response.url()); });
    await page.route('**/api/aloisia/ambience', route => route.fulfill({ json: payload }));
    await page.clock.install({ time: new Date('2026-12-02T11:00:00Z') });
    await page.goto(base + 'map?place=rotas');
    await page.locator('.rotas-visit[data-lighting="night"]').waitFor();
    await page.waitForFunction(() => document.querySelector('.rv-viewport')?.dataset.aloisiaNight === 'true');
    const originalSources = new Map();
    for (const [label, id] of scenes) {
      await page.locator('.rv-paths summary').click();
      await page.getByRole('navigation', { name: 'Étapes de la promenade' }).getByRole('button', { name: label, exact: true }).click();
      await page.waitForFunction(id => { const img = document.querySelector('.rv-scene'); return img?.src.endsWith('/' + id + '.webp') && img.complete && img.naturalWidth > 0; }, id);
      originalSources.set(id, await page.locator('img.rv-scene').first().getAttribute('src'));
      assert.match(originalSources.get(id),/\/night\//,`${id}: authored night plate`);
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('.rv-five-planes')).opacity==='1');
      assert.equal(await page.locator('[data-parallax-plane]').count(),5,'five independent planes');
      assert.equal(await page.locator('[data-parallax-plane="0"] img').count(),0,'sky contains no baked architecture');
      const far=page.locator('.rv-five-planes');
      assert.match(await far.getAttribute('data-background-src'),/distant-night/,'separate rear landscape asset');
      assert.equal(await page.locator('.rv-five-planes').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
      if(motion!=='reduce'){
        await page.locator('.rv-viewport').evaluate(e=>{e.style.setProperty('--rv-look-x','.8');e.style.setProperty('--rv-look-y','.4')});
        const transforms=await page.locator('[data-parallax-plane]').evaluateAll(nodes=>nodes.map(e=>getComputedStyle(e).transform));
        assert.notEqual(transforms[0],transforms[1],'sky and rear scenery move independently');
        assert.equal(new Set(transforms).size,5,'five depth speeds');
      }
      await page.clock.runFor(1600);
      await page.screenshot({ path: `artifacts/rotas-${id}-night-${name}.png` });
    }
    // Both image lighting and audio ambience follow the same update.
    payload = { phase: 'phase-feuch', night: false };
    await page.clock.runFor(31000);
    await page.locator('.rotas-visit[data-lighting="day"]').waitFor();
    assert.equal(await page.locator('.rv-viewport').getAttribute('data-aloisia-night'), 'false');
    assert.notEqual(await page.locator('img.rv-scene').first().getAttribute('src'), originalSources.get('square'),'day and night use different authored images');
    await page.clock.runFor(1600);
    assert.match(await page.locator('.rv-five-planes').getAttribute('data-background-src'),/distant-day/);
    await page.screenshot({ path: `artifacts/rotas-square-day-${name}.png` });
    // A lost service or an unknown phase falls back to the current local hour.
    payload = { phase: 'unknown', night: true };
    await page.clock.runFor(31000);
    assert.equal(await page.locator('.rotas-visit').getAttribute('data-lighting'), 'day');
    if (motion === 'reduce') {
      assert.equal(await page.locator('[data-parallax-plane="4"]').evaluate(e=>getComputedStyle(e).transform),'none');
      assert.equal(await page.locator('.rv-viewport').evaluate(e => e.style.getPropertyValue('--island-music-bass')), '0');
    }
    await page.locator('.rv-viewport').focus();
    await page.keyboard.press('Home');
    await page.getByRole('button', { name: 'Fontaine centrale', exact: true }).click();
    await page.getByRole('button', { name: 'Relever le motif dans le carnet' }).click();
    await page.getByRole('button', { name: 'Fermer le détail' }).click();
    await page.getByRole('link', { name: '← Port de Porsa Rotas', exact: true }).click();
    await page.waitForURL('**/island/**');
    await page.frameLocator('#scene').locator('#port').waitFor();
    assert.deepEqual(errors, [], 'no runtime errors');
    assert.deepEqual(missing, [], 'no missing village assets');
    console.log(`PASS ${name}: six authored night scenes, five planes, detached sky and distant landscape, shared light/sound state, clock fallback, reduced motion, interactions and return`);
    await context.close();
  }
} finally { await browser.close(); }
