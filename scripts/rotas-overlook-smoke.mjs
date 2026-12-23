import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts',{recursive:true});
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
try {
 for(const [width,height,reducedMotion] of [[393,851,'no-preference'],[851,393,'no-preference'],[393,851,'reduce']]){
  const cx=await b.newContext({viewport:{width,height},hasTouch:true,reducedMotion});
  const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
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
   const first=await hash();await p.waitForTimeout(1000);assert.notEqual(first,await hash(),'sky and water evolve at rest');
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
} finally {await b.close();}
