import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts',{recursive:true});
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
try {
 for(const [width,height,reducedMotion] of [[393,851,'no-preference'],[851,393,'no-preference'],[393,851,'reduce']]){
  const cx=await b.newContext({viewport:{width,height},hasTouch:true,reducedMotion,timezoneId:'Europe/Paris'});
  // Isolate the default motion profile; no real visitor or presence event.
  await cx.addInitScript(()=>sessionStorage.setItem('blacklace-audio','off'));
  await cx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal'}}));
  const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-26T13:00:00Z'));
  await p.goto(base+'rotas-cote/');
  const next=p.locator('a[href="overlook.html"]');
  await next.waitFor();
  await next.tap();
  await p.locator('#master').evaluate(im=>im.decode());
  assert.equal(await p.locator('#master').evaluate(im=>im.naturalWidth),2304);
  if(reducedMotion==='no-preference'){
   await p.locator('#overlook[data-depth=true]').waitFor();
   const cdp=await cx.newCDPSession(p),x=Math.round(width*.43),y=Math.round(height*.52);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+118,y:y+112}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   const offsets=await p.locator('#overlook').evaluate(el=>['far','mid','near'].map(k=>parseFloat(el.style.getPropertyValue('--'+k+'-x'))));
   assert.ok(offsets[0]<0 && offsets[2]<offsets[1] && offsets[1]<offsets[0]);
   assert.equal(new URL(p.url()).pathname.includes('overlook.html'),true,'looking never navigates');
   await p.locator('#bay-weather[data-weather-ready=true]').waitFor();
   assert.ok(await p.locator('#bay-weather').evaluate(e=>e.getContext('2d').getImageData(0,0,e.width,e.height).data.some((v,i)=>i%4===3&&v>0)));
   const hash=()=>p.locator('#bay-weather').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let hash=0;for(let i=0;i<d.length;i+=4)hash=(Math.imul(hash,16777619)^(d[i]|d[i+1]<<8|d[i+2]<<16|d[i+3]<<24))>>>0;return hash;});
   // Stationary camera: prove independently that real sky pixels and
   // water pixels change, not merely a checksum from a handful of glints.
   const motionSample=()=>p.locator('#bay-weather').evaluate(c=>{
     const {data}=c.getContext('2d').getImageData(0,0,c.width,c.height);
     const sample=(x0,y0,x1,y1)=>{const a=[];for(let y=Math.round(y0*c.height);y<y1*c.height;y+=4)for(let x=Math.round(x0*c.width);x<x1*c.width;x+=4){const i=(y*c.width+x)*4;a.push(data[i],data[i+1],data[i+2],data[i+3]);}return a;};
     return {sky:sample(.69,.055,.94,.18),sea:sample(.53,.44,.88,.65),built:sample(.02,.1,.13,.61),hill:sample(.53,.245,.68,.33),wall:sample(.44,.9,.72,.97),travel:+c.dataset.cloudTravel,wave:+c.dataset.waveTravel,fronts:+c.dataset.waveFronts};
   });
   const first=await motionSample();const pose=await p.locator('#overlook').getAttribute('style');
   await p.screenshot({path:'artifacts/overlook-'+width+'x'+height+'-motion-a.png'});
   await p.waitForTimeout(4200);const second=await motionSample();
   await p.screenshot({path:'artifacts/overlook-'+width+'x'+height+'-motion-b.png'});
   const changed=(a,b)=>{let n=0,total=0;for(let i=0;i<a.length;i+=4){if(Math.min(a[i+3],b[i+3])<175)continue;total++;if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)n++;}return total?n/total:0;};
   const skyDelta=changed(first.sky,second.sky),seaDelta=changed(first.sea,second.sea);
   console.log('Stationary bay: sky',skyDelta.toFixed(3),'sea',seaDelta.toFixed(3),'cloud travel',second.travel-first.travel,'fronts',second.fronts);
   assert.ok(skyDelta>.045,'substantial cloud texture visibly advances');
   assert.ok(seaDelta>.05,'substantial water texture visibly advances');
   assert.ok(second.travel-first.travel>3&&second.wave-first.wave>3&&second.fronts>=3,'cloud travel and coherent advancing wave fronts');
   for(const zone of ['built','hill','wall'])for(const frame of [first,second])assert.ok(frame[zone].every((v,i)=>i%4!==3||v<=8),'no animation on '+zone);
   assert.equal(await p.locator('#overlook').getAttribute('style'),pose,'camera stays still during both effects');
   await p.screenshot({path:'artifacts/overlook-'+width+'x'+height+'-look.png'});
   await p.locator('#still').click();await p.locator('#still[aria-pressed=true]').waitFor();await p.waitForTimeout(100);const held=await hash();await p.waitForTimeout(450);assert.equal(held,await hash(),'pause stops motion');
   await p.screenshot({path:'artifacts/overlook-'+width+'x'+height+'-rest.png'});

   await cdp.detach();
  } else {
   assert.equal(await p.locator('#overlook').getAttribute('data-depth'),'false');
   assert.equal(await p.locator('#still').isVisible(),false);
  }
  assert.equal(await p.locator('#exit-link').getAttribute('href'),'../coastal-walk/#coast');
  await p.goto(base+'rotas-cote/?sens=retour');
  await p.locator('#promenade[data-route=retour]').waitFor();
  await p.locator('#paysage-fixe').evaluate(im=>im.decode());
  assert.equal(await p.locator('#paysage-fixe').getAttribute('src'),'rotas-retour.webp');
  await p.locator('#vue-baie').waitFor();
  await p.waitForTimeout(1200);
  assert.match(p.url(),/rotas-cote\/\?sens=retour$/,'return never jumps to the bay');
  await p.locator('#vue-baie').tap();
  await p.waitForURL(/overlook\.html\?sens=retour/);
  assert.match(await p.locator('#exit-link').getAttribute('href'),/segment=maisons/);
  assert.deepEqual(errors,[]);
  console.log('PASS Rotas overlook',width,height,reducedMotion);
  await cx.close();
 }
 // Same visitor shell as the island itself. Reach the optional stop through
 // the existing house-to-coast approach, and back without counting a visit.
 const cx=await b.newContext({viewport:{width:844,height:390},hasTouch:true,reducedMotion:'no-preference'});
 await cx.addInitScript(()=>sessionStorage.setItem('blacklace-audio','off'));
 await cx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal'}}));
 const p=await cx.newPage();await p.goto(base+'island/?qa=1#'+encodeURIComponent('rotas-cote/'));
 if(await p.locator('#enter').isVisible())await p.locator('#enter').tap();
 const frame=p.frameLocator('#scene');await frame.locator('a[href="overlook.html"]').tap();
 const active=frame.locator('#bay-weather[data-weather-ready=true]');await active.waitFor();
 assert.ok(await frame.locator('#titre').innerText() === 'Le belvédère de la baie');
 await p.waitForTimeout(100);
 await p.screenshot({path:'artifacts/overlook-embedded-landscape.png'});
 await frame.locator('#back-link').tap();await frame.locator('#promenade[data-route=retour]').waitFor();
 console.log('PASS island QA shell houses → bay → houses');await cx.close();
} finally {await b.close();}
