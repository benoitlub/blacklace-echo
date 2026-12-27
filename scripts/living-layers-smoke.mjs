import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const base = process.env.SMOKE_BASE || process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
mkdirSync('artifacts', { recursive: true });
const launch = { executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
// Each viewport gets its own Chromium process, including its own software-GPU context.
// This avoids accumulating large composited surfaces across mobile and desktop runs.
// Run the largest surface first on a fresh runner; retain every viewport and assertion.
for (const [width,height] of [[1240, 780], [393, 800], [800, 360]]) {
  const browser = await chromium.launch(launch);
  try {
    const page = await browser.newPage({viewport:{width,height}, reducedMotion:'no-preference'});
    // Fix wall-clock time across navigation; GPU screenshot and CI load must not use up a 25 s cocktail.
    // Expiration boundaries remain covered by cocktail-perception.test.ts.
    await page.clock.setFixedTime(new Date('2026-12-11T21:00:00Z'));
    await page.addInitScript(() => {
      window.localCameraRequests = 0;
      navigator.mediaDevices.getUserMedia = async () => {
        window.localCameraRequests++;
        throw new DOMException('Refused for test', 'NotAllowedError');
      };
    });
    const svgErrors = [];
    page.on('response', r=>{if(r.url().includes('/living-layers/') && r.status() >= 400) svgErrors.push(`${r.status()} ${r.url()}`);});
    const opacity = loc=>loc.evaluate(el => Number(getComputedStyle(el).opacity));
    const loaded = loc=>loc.evaluate(el=>el.complete && el.naturalWidth>0);
    const goto = path=>page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'});
    const maxVisit = page.getByRole('dialog',{name:'Visite du Max Liberty'});
    // Use real keyboard input after checking focus, without locator.press waiting
    // for navigation on a purely local React action. Log the actual state on timeout.
    const activateKeyboard = async (target, label) => {
      try {
        await target.waitFor({state:'visible'});
        assert.ok(await target.isEnabled(), label+' is enabled');
        await target.focus({timeout:15000});
        assert.ok(await target.evaluate(el=>document.activeElement===el), label+' receives focus');
        await page.keyboard.press('Enter');
      } catch (error) {
        console.error('Max keyboard diagnostics', label, await page.evaluate(()=>({
          width:innerWidth,height:innerHeight,visibility:document.visibilityState,
          active:document.activeElement?.outerHTML.slice(0,200),
          panel:!!document.querySelector('.max-hologram'),
          quiet:document.querySelector('.max-visit')?.getAttribute('data-quiet')
        })));
        throw error;
      }
    };
    // The real contemplative mode can hide the tablet between cocktails.
    // Wake it exactly as a visitor would, then await the specific UI state.
    const choose = async (label, vision) => {
      const tablet = page.locator('.max-tablet-hotspot');
      if(await maxVisit.getAttribute('data-quiet')==='true'){
        await page.mouse.click(width-5, Math.round(height*.46));
        assert.equal(await maxVisit.getAttribute('data-quiet'),'false');
      }
      await tablet.waitFor({state:'visible'});
      const hit=await tablet.boundingBox(); assert.ok(hit&&hit.height>=44&&hit.x>=0&&hit.x+hit.width<=width&&hit.y>=0&&hit.y+hit.height<=height,'tablet reachable in both orientations');
      if(await tablet.getAttribute('aria-expanded')!=='true'){
        // Desktop keyboard activation is a legitimate path even when live effects
        // continuously repaint the large viewport; mobile/landscape still use pointer clicks.
        if(width>=1200) await activateKeyboard(tablet,'Cocktails');
        else await tablet.click({noWaitAfter:true});
      }
      await page.locator('.max-tablet-hotspot[aria-expanded=true]').waitFor();
      const choice=page.getByRole('button', { name: label, exact: true });
      await choice.waitFor({state:'visible'});
      if(width>=1200)await activateKeyboard(choice,label);
      else await choice.click();
      await choice.and(page.locator('[aria-pressed=true]')).waitFor({state:'visible'});
      await page.locator('.max-holo-selection strong').getByText(label,{exact:true}).waitFor();
      const drink=page.getByRole('button', { name: '🍸 Boire' });
      await drink.waitFor({state:'visible'});
      // This action updates React state, not the URL. Assert the real effect below
      // rather than waiting on an unrelated media/navigation event.
      if(width>=1200)await activateKeyboard(drink,'Boire '+label);
      else await drink.click();
      const effect = page.locator('.max-world[data-cocktail-vision="' + vision + '"]');
      const motif = effect.locator('[data-vision-motif="' + vision + '"]');
      await motif.waitFor();
      return {color: await motif.evaluate(el=>getComputedStyle(el).color),
              hue: await effect.evaluate(el=>el.style.getPropertyValue('--bl-hue'))};
    };
    await goto('map/?place=max');
    const face = page.getByRole('button', { name: '◎ Visage', exact: true });
    await face.click();
    await page.getByRole('button',{name:'◎ Réessayer visage'}).waitFor();
    assert.equal(await page.evaluate(()=>window.localCameraRequests),1);
    const horizon = page.locator('.bl-sea-life');
    const wood = page.locator('.bl-wood-life');
    await horizon.waitFor();
    await page.waitForFunction(()=>document.querySelector('.bl-sea-life')?.naturalWidth>0);
    assert.ok(await opacity(horizon)<.32 && await opacity(wood)===0);
    const visions = [
      ['La Violette de Feuch', 'violette'], ['La Fée Belette Kombuchée', 'floraison'],
      ['Le Strawberry Feuch', 'feuch'], ['Le Reboot', 'reboot'], ['Le Moscomiul', 'cosmique'],
    ];
    const palettes = [];
    for (const [label, vision] of visions) palettes.push(await choose(label, vision));
    assert.equal(new Set(palettes.map(p=>p.color)).size, 5);
    assert.equal(new Set(palettes.map(p=>p.hue)).size, 5);
    await horizon.and(page.locator('[data-perception=normal]')).waitFor();
    await wood.and(page.locator('[data-perception=normal]')).waitFor();
    // In the software-GPU desktop runner, RAF can stall while five mask layers
    // are composited. Poll on a timer instead of depending on RAF scheduling.
    // Keep the original visual threshold and capture real element state on failure.
    try {
      await page.waitForFunction(()=>['.bl-wood-life','.bl-sea-life'].every(
        selector=>Number(getComputedStyle(document.querySelector(selector)).opacity)>.84),undefined,
        {polling:200,timeout:60000});
    } catch (error) {
      console.error('Max opacity diagnostics', await page.evaluate(()=>({
        viewport:[innerWidth,innerHeight], visibility:document.visibilityState,
        timeline:document.timeline.currentTime,
        layers:[...document.querySelectorAll('.bl-wood-life,.bl-sea-life')].map(el=>({
          className:el.className,perception:el.getAttribute('data-perception'),
          opacity:getComputedStyle(el).opacity,transition:getComputedStyle(el).transition,
          animations:el.getAnimations().map(a=>({type:a.constructor.name,state:a.playState,currentTime:a.currentTime}))
        }))
      })));
      throw error;
    }
    assert.equal(await wood.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
    assert.equal(await page.locator('.max-set').evaluate(el=>getComputedStyle(el).filter),'none','no global scene distortion');
    assert.equal(await wood.evaluate(el=>getComputedStyle(el).animationName),'max-fresco-clouds');
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await wood.evaluate(el=>getComputedStyle(el).animationName),'none');
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert.equal(await page.locator('.bl-fresco-life').count(),3,'three other surfaces retain their own plane');
    assert.equal(await page.locator('.max-tablet-hotspot').evaluate(el=>getComputedStyle(el).filter),'none');
    if (process.env.LIVING_SCREENSHOTS) await page.screenshot({path:`artifacts/blacklace-max-${width}.png`});
    // One tap on the décor wakes the controls if contemplative mode has hidden them.
    const visit = page.getByRole('dialog',{name:'Visite du Max Liberty'});
    if (await visit.getAttribute('data-quiet') === 'true') {
      await page.mouse.click(width-5, Math.round(height*.46));
      assert.equal(await visit.getAttribute('data-quiet'),'false');
    }
    const beachMarker=page.locator('.max-beach-marker');
    await beachMarker.waitFor({state:'visible'});
    // The GPU-rendered surface can continuously repaint the desktop marker.
    // Activate via the real keyboard route at desktop size; retain pointer coverage on both mobiles.
    if(width>=1200) await activateKeyboard(beachMarker,'Plage');
    else await beachMarker.click({noWaitAfter:true});
    const beach = page.locator('.bl-beach-life');
    await beach.and(page.locator('[data-perception=normal]')).waitFor();
    await page.locator('.max-world--plage [data-vision-motif="cosmique"]').waitFor();
    await page.waitForFunction(()=>document.querySelector('.bl-beach-life')?.naturalWidth>0);
    assert.ok(await loaded(beach));
    await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.bl-beach-life')).opacity)>.84);
    if (process.env.LIVING_SCREENSHOTS) await page.screenshot({path:`artifacts/blacklace-beach-${width}.png`});

    await goto('map/?place=rotas');
    const mural = page.locator('.bl-rotas-life');
    await mural.and(page.locator('[data-perception=normal]')).waitFor();
    const rotasVision = page.locator('.rotas-visit[data-cocktail-vision="cosmique"]');
    await rotasVision.locator('[data-vision-motif="cosmique"]').waitFor();
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await rotasVision.locator('.bl-motif-art').evaluate(el=>getComputedStyle(el).animationName),'none');
    assert.ok(!(await rotasVision.locator('.rv-scene:not(.bl-rotas-life)').first().evaluate(el=>getComputedStyle(el).filter)).includes('rotas-cocktail-flow'));
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.waitForFunction(()=>document.querySelector('.bl-rotas-life')?.naturalWidth>0);
    assert.ok(await loaded(mural));
    assert.equal(await mural.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
    if (process.env.LIVING_SCREENSHOTS) await page.screenshot({path:`artifacts/blacklace-rotas-${width}.png`});
    await goto('map/?place=max');
    await page.locator('.max-world [data-vision-motif="cosmique"]').waitFor();
    await page.getByRole('button',{name:'Stop effet'}).click();
    await goto('map/?place=rotas');
    await mural.and(page.locator('[data-perception=off]')).waitFor();
    assert.equal(await page.locator('[data-vision-motif]').count(),0);
    // Rotas can revalidate the cached SVG (304) on the return visit; still require a decoded image.
    await mural.evaluate(img => img.decode());
    assert.ok(await loaded(mural));
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await mural.evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
    assert.equal(await opacity(mural),0);
    assert.deepEqual(svgErrors,[]);
    console.log(`PASS ${width}×${height}: bar, plage, Rotas, arrêt et confort visuel`);
    await page.close();
  } finally { await browser.close(); }
}
