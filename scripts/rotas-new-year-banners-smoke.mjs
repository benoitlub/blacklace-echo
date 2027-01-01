import {chromium,devices} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
mkdirSync('artifacts',{recursive:true});
const start=Date.parse('2026-12-31T23:00:00Z'),end=Date.parse('2027-01-07T23:00:00Z');
async function profile(name,viewport,night,reducedMotion){
  const context=await browser.newContext({...devices['Pixel 7'],viewport,timezoneId:'Europe/Paris',reducedMotion,serviceWorkers:'block'});
  await context.route('**/*',route=>{
    const request=route.request(),url=new URL(request.url());
    if(request.method()!=='GET'||/\.(mp3|wav|ogg)$/i.test(url.pathname))return route.abort();
    if(url.pathname==='/api/aloisia/ambience')return route.fulfill({json:{phase:'phase-feuch',night}});
    if(url.origin!==new URL(base).origin)return route.abort();
    return route.continue();
  });
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date(start-1));
  await page.goto(base+'island/?qa=1#map%3Fplace%3Drotas',{waitUntil:'domcontentloaded'});
  const frame=page.frameLocator('#scene');
  await page.locator('#enter').tap();
  await frame.locator('.rotas-visit[data-scene="square"]').waitFor();
  const overlay=frame.locator('[data-rotas-new-year]');
  const master=()=>frame.locator('img.rv-scene').first();
  await master().evaluate(img=>img.decode());
  await page.waitForTimeout(1400);
  assert.equal(await overlay.count(),0,'before local midnight');
  await page.clock.setFixedTime(new Date(start));
  await overlay.waitFor();
  const check=async scene=>{
    await frame.locator(`.rotas-visit[data-scene="${scene}"][data-lighting="${night?'night':'day'}"]`).waitFor();
    await master().evaluate(img=>img.decode());
    await overlay.waitFor();
    await page.waitForTimeout(1000);
    assert.equal(await overlay.getAttribute('data-night'),String(night));
    const state=await overlay.evaluate(el=>{
      const a=el.getBoundingClientRect(),b=document.querySelector('.rv-canvas').getBoundingClientRect();
      const cloth=el.querySelector('.rv-new-year-cloth').getBoundingClientRect();
      const hit=document.elementFromPoint(Math.min(innerWidth-2,Math.max(1,cloth.x+cloth.width/2)),Math.min(innerHeight-2,Math.max(1,cloth.y+cloth.height/2)));
      return {registered:Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.width-b.width)+Math.abs(a.height-b.height)<2, pointer:getComputedStyle(el).pointerEvents, animated:getComputedStyle(el.querySelector('.rv-new-year-cloth')).animationName,inside:cloth.right>0&&cloth.left<innerWidth&&cloth.bottom>0&&cloth.top<innerHeight,rect:[cloth.x,cloth.y,cloth.width,cloth.height],hit:el.contains(hit)};
    });
    assert.ok(state.registered && state.pointer==='none' && state.animated==='none' && !state.hit && state.inside,JSON.stringify(state));
    assert.equal(await overlay.locator('text').textContent(),'2027');
    assert.equal(await overlay.locator('button,a,audio,video').count(),0);
    await page.screenshot({path:`artifacts/rotas-2027-${name}-${scene}.png`});
    console.log(name,scene,state.rect);
  };
  await check('square');
  const go=async(label,scene)=>{
    await frame.locator('.rv-paths summary').tap();
    await frame.locator('.rv-stops').getByRole('button',{name:label,exact:true}).tap();
    await frame.locator(`.rotas-visit[data-scene="${scene}"]`).waitFor();
  };
  await go('Marché','market');await check('market');
  await go('Boutiques','shop');await check('shop');
  await go('Salon de thé','tea-interior');
  await master().evaluate(img=>img.decode());await page.waitForTimeout(500);
  assert.equal(await overlay.count(),0,'no banner in interior');
  await go('La place','square');await overlay.waitFor();
  await page.clock.setFixedTime(new Date(end-1));await page.waitForTimeout(1200);assert.equal(await overlay.count(),1);
  await page.clock.setFixedTime(new Date(end));await overlay.waitFor({state:'detached'});
  await frame.locator('.rv-back').tap();
  await frame.locator('.rotas-visit').waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
  await context.close();
}
try{
  await profile('portrait-day',{width:393,height:851},false,'no-preference');
  await profile('landscape-night',{width:851,height:393},true,'reduce');
  await profile('portrait-night',{width:393,height:851},true,'reduce');
  await profile('landscape-day',{width:851,height:393},false,'no-preference');
  console.log('PASS Rotas 2027: shell, three real masters, dates Paris, day/night, touch routes, reduced motion');
}finally{await browser.close()}
