import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';

const base = new URL(process.env.BASSE_CLOCHE_URL || 'http://127.0.0.1:8085/blacklace-echo/basse-cloche/');
const manifest = JSON.parse(await fs.readFile('public/basse-cloche/manifest.json', 'utf8'));
await fs.mkdir('qa-output/basse-cloche', { recursive: true });
for (const asset of manifest.assets) {
  const local = await fs.readFile('public/basse-cloche/' + asset.file);
  assert.equal(createHash('sha256').update(local).digest('hex'), asset.sha256);
  const served = await fetch(new URL(asset.file, base));
  assert.equal(served.status, 200);
  assert.equal(createHash('sha256').update(Buffer.from(await served.arrayBuffer())).digest('hex'), asset.sha256);
}
const browser = await chromium.launch({ headless: true });
try {
  for (const [width, height] of [[390,844],[844,390]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
    const errors = [], external = [], failed = [];
    await page.route('**/*', route => {
      if (new URL(route.request().url()).origin === base.origin) return route.continue();
      external.push(route.request().url()); return route.abort();
    });
    page.on('pageerror', e => errors.push(e.message));
    page.on('requestfailed', r => failed.push(r.url()));
    const entry = await page.goto(base.href, { waitUntil: 'load' });
    assert.equal(entry.status(), 200);
    assert.equal(await page.title(), 'Basse-Cloche • Blacklace Island');
    assert.equal(await page.getByRole('link',{name:'Accueil de l’île (hors trajet)'}).getAttribute('href'),'../island/');
    const decor = page.locator('#decor');
    const getTransform = () => decor.evaluate(img => img.style.transform);
    const checkDecor = async () => {
      await decor.evaluate(img => img.decode());
      assert.equal(await decor.evaluate(img => img.naturalWidth), 1024);
      assert.equal(await decor.evaluate(img => img.naturalHeight), 576);
      const b = await decor.boundingBox();
      assert(b.x <= 1 && b.y <= 1 && b.x+b.width >= width-1 && b.y+b.height >= height-1);
    };
    const setPhase = async phase => {
      if (await page.locator('html').getAttribute('data-phase') !== phase) await page.locator('#phase').click();
      await checkDecor();
      assert.equal(await page.locator('#housesLayer').getAttribute('href'), await decor.evaluate(img=>img.src));
      assert.equal(await page.locator('#bayLayer').getAttribute('href'), await decor.evaluate(img=>img.src));
      await page.screenshot({path: 'qa-output/basse-cloche/' + width + 'x' + height + '-' + phase + '.png'});
    };
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth), width);
    await setPhase('jour');
    const initial = await getTransform();
    assert(await page.locator('#return').isHidden());
    for (const spot of ['houses','bay']) {
      const button = page.locator('[data-spot="'+spot+'"]');
      await button.tap();
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert(await page.locator('#return').isVisible());
      assert.notEqual(await getTransform(),initial);
      assert.notEqual(await page.locator('#housesLayer').getAttribute('transform'), await page.locator('#bayLayer').getAttribute('transform'));
      await page.waitForTimeout(700);
      await checkDecor();
      await page.locator('#return').tap();
      assert.equal(await getTransform(),initial);
    }
    await page.locator('[data-spot="bay"]').tap();
    await page.keyboard.press('Escape');
    assert(await page.locator('#return').isHidden());
    assert.equal(await getTransform(),initial);
    await page.mouse.move(width/2,height/2);
    await page.mouse.down();
    await page.mouse.move(width/2-60,height/2,{steps:5});
    await page.mouse.up();
    assert(await page.locator('#return').isVisible());
    await page.locator('[data-spot="arches"]').tap();
    await page.waitForTimeout(700);
    await setPhase('nuit');
    for (const btn of await page.getByRole('button').all()) {
      if (await btn.isVisible()) {
        const b=await btn.boundingBox();
        assert(b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1&&b.height>=44);
      }
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.locator('#seaReflections').evaluate(el=>getComputedStyle(el).animationName),'none');
    assert.equal(await page.locator('#lamp').evaluate(el=>getComputedStyle(el).animationName),'none');
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    assert.deepEqual(failed,[]);
    console.log('PASS',width+'x'+height,'entry, images exactes, jour/nuit, profondeur, drag, retour, reduced-motion, zero requête externe');
    await page.close();
  }
} finally { await browser.close(); }
