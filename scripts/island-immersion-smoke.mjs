import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

mkdirSync('artifacts', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const origin = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
try {
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 393, 851], ['mobile-small', 360, 800], ['mobile-landscape', 800, 360]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: name.startsWith('mobile') });
    await context.addInitScript(() => {
      window.audioContexts = [];
      const Native = window.AudioContext;
      window.AudioContext = class extends Native { constructor(...args) { super(...args); window.audioContexts.push(this); } };
    });
    await context.addInitScript(coastalHour => {
      if (location.pathname.includes('/coastal-walk/')) {
        Date.prototype.getHours = () => coastalHour;
      }
    }, name.startsWith('mobile') ? 23 : 12);
    await context.route('**/api/sherlock/public-feed',route=>route.fulfill({json:{entries:[],residents:[],world:{hour:12,feuch:0}}}));
    await context.route('**/*',route=>{const url=new URL(route.request().url());if(route.request().method()!=='GET')return route.abort();if(url.pathname==='/test-feed')return route.fulfill({json:{entries:[],residents:[],world:{hour:12,feuch:0}}});if(url.origin!==new URL(origin).origin && !url.pathname.endsWith('/api/sherlock/public-feed'))return route.abort();return route.fallback();});
    const page = await context.newPage();
    const errors = [], missing = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.url().includes('/assets/audio/') && response.status() >= 400) missing.push(response.url()); });
    await page.route('**/api/aloisia/ambience', route => route.fulfill({ json: { phase: 'phase-signal' } }));
    await page.goto(origin + 'port/');
    await page.waitForURL('**/island/**');
    const host = page.frameLocator('#scene');
    await host.locator('#arrival-intro').click();
    await host.locator('#enter-without-camera').click();
    await page.waitForFunction(() => window.audioContexts.length === 2 && window.audioContexts.every(c => c.state === 'running'));
    const token = await page.evaluate(() => window.shellToken = crypto.randomUUID());
    assert.equal(await host.locator('#explore,.landmark[data-place="max"],.landmark[data-place="institute"],.landmark[data-place="sator"],.landmark[data-place="coast"]').count(),0);
    await host.locator('#walk-to-mj').click();
    await host.locator('#mj-exterior-explore').click();
    await host.locator('[data-place="roundabout"]').click();
    await host.locator('#porsa[data-place=quai][data-walk=idle]').waitFor();
    await host.locator('[data-target=rond]').click();
    await host.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
    await host.locator('[data-target=rotas]').click();
    await host.locator('.rotas-visit').waitFor();
    await page.evaluate(()=>window.blacklaceImmersion.navigate('map?place=rotas&room=cote'));
    await host.getByRole('link',{name:/Longer les maisons blanches/}).click();
    await host.getByRole('link',{name:/Découvrir la baie/}).click();
    await host.getByRole('link',{name:/Suivre le sentier/}).click();
    await host.locator('#world[data-scene=coast]').waitFor();
    const coastReturn=host.locator('#back-marker[href="../map?place=max"]');
    await coastReturn.waitFor();
    await coastReturn.click();
    await host.locator('.max-visit').waitFor();
    // The iframe's src attribute is only its last explicit assignment; React and native
    // history changes can navigate the live document without changing that attribute.
    await page.waitForFunction(()=>{const frame=document.querySelector('#scene');try{const url=new URL(frame.contentWindow.location.href);const shell=new URL(decodeURIComponent(location.hash.slice(1)),location.origin+location.pathname.replace(/island\/$/,'').replace(/island\/index\.html$/,''));return url.pathname.replace(/\/$/,'').endsWith('/map')&&url.searchParams.get('place')==='max'&&shell.pathname===url.pathname&&shell.searchParams.get('place')==='max';}catch{return false;}});
    assert.equal(await page.evaluate(() => Boolean(document.fullscreenElement)), true, 'fullscreen survives port → Max Liberty');
    await host.locator('.max-beach-marker').click();
    await host.locator('.max-master').evaluate(img => img.decode());
    await host.locator('.max-beach-marker').click();
    await page.locator('#sound').click();
    await page.waitForFunction(() => window.audioContexts.every(c => c.state === 'suspended'));
    await host.locator('.max-coast-marker').click();
    await host.locator('#stage[data-scene=junction][data-walk=idle]').waitFor();
    await host.locator('#markers button[data-target=cote]').click();
    await host.locator('#stage[data-scene=cote][data-walk=idle]').waitFor();
    await host.locator('#markers button[data-target=coast-exit]').click();
    await host.locator('#world[data-scene=coast]').waitFor();
    assert.equal(await host.locator('#enter').count(),0,'coastal scene has no entrance curtain');
    await host.locator('#forward-marker').click();
    assert.equal(await page.evaluate(() => window.shellToken), token);
    assert.equal(await page.evaluate(() => window.audioContexts.length), 2, 'no replacement parent contexts');
    assert.ok(await page.evaluate(() => window.audioContexts.every(c => c.state === 'suspended')), 'mute survives navigation');
    await page.locator('#sound').click();
    await page.waitForFunction(() => window.audioContexts.every(c => c.state === 'running'));
    await page.evaluate(() => window.blacklaceImmersion.navigate('map?place=max'));
    await host.locator('.max-nikolas-marker').waitFor();
    await context.route('https://open.spotify.com/**', route => route.fulfill({ contentType: 'text/html', body: '<title>Spotify test</title>' }));
    await page.screenshot({ path: `artifacts/island-${name}-max.png` });
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      host.locator('.max-nikolas-marker').press('Enter'),
    ]);
    await popup.waitForURL('https://open.spotify.com/**');
    await popup.close();
    await page.locator('#resume-external').waitFor();
    await page.waitForFunction(() => window.audioContexts.every(c => c.state === 'suspended'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    assert.ok(await page.evaluate(() => window.audioContexts.every(c => c.state === 'suspended')), 'Spotify pause survives return');
    await page.locator('#resume-external').click();
    await page.waitForFunction(() => window.audioContexts.every(c => c.state === 'running'));
    await host.getByRole('link', {name:'↙ Port de Porsa Rotas', exact:true}).click();
    await host.locator('#port').waitFor();
    assert.equal(await page.evaluate(() => window.shellToken), token);
    assert.equal(await page.evaluate(() => Boolean(document.fullscreenElement)), true);
    await page.screenshot({ path: `artifacts/island-${name}.png` });
    await page.locator('#full').click();
    await page.waitForFunction(() => !document.fullscreenElement);
    await host.locator('[data-place="roundabout"]').click();
    await host.locator('#porsa[data-place=quai][data-walk=idle]').waitFor();
    await host.locator('[data-target=rond]').click();
    await host.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
    await host.locator('[data-target=rotas]').click();
    await host.locator('.rotas-visit').waitFor();
    assert.equal(await page.evaluate(() => Boolean(document.fullscreenElement)), false, 'voluntary exit is respected');
    await host.getByRole('button', { name: 'Salon de thé', exact: true }).click();
    await host.getByRole('button', { name: 'Entrer dans le salon de thé', exact: true }).click();
    const parlour = host.locator('.rotas-visit[data-scene="tea-interior"]');
    const cup = parlour.getByRole('button', { name: 'Tasse : infusion de feuline marbré' });
    const offer = parlour.getByRole('status').filter({ hasText: 'Une infusion de feuline marbré' });
    const violetLocator=parlour.getByRole('button',{name:'Violet · au comptoir →'});
    await parlour.locator('.rv-violet-dialogue').waitFor();
    if(await violetLocator.isVisible())await violetLocator.press('Enter');
    await offer.waitFor();
    assert.equal(await cup.getAttribute('aria-pressed'), 'false', 'no service without a tap');
    assert.equal(await parlour.locator('.rv-feuline-brew').count(), 0, 'no marbling until served');
    await parlour.locator('.rv-viewport').press('Home');
    if (name.startsWith('mobile')) await cup.tap(); else await cup.press('Enter');
    assert.equal(await cup.getAttribute('aria-pressed'), 'true');
    if(await violetLocator.isVisible())await violetLocator.press('Enter');
    await parlour.getByRole('status').filter({ hasText: /les marbrures remontent/i }).waitFor();
    assert.equal(await parlour.locator('.rv-feuline-brew').count(), 1);
    await page.screenshot({ path: `artifacts/feuline-${name}.png` });
    await parlour.evaluate(el => { el.dataset.quiet = 'true'; });
    await parlour.locator('.rv-viewport').press('Home');
    const door = parlour.getByRole('button', { name: 'Retour aux terrasses' });
    if (name.startsWith('mobile')) await door.tap(); else await door.click();
    await host.locator('.rotas-visit[data-scene="tea"]').waitFor();
    assert.equal(await page.evaluate(() => window.shellToken), token);
    assert.ok(await page.evaluate(() => window.audioContexts.length === 2 && window.audioContexts.every(c => c.state === 'running')), 'tea round trip keeps the same running audio contexts');
    await host.getByRole('button', { name: 'Entrer dans le salon de thé', exact: true }).click();
    const violetLocator=parlour.getByRole('button',{name:'Violet · au comptoir →'});
    await parlour.locator('.rv-violet-dialogue').waitFor();
    if(await violetLocator.isVisible())await violetLocator.press('Enter');
    await offer.waitFor();
    assert.equal(await cup.getAttribute('aria-pressed'), 'false', 'new visit resets service');
    // Follow the existing route into the two reviewed staging masters.
    const expectedPhase = name.startsWith('mobile') ? 'night' : 'day';
    await page.evaluate(() => window.blacklaceImmersion.navigate('coastal-walk/#celestial-plateau'));
    assert.equal(await host.locator('#enter').count(),0,'coastal scene has no entrance curtain');
    // Assert the shell controls have distinct hit areas and fit the viewport.
    const hud = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll('#full,#sound,#face-tool,#island-bag,#island-calm,#resume-external')].filter(el=>!el.hidden&&el.getClientRects().length);
      return nodes.map(el=>{const r=el.getBoundingClientRect();return {id:el.id,l:r.left,t:r.top,r:r.right,b:r.bottom}});
    });
    for(const a of hud){
      assert.ok(a.l>=0&&a.t>=0&&a.r<=width+1&&a.b<=height+1,'HUD fits: '+a.id);
      for(const b of hud)if(a.id!==b.id)assert.ok(a.r<=b.l||b.r<=a.l||a.b<=b.t||b.b<=a.t,'HUD overlap: '+a.id+' / '+b.id);
    }
    // The existing volcanic views now follow Benoît's agreed descending order.
    await host.locator('#forward-marker[href="#furnace"]').waitFor();
    assert.equal(await host.locator('#forward-marker').getAttribute('href'), '#furnace');
    await host.locator('#forward-marker').click();
    await host.locator('#world[data-scene="furnace"]').waitFor();
    const furnace = host.locator(`#world > [data-layer="far"][src$="/furnace/${expectedPhase}/far.webp"]:not([hidden])`);
    await furnace.waitFor();
    await furnace.evaluate(img => img.decode());
    assert.equal(await host.locator('#back-marker').getAttribute('href'), '#celestial-plateau');
    assert.equal(await host.locator('#forward-marker').getAttribute('href'), '#mushroom-garden');
    await host.locator('#forward-marker').click();
    const garden = host.locator(`[data-layer="far"][src$="/mushroom-garden/${expectedPhase}/master.webp"]`);
    await garden.waitFor();
    await garden.evaluate(img => img.decode());
    assert.equal(await host.locator('#notice').isHidden(), true, 'garden uses a decoded scene, not its placeholder');
    await page.screenshot({path: `artifacts/mushroom-garden-${name}.png`,animations:'disabled',timeout:75000});
    await host.locator('#forward-marker').click();
    const returnArt = expectedPhase === 'night' ? '/petit-port-rotas/provisoire/quai-nuit.webp' : '/lantern-return/day/master.webp';
    const lantern = host.locator(`[data-layer="far"][src$="${returnArt}"]`);
    await host.locator('#stage[data-walk-leg="lantern-return"]').waitFor();
    assert.equal(await host.locator('#forward-marker').getAttribute('href'), '../port/');
    assert.match(await host.locator('#film-walk').getAttribute('href'), /depart=lantern-return/);
    await lantern.waitFor();
    await lantern.evaluate(img => img.decode());
    assert.equal(await host.locator('#notice').isHidden(), true);
    assert.match(await host.locator('#branch-marker').getAttribute('href'), /scene=quai/);
    await host.locator('#back-marker').click();
    await host.locator('#stage[data-orientation="escalier"]').waitFor();
    assert.equal(await host.locator('#back-marker').getAttribute('href'), '#lantern-return');
    assert.equal(await host.locator('#forward-marker').getAttribute('href'), '#mushroom-garden');
    await host.locator('#forward-marker').click();
    await garden.waitFor();
    assert.equal(await page.evaluate(() => window.shellToken), token, 'new scenes remain in the same island shell');
    assert.ok(await page.evaluate(() => window.audioContexts.length === 2 && window.audioContexts.every(c => c.state === 'running')), 'new scenes keep island sound');
    // Enter the cinematic walk from the same scene without restarting the shell.
    assert.equal(await host.locator('#film-walk').isHidden(), true, 'garden keeps its original navigation');
    await host.locator('#forward-marker').click();
    await host.locator('#film-walk').click();
    await host.locator('#stage[data-scene="lantern-return"]').waitFor();
    assert.equal(await host.locator('#son').isHidden(),true);
    assert.equal(await host.locator('#full').isHidden(),true);
    await page.locator('#sound').click();
    await page.waitForFunction(() => window.audioContexts.every(c => c.state === 'suspended'));
    await host.getByRole('button',{name:'Marche automatique',exact:true}).click();
    const walk = page.frames().find(f=>f.parentFrame() === page.mainFrame() && new URL(f.url()).pathname.endsWith('/balade/'));
    await walk.waitForFunction(() => Number(document.querySelector('#line').style.transform.match(/scaleX\((.+)\)/)?.[1]) > .012);
    await host.locator('#auto').click();
    assert.equal(await host.locator('#auto').getAttribute('aria-label'), 'Marche automatique');
    assert.ok(await page.evaluate(() => window.audioContexts.length===2 && window.audioContexts.every(c=>c.state==='suspended')), 'walking respects shared mute');
    await page.locator('#sound').click();
    await page.waitForFunction(() => window.audioContexts.every(c => c.state === 'running'));
    // A real idle header must reveal before its deliberately inactive controls can be used.
    await host.locator('html[data-bl-ui-idle]').waitFor({state:'attached',timeout:15000});
    assert.equal(await host.locator('header nav').evaluate(el=>getComputedStyle(el).pointerEvents),'none','idle navigation must not intercept scenery taps');
    await host.locator('#bl-ui-reveal').click();
    await host.locator('html[data-bl-ui-idle]').waitFor({state:'detached'});
    await host.locator('#atlas').click();
    await host.getByRole('button',{name:'La clairière SATOR',exact:true}).click();
    await host.locator('#stage[data-scene="sator"]').waitFor();
    if(await host.locator('html[data-bl-ui-idle]').count()) await host.locator('#bl-ui-reveal').click();
    await host.locator('#atlas').click();
    await host.locator('#trail').click();
    await host.locator('#world[data-scene="sator"]').waitFor();
    assert.equal(await host.locator('#enter').count(),0,'coastal scene has no entrance curtain');
    await host.locator('#film-walk').click();
    await host.locator('#stage[data-scene="sator"]').waitFor();
    if(await host.locator('html[data-bl-ui-idle]').count()) await host.locator('#bl-ui-reveal').click();
    await host.locator('#signature').click();
    await host.locator('#port[data-phase="explore"]').waitFor();
    assert.equal(await host.locator('.film-walk').count(),0,'no cinematic shortcut at the port');
    await page.evaluate(()=>window.blacklaceImmersion.navigate('balade/'));
    await host.locator('#stage[data-scene="lantern-path"]').waitFor();
    assert.equal(await page.evaluate(() => window.shellToken),token);
    console.log('PASS Balade ciné · '+name);
    assert.deepEqual(missing, [], 'all musical recordings are served');
    assert.deepEqual(errors, [], 'no runtime errors');
    console.log(`PASS ${name}: port, Max, beach, coast, mute, Spotify, return, Rotas, feuline tea and uninterrupted audio, fullscreen ownership`);
    await context.close();
  }
} finally { await browser.close(); }

// CI checks living layers on an independent runner when isolation is planned.
// Direct/manual runs keep the complete historical journey, including this check.
if (process.env.ISLAND_LIVING_LAYERS_ISOLATED !== 'true') await import('./living-layers-smoke.mjs');
