import { chromium, devices } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage'] });
mkdirSync('artifacts', { recursive: true });
try {
  for (const [name, profile] of [
    ['portrait', { ...devices['Pixel 7'], viewport: { width: 393, height: 800 } }],
    ['compact', { ...devices['Pixel 7'], viewport: { width: 320, height: 650 } }],
    ['landscape', { ...devices['Pixel 7'], viewport: { width: 820, height: 390 } }],
    ['desktop', { viewport: { width: 1440, height: 900 } }],
  ]) {
    const context = await browser.newContext({ ...profile, reducedMotion: name === 'compact' ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
    await context.route('**/api/aloisia/ambience', route => route.fulfill({ json: { phase: 'phase-feuch', night: true } }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install();
    await page.goto(base + 'map?place=rotas');
    const visit = page.locator('.rotas-visit');
    await visit.and(page.locator('[data-lighting="night"]')).waitFor();
    await visit.and(page.locator('[data-quiet="false"]')).waitFor();
    await page.clock.runFor(9500);
    assert.equal(await visit.getAttribute('data-quiet'), 'true');
    const tap = async item => profile.hasTouch ? item.tap() : item.click();
    await tap(page.getByRole('button', { name: 'Librairie de Rotas', exact: true }));
    const bookshop = page.getByRole('region', {name:'La librairie'});
    await bookshop.waitFor();
    await page.locator('img.rv-scene').first().evaluate(img => img.decode());
    for (const [title, asin] of [['Chroniques du Feuch', 'B0HVQ38HNN'], ['La Grammaire du réel', 'B0HVQ7Z5BB']]) {
      const book = bookshop.getByRole('link', {name:new RegExp(title)});
      assert.equal(await book.getAttribute('href'), 'https://www.amazon.fr/dp/'+asin);
      assert.equal(await book.getAttribute('target'), '_blank');
    }
    assert.equal(new URL(page.url()).searchParams.get('room'),'librairie');
    await tap(bookshop.getByRole('button', {name:'← La place'}));
    await visit.and(page.locator('[data-scene="square"]')).waitFor();
    assert.equal(new URL(page.url()).searchParams.has('room'),false);
    await page.clock.runFor(9500);
    await tap(page.getByRole('button', { name: /Rue des boutiques/, exact: false }));
    await visit.and(page.locator('[data-scene="shop"]')).waitFor();
    const exterior = page.locator('img.rv-scene').first();
    await exterior.evaluate(img => img.decode());
    assert.match(await exterior.evaluate(img => getComputedStyle(img).filter), /brightness\(0\.72\).*saturate\(1\.16\)/);
    if (name === 'portrait') await page.screenshot({path:'artifacts/rotas-boutique-rue.png'});
    await page.clock.runFor(9500);
    assert.equal(await visit.getAttribute('data-quiet'), 'true');
    const door = page.locator('.rv-shop-door');
    assert.ok(await door.isVisible(), 'the real door remains available after inactivity');
    await tap(door);
    await visit.and(page.locator('[data-scene="shop-interior"]')).waitFor();
    await page.locator('img.rv-scene').first().evaluate(img => img.decode());
    const video = page.getByLabel('Vidéo de Natasha');
    assert.equal(await video.evaluate(v => v.autoplay), false);
    await page.waitForFunction(() => {
      const v = document.querySelector('.rv-shop-broadcast video');
      return v?.readyState >= 1 && v.videoWidth === 1280 && v.duration > 10;
    });
    const dialog = page.getByRole('region', {name:/Comptoir Pro\.Hibited/});
    assert.ok(await dialog.isVisible());
    assert.match(await dialog.textContent(), /Dialogue scénarisé/);
    const open = dialog.getByRole('button', {name:'Parler au comptoir'});
    assert.equal(await open.getAttribute('aria-expanded'), 'false');
    await tap(open);
    await tap(dialog.getByRole('button', {name:'Les curiosités'}));
    await dialog.getByText(/une boussole qui pointe/).waitFor();
    await tap(dialog.getByRole('button', {name:'Et la vitrine ?'}));
    await dialog.getByText(/quand quelqu’un hésite à entrer/).waitFor();
    await tap(dialog.getByRole('button', {name:'Autre sujet'}));
    await tap(dialog.getByRole('button', {name:'L’écran de Natasha'}));
    await dialog.getByText(/Elle est enregistrée/).waitFor();
    assert.ok(await video.isVisible());
    assert.ok((await video.boundingBox()).y + (await video.boundingBox()).height <= (await dialog.boundingBox()).y,
      'in-scene video must not be covered by the dialogue');
    await tap(dialog.getByRole('button', {name:'Replier'}));
    const signal = page.locator('.rv-shop-signal');
    assert.equal(await signal.getAttribute('data-playing'), 'false');
    assert.equal(await page.locator('.rv-shop-circuit').evaluate(el => getComputedStyle(el).pointerEvents), 'none');
    await video.evaluate(async element => { element.muted = true; await element.play(); });
    await page.locator('.rv-shop-signal[data-playing="true"]').waitFor();
    assert.equal(await page.locator('.rv-shop-nodes').evaluate(el => getComputedStyle(el).animationName),
      name === 'compact' ? 'none' : 'rv-shop-current');
    if (name === 'portrait') await page.screenshot({path:'artifacts/rotas-boutique-interieur.png'});
    await video.evaluate(element => element.pause());
    await page.locator('.rv-shop-signal[data-playing="false"]').waitFor();
    await tap(page.getByRole('button', { name: '← Rue des boutiques', exact: true }));
    await visit.and(page.locator('[data-scene="shop"]')).waitFor();
    assert.equal(await video.count(), 0, 'leaving the boutique unmounts the screen');
    await page.clock.runFor(9500);
    const sign = page.getByRole('link', {name:'Feuch Rolls chez Pépin',exact:true});
    await sign.waitFor();
    let posted;
    await context.route('**/api/sherlock/visitor-dialogue', async route=>{
      const headers = {'access-control-allow-origin':'*','access-control-allow-headers':'content-type','access-control-allow-methods':'POST, OPTIONS'};
      if (route.request().method()==='OPTIONS') return route.fulfill({status:204,headers});
      posted=route.request().postDataJSON();
      return route.fulfill({headers,json:{source:'octopus',model:'qwen',reply:'Un reflet de la sonnette.'}});
    });
    await tap(sign);
    const message = page.getByRole('textbox',{name:'Votre message'});
    await message.waitFor();
    assert.match(page.url(), /feuch-rolls\//);
    await page.locator('#counter').evaluate(img=>img.decode());
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await tap(page.getByRole('button',{name:'Tu l’as testée ?',exact:true}));
    await page.getByText('Monsieur, je suis le groupe témoin.',{exact:true}).waitFor();
    await message.fill('Tu observes quoi ?');
    await tap(page.getByRole('button',{name:'Envoyer le message'}));
    await page.getByText('Un reflet de la sonnette.',{exact:true}).waitFor();
    assert.equal(posted.character,'pepin');
    assert.equal(posted.place,'feuch-rolls');
    assert.match(posted.signature,/^[012]{9}$/);
    assert.ok(!('prompt' in posted));
    assert.match(await page.locator('#job').textContent(),/Qwen/);
    await tap(page.getByRole('link',{name:'Retour à la rue des boutiques'}));
    await visit.and(page.locator('[data-scene="shop"]')).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('room'),'boutiques');
    assert.deepEqual(errors, []);
    console.log(`PASS ${name}: bookshop, direct Amazon links, quiet mode, original shop, Pépin and return`);
    await context.close();
  }
} finally { await browser.close(); }
