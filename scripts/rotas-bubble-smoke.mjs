import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
  headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir('artifacts/rotas-bubble', { recursive: true });
try {
  for (const [name, viewport] of [
    ['portrait', { width: 393, height: 851 }],
    ['landscape', { width: 851, height: 393 }]
  ]) {
    const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    const url = new URL('metaverse/rotas-360/', base).href;
    await page.goto(url);
    const host = page.locator('#view[data-ready="true"]');
    await host.waitFor({ timeout: 20000 });
    assert.equal(await host.getAttribute('data-yaw'), '180', 'initial fountain');
    const canvas = host.locator('canvas');
    const before = await canvas.screenshot({ path: 'artifacts/rotas-bubble/' + name + '-initial.png' });
    const rect = await canvas.boundingBox();
    assert.ok(rect && rect.width > 300 && rect.height > 300);
    const cdp = await context.newCDPSession(page);
    const x = Math.floor(rect.x + rect.width * .7), y = Math.floor(rect.y + rect.height * .65);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{x, y}] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{x:x-130,y:y-70}] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
    await page.waitForFunction(() => Math.abs(Number(document.querySelector('#view').dataset.yaw)-180)>10 &&
      Math.abs(Number(document.querySelector('#view').dataset.pitch))>10);
    const after = await canvas.screenshot({ path: 'artifacts/rotas-bubble/' + name + '-drag.png' });
    assert.notDeepEqual(after, before, 'camera pixels change with touch');
    assert.equal(page.url(), url, 'drag is not navigation');
    const reset = page.getByRole('button', { name: 'Revenir vers la fontaine' });
    assert.equal(await reset.evaluate(el => {const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;}), true, 'reset receives touch');
    await reset.tap();
    await page.waitForFunction(() => Number(document.querySelector('#view').dataset.yaw) === 180 &&
      Number(document.querySelector('#view').dataset.pitch) === 0, undefined, { timeout: 5000 });
    assert.equal(await host.getAttribute('data-yaw'), '180');
    for(let i=0;i<72;i++) await canvas.press('ArrowRight');
    assert.equal(await host.getAttribute('data-yaw'), '180', 'full revolution');
    for(let i=0;i<20;i++) await canvas.press('ArrowUp');
    assert.equal(await host.getAttribute('data-pitch'), '89.5', 'near zenith');
    await canvas.press('Home');
    assert.equal(await host.getAttribute('data-pitch'), '0');
    assert.equal(await page.getByRole('link', {name:'← Rotas'}).getAttribute('href'), '../../rotas/');
    const back = await page.request.get(new URL('../../rotas/', url).href);
    assert.ok(back.ok(), 'existing Rotas route responds');
    assert.deepEqual(errors, []);
    console.log('PASS Rotas 360:', name, 'touch, full revolution, zenith, reset, return route');
    await context.close();
  }
} finally { await browser.close(); }
