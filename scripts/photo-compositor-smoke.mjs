import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const url=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('artifacts',{recursive:true});
const measures={};
try{
 for(const [name,width,height,night,walking,phase] of [
  ['portrait-day',393,851,false,false,'phase-sator'],
  ['landscape-night',851,393,true,true,'phase-sator'],
  ['portrait-calm',393,851,false,false,'phase-signal']]){
  const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;sessionStorage.setItem('blacklace-audio','off');localStorage.setItem('blacklace-audio','off')},night?23:12);
  await c.route('**/*',r=>{
   const u=new URL(r.request().url());if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase,night,scope:'global'}});
   if(u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}});
   return u.hostname==='127.0.0.1'&&r.request().method()==='GET'?r.continue():r.abort();
  });
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const f=p.frameLocator('#scene');
  await p.goto(url+'island/?qa=1#'+encodeURIComponent('coastal-walk/'+(walking?'':'?halte=1')+'#waterfall'),{waitUntil:'domcontentloaded'});
  if(await p.locator('#enter').isVisible())await p.locator('#enter').click();
  await f.locator('#world[data-scene=waterfall] > img[data-layer=far]:not([hidden])').waitFor();
  await f.locator(walking?'#reboot-water-walk:not([hidden])':'#reboot-water-still:not([hidden])').waitFor({timeout:30000});
  if(walking)await f.locator('#stage[data-walk=arrived]').waitFor({timeout:120000});
  await p.waitForTimeout(3000);
  const frame=p.frames().find(x=>x.url().includes('/coastal-walk/'));
  assert.ok(await frame.evaluate(()=>window.blacklaceCameraCapture.isSupported()));
  // Test only: suppress navigation overlays for a reference screenshot of the
  // world; never manipulate the world itself or mock the photograph.
  await p.addStyleTag({content:'body>*:not(#scene):not(main){visibility:hidden!important}'});
  await frame.addStyleTag({content:'#stage>*:not(#world){visibility:hidden!important}'});
  const reference=await f.locator('#world').screenshot({path:'artifacts/photo-reference-'+name+'.png'});
  const actualEffects=await frame.evaluate(()=>{const w=document.getElementById('world');return {hue:parseFloat(w.style.getPropertyValue('--hue')),air:Number(w.style.getPropertyValue('--air')),intervention:w.dataset.aloisiaIntervention}});
  const data=await frame.evaluate(async()=>{
   const p=await window.blacklaceCameraCapture.capture();
   return {...p,blob:undefined,data:await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(p.blob)})}
  });
  assert.equal(data.scene,'waterfall');assert.equal(data.phase,night?'night':'day');assert.equal(data.ambience,phase);
  assert.ok(data.layers.includes(walking?'walk-vista':'far'));assert.ok(data.layers.includes('aloisia-living'));
  assert.ok(data.layers.includes(walking?'reboot-water-walk':'reboot-water-still'));assert.ok(data.layers.includes(walking?'river-fish-walk':'river-fish-still'));
  await writeFile('artifacts/photo-capture-'+name+'.jpg',Buffer.from(data.data.split(',')[1],'base64'));
  const comparison=await frame.evaluate(async({reference,photo})=>{
   const get=async(src)=>{const i=new Image();i.src=src;await i.decode();const cv=document.createElement('canvas');cv.width=i.naturalWidth;cv.height=i.naturalHeight;const g=cv.getContext('2d');g.drawImage(i,0,0);return {w:cv.width,h:cv.height,d:g.getImageData(0,0,cv.width,cv.height).data}};
   const a=await get(reference),z=await get(photo);if(a.w!==z.w||a.h!==z.h)return {dimensions:[a.w,a.h,z.w,z.h]};
   let error=0,n=0,large=0;for(let i=0;i<a.d.length;i+=4){const d=(Math.abs(a.d[i]-z.d[i])+Math.abs(a.d[i+1]-z.d[i+1])+Math.abs(a.d[i+2]-z.d[i+2]))/3;error+=d;n++;if(d>50)large++}
   return {dimensions:[a.w,a.h,z.w,z.h],mae:error/n,large:large/n};
  },{reference:'data:image/png;base64,'+reference.toString('base64'),photo:data.data});
  measures[name]={...comparison,actualEffects};console.log(name,comparison,actualEffects,data.layers);
  assert.ok(comparison.mae<18&&comparison.large<.12,JSON.stringify(comparison));
  assert.deepEqual(errors,[]);await c.close();
 }
 assert.ok(measures['portrait-day'].actualEffects.hue>5&&measures['portrait-day'].actualEffects.air>.1);
 assert.equal(measures['portrait-calm'].actualEffects.hue,0);assert.equal(measures['portrait-calm'].actualEffects.air,0);
 console.log('PASS distinct actual Aloisia intervention and direct reference fidelity',measures);
}finally{await b.close()}
