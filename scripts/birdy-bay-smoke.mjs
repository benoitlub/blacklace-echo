import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {birdyChristmasSeason} from '../public/cafe-birdy/christmas.js';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
await mkdir('artifacts',{recursive:true});
try {
 assert.equal(birdyChristmasSeason(new Date(2026,11,20)),false);
 assert.equal(birdyChristmasSeason(new Date(2026,11,21)),true);
 assert.equal(birdyChristmasSeason(new Date(2027,0,6)),true);
 assert.equal(birdyChristmasSeason(new Date(2027,0,7)),false);
 for(const [name,width,height,hour,reduce] of [
  ['portrait-day',393,851,12,false],['landscape-day',851,393,12,false],
  ['portrait-night',393,851,23,false],['landscape-night',851,393,23,false],
  ['reduced',393,851,12,true]
 ]){
  const cx=await b.newContext({viewport:{width,height},hasTouch:true,reducedMotion:reduce?'reduce':'no-preference'});
  await cx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>23;sessionStorage.setItem('blacklace-audio','off');},hour);
  await cx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:hour===23,sky:'cumulus',updatedAt:new Date().toISOString()}}));
  const page=await cx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Enter through the actual public café URL and its currently existing table
  // stop; the original walking route is covered by birdy-raccord-smoke.mjs.
  await page.goto(base+'cafe-birdy/?phase='+(hour===23?'night':'day')+'#terrasse');
  const id=hour===23?'soiree':'terrasse';
  const section=page.locator('#'+id+':not([hidden])');await section.waitFor();
  const canvas=section.locator('.bay-weather');
  const garland=section.locator('.birdy-christmas');
  await garland.waitFor({state:'visible'});
  assert.equal(await garland.getAttribute('data-phase'),hour===23?'night':'day');
  const geom=()=>garland.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect();return {x:a.x,y:a.y,w:a.width,h:a.height,dx:a.x-b.x,dy:a.y-b.y,dw:a.width-b.width,dh:a.height-b.height,animation:getComputedStyle(el.querySelector('.birdy-christmas-bulb')).animationName,pointer:getComputedStyle(el).pointerEvents,count:el.querySelectorAll('.birdy-christmas-bulb').length};});
  const rest=await geom();assert.equal(rest.pointer,'none');assert.ok(rest.count>=20);assert.ok(Math.abs(rest.dx)<1&&Math.abs(rest.dy)<1&&Math.abs(rest.dw)<1&&Math.abs(rest.dh)<1,'garland registered to literal art');
  assert.equal(rest.animation,hour===23&&!reduce?'birdy-noel-glimmer':'none');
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
    const looked=await geom();assert.ok(looked.x<rest.x&&Math.abs(looked.dx)<1&&Math.abs(looked.dw)<1,'festive bulbs follow the plate during parallax');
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
  const sunset=bay.locator('[data-sunset=birdy]');
  if(hour===23||reduce){
    assert.equal(await sunset.isVisible(),false,'no sunset overlay at night or in reduced motion');
  }else{
    await sunset.waitFor({state:'visible'});
    await page.waitForFunction(()=>{
      const c=document.querySelector('[data-sunset=birdy]');
      if(c?.dataset.sky!=='cumulus')return false;
      const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      for(let i=3;i<d.length;i+=4)if(d[i]>20)return true;
      return false;
    });
    const first=await sunset.getAttribute('data-cloud-travel');
    await page.waitForFunction(v=>document.querySelector('[data-sunset=birdy]').dataset.cloudTravel!==v,first);
    assert.equal(await sunset.evaluate(c=>c.getContext('2d').getImageData(c.width/2|0,c.height*.75|0,1,1).data[3]),0);
  }

  assert.match(await bay.locator('#panorama').evaluate(e=>getComputedStyle(e).backgroundImage),hour===23?/nuit\.webp/:/baie\.webp/);
  const decoded=await bay.locator('#panorama').evaluate(async(el,night)=>{
    const path=getComputedStyle(el).backgroundImage.match(/url\("?([^"\)]+)"?\)/)?.[1];
    const img=new Image();img.src=path;await img.decode();
    if(!night){const atlas=new Image();atlas.src=new URL('plumage.webp',location.href);await atlas.decode();return [img.naturalWidth,img.naturalHeight,atlas.naturalWidth,atlas.naturalHeight];}
    return [img.naturalWidth,img.naturalHeight];
  },hour===23);
  assert.ok(decoded[0]>=1000&&decoded[1]>=600,'real sea art is loaded');
  if(hour!==23)assert.deepEqual(decoded.slice(2),[1536,1024],'real transparent colibri atlas loaded');
  await page.screenshot({path:'artifacts/birdy-bay-'+name+'-sea-stop.png',animations:'disabled'});
  // The actual book stays in the scene; the reader never replaces the bay.
  const found=bay.getByRole('button',{name:'Prendre Les Chroniques du Feuch'});
  await found.waitFor({state:'visible'});
  await found.locator('img').evaluate(async img=>{await img.decode();if(img.naturalWidth!==400)throw Error('Missing book cover')});
  await found.tap();
  const reader=bay.locator('#birdy-reader');
  await reader.waitFor({state:'visible'});
  assert.equal(await bay.locator('#birdy-reading-count').innerText(),'Page 1 · 1/3');
  assert.match(await bay.locator('#birdy-reading-paper').innerText(),/Avant que les dieux sachent être des dieux/);
  assert.equal(await bay.getAttribute('data-reading'),'true');
  assert.ok(await bay.locator('#panorama').isVisible());
  const bookBox=await reader.boundingBox();
  assert.ok(bookBox.y>height*.26,'upper panorama remains unobstructed');
  await page.screenshot({path:'artifacts/birdy-bay-'+name+'-reading.png',animations:'disabled'});
  await reader.getByRole('button',{name:'Page suivante'}).tap();
  assert.equal(await bay.locator('#birdy-reading-count').innerText(),'Page 2 · 2/3');
  await reader.getByRole('button',{name:'Précédente'}).tap();
  assert.equal(await bay.locator('#birdy-reading-count').innerText(),'Page 1 · 1/3');
  await reader.getByRole('button',{name:'Page suivante'}).tap();
  await reader.getByRole('button',{name:'Page suivante'}).tap();
  await reader.getByRole('button',{name:'Terminer la lecture'}).tap();
  assert.match(await reader.innerText(),/Marque-page glissé/);
  await reader.getByRole('button',{name:'Reposer le livre'}).tap();
  await bay.getByRole('button',{name:'Lire',exact:true}).tap();
  assert.equal(await bay.locator('#birdy-reading-count').innerText(),'Page 4 · 1/3');
  await reader.getByRole('button',{name:'Page suivante'}).tap();
  await reader.getByRole('button',{name:'Page suivante'}).tap();
  assert.equal(await bay.locator('#birdy-reading-count').innerText(),'Page 7 · 3/3');
  await reader.getByRole('button',{name:'Terminer la lecture'}).tap();
  assert.match(await reader.innerText(),/Marque-page glissé/);
  const shopUrl=new URL(await reader.getByRole('link',{name:'Librairie de Rotas'}).getAttribute('href'));
  assert.equal(shopUrl.searchParams.get('place'),'rotas');
  assert.equal(shopUrl.searchParams.get('room'),'librairie');
  await reader.getByRole('button',{name:'Reposer le livre'}).tap();
  assert.equal(await reader.isVisible(),false);
  if(name==='portrait-day'){
    // Same browser context, new document and physical resting place.
    await page.goto(base+'siestodrome/');
    await page.locator('#entrer').click();
    await page.locator('#allonger').click();
    await page.waitForFunction(()=>document.querySelector('#scene').dataset.frameReady==='true');
    await page.locator('#hamac-lire').click();
    const hammock=page.getByRole('region',{name:'Lire dans le hamac'});
    await hammock.waitFor();
    assert.equal(await hammock.locator('#noa-reading-count').innerText(),'Page 8 · 1/2');
    await page.evaluate(async()=>{
      const {mountLiquidScenery}=await import(new URL('../liquid-scenery.js',location.href));
      window.qaLiquid=mountLiquidScenery(document,{snapshot:()=>({amount:.6,profiles:['mushroom'],intensity:.6})});
    });
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#photo')).filter.includes('blacklace-liquid'));
    assert.equal(await hammock.evaluate(e=>getComputedStyle(e).filter),'none');
    await page.screenshot({path:'artifacts/birdy-bay-noa-reading-mushroom.png',animations:'disabled'});
    await hammock.getByRole('button',{name:'Page suivante'}).click();
    await hammock.getByRole('button',{name:'Marque-page · reposer'}).click();
    await page.evaluate(()=>window.qaLiquid.destroy());
    await page.goto(base+'cafe-birdy/?phase=day#baie');
    await bay.getByRole('button',{name:'Lire',exact:true}).tap();
    assert.equal(await bay.locator('#birdy-reading-count').innerText(),'Page 9 · 1/3');
    await reader.getByRole('button',{name:'Marque-page · reposer'}).click();
  }
  await bay.getByRole('link',{name:'Retrouver Birdy'}).tap();
  await section.waitFor({state:'visible'});
  assert.equal(new URL(page.url()).hash,'#'+id);
  assert.ok(await section.getByRole('link',{name:'Vue sur mer',exact:true}).isVisible());
  // Back to the physical counter and open the explanation; no mic is started here.
  await section.getByRole('link',{name:'Redescendre',exact:true}).click();
  await page.goto(base+'cafe-birdy/?phase='+(hour===23?'night':'day')+'#comptoir');
  const counter=page.locator('#comptoir:not([hidden])');await counter.waitFor({state:'visible'});
  assert.equal(await counter.getAttribute('data-console-phase'),hour===23?'night':'day');
  await counter.getByRole('button',{name:'Creature-Sync',exact:true}).tap();
  const demo=page.getByRole('dialog',{name:'Creature-Sync',exact:true});await demo.waitFor({state:'visible'});
  assert.match(await demo.locator('#creature-speech').innerText(),/écoute les sons du vivant/);
  assert.match(await demo.locator('#creature-art').getAttribute('src'),hour===23?/creature-night\.webp/:/comptoir\.webp/);
  await demo.locator('#creature-art').evaluate(async img=>{await img.decode();if(img.naturalWidth<1000)throw Error('missing scene photo')});
  await page.screenshot({path:'artifacts/creature-'+name+'-intro.png',animations:'disabled'});
  await demo.getByRole('button',{name:'Suite ›'}).tap();
  assert.match(await demo.locator('#creature-speech').innerText(),/pas une vraie traduction scientifique/);
  await demo.locator('#creature-art').evaluate(async img=>{await img.decode();if(img.naturalWidth<1000)throw Error('missing real device photo')});
  await demo.getByRole('button',{name:'Suite ›'}).tap();
  const launch=demo.getByRole('link',{name:'Ouvrir Creature-Sync ↗',exact:true});
  assert.equal(await launch.getAttribute('href'),'https://benoitlub.github.io/Creature-sync/');
  assert.equal(await launch.getAttribute('target'),'_blank');
  await page.screenshot({path:'artifacts/creature-'+name+'-launch.png',animations:'disabled'});
  await demo.getByRole('button',{name:'Fermer la présentation'}).tap();
  assert.equal(await demo.isVisible(),false);assert.ok(await counter.isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS Birdy views and Creature-Sync',name);
  await cx.close();
 }
 // Embedded visitor path: shell hash changes and a return to the same table.
 const shell=await b.newContext({viewport:{width:820,height:360},hasTouch:true,reducedMotion:'reduce'});
 await shell.addInitScript(()=>{Date.prototype.getHours=()=>12;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>23;sessionStorage.setItem('blacklace-audio','off');});
 await shell.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-pause',night:false}}));
 await shell.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
 const p=await shell.newPage();
 await p.goto(base+'island/?qa=1#'+encodeURIComponent('cafe-birdy/?phase=day#terrasse'));
 if(await p.locator('#enter').isVisible())await p.locator('#enter').tap();
 const frame=p.frameLocator('#scene');
 await frame.locator('#terrasse:not([hidden])').waitFor();
 await frame.locator('#tablePhoto .birdy-christmas').waitFor({state:'visible'});
 await frame.getByRole('link',{name:'Vue sur mer',exact:true}).tap();
 await frame.locator('#baie:not([hidden])').waitFor();
 assert.equal(await frame.locator('#baie').getAttribute('data-bay-phase'),'day');
 await frame.getByRole('link',{name:'Retrouver Birdy',exact:true}).tap();
 await frame.locator('#terrasse:not([hidden])').waitFor();
 await p.goto(base+'island/?qa=1#'+encodeURIComponent('cafe-birdy/?phase=night#comptoir'));
 if(await p.locator('#enter').isVisible())await p.locator('#enter').tap();
 await frame.locator('#comptoir:not([hidden])').waitFor();
 await frame.getByRole('button',{name:'Découvrez Creature-Sync avec Birdy'}).tap();
 const demo=frame.getByRole('dialog',{name:'Creature-Sync',exact:true});await demo.waitFor();
 await demo.getByRole('button',{name:'Suite ›'}).tap();
 await demo.getByRole('button',{name:'Suite ›'}).tap();
 assert.equal(await demo.getByRole('link',{name:'Ouvrir Creature-Sync ↗'}).getAttribute('href'),'https://benoitlub.github.io/Creature-sync/');
 await demo.getByRole('button',{name:'Fermer la présentation'}).tap();
 assert.ok(await frame.locator('#comptoir:not([hidden])').isVisible());
 await shell.close();console.log('PASS Birdy embedded landscape table → bay → table; console hotspot and return');
} finally {await b.close();}
