import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const baseline=process.env.TEA_BASELINE==='1';
const capture=process.env.TEA_CAPTURE;
const selected=process.env.TEA_PROFILE;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 for(const [phase,w,h,reduce] of [['day',393,851,'reduce'],['night',851,393,'no-preference'],['day',851,393,'no-preference'],['night',393,851,'reduce']]) {
  if(selected && selected!==`${phase}-${w}`)continue;
  const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:capture?2:1,reducedMotion:reduce});
  await context.addInitScript(hour=>{Date.prototype.getHours=()=>hour;Date.prototype.getMonth=()=>0;Date.prototype.getDate=()=>8;},phase==='night'?22:14);
  let outside=0;
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().method()!=='GET'){outside++;return r.abort()} if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({json:{phase:'phase-feuch',night:phase==='night'}});if(u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({json:{entries:[],residents:[]}});if(u.origin!==new URL(base).origin)return r.abort(); if(r.request().resourceType()==='media')return r.abort();return r.continue()});
  const page=await context.newPage();
  await page.goto(base+'island/?qa=1#map%3Fplace%3Drotas');
  const scene=page.frameLocator('#scene');
  await scene.locator('.rotas-visit[data-scene=square]').waitFor();await page.locator('#enter').tap();
  const button=n=>scene.getByRole('button',{name:n,exact:true});
  await button('Salon de thé').press('Enter');await button('Entrer dans le salon de thé').press('Enter');
  const view=scene.locator('.rotas-visit[data-scene=tea-interior]');
  const master=view.locator('img.rv-scene:not([alt=""])');await master.evaluate(im=>im.decode());
  assert.ok((await master.getAttribute('src')).endsWith(`/tea-interior${phase==='night'?'-night':''}.webp`));
  const cup=button('Tasse : infusion de feuline marbré');await cup.waitFor();
  const viewport=view.locator('.rv-viewport');await viewport.press('Home');
  await page.waitForTimeout(800);
  if(capture)await page.screenshot({path:`${capture}-${phase}-${w}-empty.png`,timeout:90000});
  await cup.tap();assert.equal(await cup.getAttribute('aria-pressed'),'true');
  await page.waitForTimeout(2800);
  const svg=view.locator(baseline?'.rv-feuline-brew':'.rv-feuline-surface');await svg.waitFor();
  const metrics=()=>svg.evaluate(e=>{const art=e.closest('.rv-canvas').querySelector('img.rv-scene');const b=art.getBoundingClientRect();const ellipse=e.querySelector('[data-liquid=true]')||e.querySelector('ellipse');const pt=(x,y)=>new DOMPoint(x,y).matrixTransform(ellipse.getScreenCTM());const cx=+ellipse.getAttribute('cx'),cy=+ellipse.getAttribute('cy'),rx=+ellipse.getAttribute('rx'),ry=+ellipse.getAttribute('ry');const c=pt(cx,cy),a=pt(cx-rx,cy-ry),z=pt(cx+rx,cy+ry);return {cx:(c.x-b.x)/b.width*1672,cy:(c.y-b.y)/b.height*941,rx:(z.x-a.x)/b.width*836,ry:(z.y-a.y)/b.height*470.5,art:b.toJSON(),screen:{x:c.x,y:c.y,w:z.x-a.x,h:z.y-a.y},pointer:getComputedStyle(e).pointerEvents}});
  const origin=await metrics();console.log(phase,w,'origin',JSON.stringify(origin));
  if(!baseline){
   assert.ok(Math.abs(origin.cx-757.5)<.2&&Math.abs(origin.cy-647.5)<.2&&Math.abs(origin.rx-23)<.2&&Math.abs(origin.ry-3.5)<.2);
   assert.equal(origin.pointer,'none');
   assert.equal(await svg.getAttribute('data-night'),String(phase==='night'));
   assert.equal(await svg.locator('image').getAttribute('href'),await master.getAttribute('src'),'uses the real phase master, not a second unrelated image');
   assert.ok(await svg.locator('g[clip-path][mask]').count()===1,'all liquid/reflection shapes inside one clipped soft mask');
   const marble=svg.locator('.rv-feuline-marble');
   assert.equal(await marble.evaluate(e=>getComputedStyle(e).animationName),reduce==='reduce'?'none':'rv-feuline-marble');
   if(reduce!=='reduce'){
    const first=await marble.evaluate(e=>getComputedStyle(e).transform);await page.waitForTimeout(1000);
    assert.notEqual(await marble.evaluate(e=>getComputedStyle(e).transform),first,'subtle ripple continues without pointer input');
   }
  }
  if(capture)await page.screenshot({path:`${capture}-${phase}-${w}-served.png`,timeout:90000});
  // Keyboard zoom is a genuine existing control. Use the actual zoom value as
  // the synchronization boundary, followed by its scene-plane transition.
  await viewport.press('=');await viewport.press('=');
  const level=view.locator('.rv-camera output');
  const target=await level.textContent();console.log(phase,w,'zoom target',target);
  if(target?.trim()!== '150 %' && !baseline)throw Error(`Keyboard zoom did not reach 150%: ${target}`);
  if(!baseline)await master.evaluate(async (im,expected)=>{const end=Date.now()+10000;while(im.getBoundingClientRect().width<expected*1.48&&Date.now()<end)await new Promise(r=>setTimeout(r,100));},origin.art.width);
  await page.waitForTimeout(850);
  const zoom=await metrics();console.log(phase,w,'zoom',JSON.stringify(zoom));
  if(!baseline){for(const k of ['cx','cy','rx','ry'])assert.ok(Math.abs(zoom[k]-origin[k])<.2,`${k}: drift`);assert.ok(zoom.screen.w>origin.screen.w*1.35);}
  if(capture)await page.screenshot({path:`${capture}-${phase}-${w}-zoom.png`,timeout:90000});
  await viewport.press('Home');await page.waitForTimeout(750);
  await button('Retour aux terrasses').press('Enter');await scene.locator('.rotas-visit[data-scene=tea]').waitFor();assert.equal(await svg.count(),0);
  await button('Entrer dans le salon de thé').press('Enter');await cup.waitFor();assert.equal(await cup.getAttribute('aria-pressed'),'false');assert.equal(await svg.count(),0);
  await cup.press('Enter');assert.equal(await cup.getAttribute('aria-pressed'),'true');await svg.waitFor();
  console.log('PASS',phase,w,reduce,'tactile, keyboard, reset, intercepted mutation attempts',outside);
  await context.close();
 }
}finally{await browser.close()}
