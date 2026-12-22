import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
await mkdir('artifacts',{recursive:true});
try {
 for(const [name,width,height,hour,reduce] of [
  ['portrait-day',393,851,12,false],['landscape-day',851,393,12,false],
  ['portrait-night',393,851,23,false],['landscape-night',851,393,23,false],
  ['reduced',393,851,12,true]
 ]){
  const cx=await b.newContext({viewport:{width,height},hasTouch:true,reducedMotion:reduce?'reduce':'no-preference'});
  await cx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;sessionStorage.setItem('blacklace-audio','off');},hour);
  await cx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:hour===23}}));
  const page=await cx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Enter through the actual public café URL and its currently existing table
  // stop; the original walking route is covered by birdy-raccord-smoke.mjs.
  await page.goto(base+'cafe-birdy/?phase='+(hour===23?'night':'day')+'#terrasse');
  const id=hour===23?'soiree':'terrasse';
  const section=page.locator('#'+id+':not([hidden])');await section.waitFor();
  const canvas=section.locator('.bay-weather');
  if(reduce){
    assert.equal(await canvas.isVisible(),false);
    assert.equal(await section.evaluate(e=>parseFloat(e.style.getPropertyValue('--bay-near-x'))||0),0);
  }else{
    await section.locator('.bay-weather[data-weather-ready=true]').waitFor();
    const samples=()=>canvas.evaluate(c=>{
      const g=c.getContext('2d'),{data}=g.getImageData(0,0,c.width,c.height);
      let active=0,forbidden=0,checksum=0;
      for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
        const i=(y*c.width+x)*4;
        if(data[i+3]>15){
          ++active;checksum=(checksum+data[i]*(x+1)+data[i+1]*(y+1)+data[i+2])%1000000007;
          if(y>c.height*.60||x/c.width>(c.closest('#terrasse')?.42:1)||c.closest('#soiree')&&x/c.width<.75)forbidden++;
        }
      }
      return {active,forbidden,checksum};
    });
    let first=await samples();assert.ok(first.active>800,'registered visible source texture');assert.equal(first.forbidden,0,'no moving pixels on foreground/portrait');
    await page.waitForTimeout(1400);let second=await samples();
    assert.notEqual(first.checksum,second.checksum,'water/cloud pixels evolve without navigation');
    await page.screenshot({path:'artifacts/birdy-bay-'+name+'-rest.png'});
    const pos=()=>section.evaluate(e=>({near:parseFloat(e.style.getPropertyValue('--bay-near-x')),difference:parseFloat(e.style.getPropertyValue('--bay-far-difference'))}));
    // Rightward look via keyboard and real pointer gesture. No step advances.
    await section.focus();await page.keyboard.press('ArrowRight');let offsets=await pos();
    assert.ok(offsets.near<0&&offsets.difference>0,'near moves left, distance moves less');
    await page.keyboard.press('Home');
    const cdp=await cx.newCDPSession(page);
    const x=Math.round(width*.12),y=Math.round(height*.12);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+Math.round(width*.22),y:y+3}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    offsets=await pos();
    assert.ok(offsets.near<0&&offsets.difference>0);
    assert.equal(new URL(page.url()).hash,'#'+id,'look must not move to next step');
    await cdp.detach();
    await page.screenshot({path:'artifacts/birdy-bay-'+name+'-look.png'});
    await section.focus();await page.keyboard.press('Home');
    if(name==='portrait-day'){
      // Looking left exposes the view normally outside the portrait crop.
      for(let i=0;i<5;i++)await page.keyboard.press('ArrowLeft');
      await page.screenshot({path:'artifacts/birdy-bay-portrait-day-sea.png'});
      await section.focus();await page.keyboard.press('Home');
    }
  }
  assert.equal(await section.locator(hour===23?'#nightChoices button':'#choices button').count()>0,true);
  const seaLink=section.getByRole('link',{name:'Vue sur mer',exact:true});
  await seaLink.waitFor({state:'visible'});
  assert.ok((await seaLink.boundingBox()).height>=44,'accessible touch target');
  await seaLink.tap();
  const bay=page.locator('#baie:not([hidden])');await bay.waitFor({state:'visible'});
  assert.equal(new URL(page.url()).hash,'#baie');
  assert.equal(await bay.getAttribute('data-bay-phase'),hour===23?'night':'day');
  assert.equal(await bay.locator('#flight').isVisible(),hour!==23);
  assert.equal(await bay.locator('#observe').isVisible(),hour!==23);
  assert.match(await bay.locator('#panorama').evaluate(e=>getComputedStyle(e).backgroundImage),hour===23?/nuit\\.webp/:/baie\\.png/);
  await page.screenshot({path:'artifacts/birdy-bay-'+name+'-sea-stop.png'});
  await bay.getByRole('link',{name:'Retrouver Birdy'}).tap();
  await section.waitFor({state:'visible'});
  assert.equal(new URL(page.url()).hash,'#'+id);
  assert.ok(await section.getByRole('link',{name:'Vue sur mer',exact:true}).isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS Birdy views',name);
  await cx.close();
 }
} finally {await b.close();}
