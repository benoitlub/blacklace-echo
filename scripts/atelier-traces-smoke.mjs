import assert from 'node:assert/strict';
import { createStrokeModel } from '../public/surface-drawing.mjs';
import { chromium } from 'playwright';
const model = createStrokeModel();
assert.equal(model.begin({x: NaN,y: 0}), false);
assert.equal(model.begin({x:-2,y:1010}), true);
assert.equal(model.append({x:1,y:999}), false);
assert.equal(model.append({x:100,y:900}), true);
assert.deepEqual(model.paths, ['M0,1000L100,900']);
model.cancel(); assert.equal(model.count,0);
for (let i=0;i<48;i++) { assert.equal(model.begin({x:i,y:0}),true); model.finish(); }
assert.equal(model.begin({x:0,y:0}),false);
model.undo(); assert.equal(model.count,47); model.clear(); assert.equal(model.count,0);
const url = process.env.TRACES_URL ?? 'http://localhost:4173/blacklace-echo/atelier-traces/';
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox']});
try {
  for (const [width,height] of [[393, 851], [851,393]]) {
    const page = await browser.newPage({ viewport:{width,height}, hasTouch:true, isMobile:true });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    const section = page.locator('#surface > svg');
    const choose = async (label, key) => {
      await page.getByRole('button',{name:label,exact:true}).click();
      await page.locator('#board[data-material='+key+']').waitFor();
    };
    const arm = async () => {
      await page.getByRole('button',{name:'Dessiner',exact:true}).click();
      await page.locator('#surface[data-drawing-mode=true]').waitFor();
    };
    const ink = () => section.locator(':scope > g > path');
    assert.equal(await ink().count(), 0);
    await arm();
    await section.scrollIntoViewIfNeeded();
    const box = await section.boundingBox();
    assert.ok(box && box.width>250 && box.height>200);
    const client = await page.context().newCDPSession(page);
    const tap = async (type,x,y) => client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(x),y:Math.round(y)}]});
    const draw = async () => {
      await section.scrollIntoViewIfNeeded();
      const b = await section.boundingBox(), y = b.y+b.height*.36;
      await tap('touchStart', b.x+b.width*.28,y);
      await tap('touchMove', b.x+b.width*.41,y+8);
      await tap('touchEnd',0,0);
    };
    await draw();
    assert.equal(await ink().count(),1);
    assert.match(await ink().first().getAttribute('d'),/L/);
    const rockD = await ink().first().getAttribute('d');
    await choose('Sable','sand');
    assert.equal(await ink().count(),0);
    await arm();
    await draw(); assert.equal(await ink().count(),1);
    await page.getByRole('button',{name:'Faire passer la vague'}).click();
    await page.waitForFunction(()=>!document.querySelector('#surface > svg > g > path'));
    await choose('Graffiti','wall');
    await arm();
    await draw(); assert.equal(await ink().first().getAttribute('stroke'),'#e57aff');
    await page.getByRole('button',{name:'Annuler le trait'}).click();
    await ink().first().waitFor({state:'detached'});
    assert.equal(await ink().count(),0);
    await choose('Roche','rock');
    assert.equal(await ink().first().getAttribute('d'),rockD);
    await page.getByRole('button',{name:'Dessiner',exact:true}).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space'); await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space'); assert.equal(await ink().count(),2);
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('button',{name:'Dessiner',exact:true}).getAttribute('aria-pressed'),'false');
    assert.deepEqual(errors,[]);
    console.log(width+'×'+height+': toucher, trois matières, retour, vague et clavier OK');
    await page.close();
  }
} finally { await browser.close(); }
