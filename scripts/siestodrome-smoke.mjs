import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { chromium } from '@playwright/test';

const origin='http://127.0.0.1:8080';
const entry=origin+'/blacklace-echo/siestodrome/';
const assets=new URL('../public/siestodrome/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('source-manifest.json', assets)));
for(const [file,expected] of Object.entries(manifest.assetFilesSHA256)){
  assert.equal(createHash('sha256').update(readFileSync(new URL(file,assets))).digest('hex'),expected,file);
}
assert.equal(manifest.panorama360,false);
assert.equal(manifest.liveSherlock,false);
mkdirSync('artifacts/siestodrome',{recursive:true});
const ambience='https://blacklace-sherlock.benoitlubert.workers.dev/api/aloisia/ambience';
const browser=await chromium.launch();
try{
 for(const [width,height] of [[390,844],[844,390]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,deviceScaleFactor:1});
  const weather=[],expected=width===390?'irise':'retour';
  await page.route(ambience,route=>route.fulfill({headers:{'access-control-allow-origin':origin},
    json:{scope:'local',phase:'phase-sator',zone:'rotas',sky:expected,updatedAt:new Date().toISOString()}}));
  const external=[],errors=[];page.on('pageerror',err=>errors.push(String(err)));
  page.on('request',req=>{if(req.url()===ambience&&req.method()==='GET')weather.push(req.url());
    else if(!req.url().startsWith(origin+'/'))external.push(req.url());});
  const wait=async(mode,angle=null)=>{
   await page.waitForFunction(([m,a])=>{const el=document.querySelector('#scene');return el.dataset.mode===m&&el.dataset.frameReady==='true'&&(!a||el.dataset.angle===a)},[mode,angle]);
   await page.waitForFunction(()=>document.querySelector('#living').dataset.ready==='true');
  };
  const inViewport=async()=>{
   let clipped=await page.evaluate(()=>[...document.querySelectorAll('button:not([hidden])')].filter(e=>e.getClientRects().length).flatMap(e=>{
     const r=e.getBoundingClientRect();return r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5?[e.id||e.textContent]:[];
   }));
   assert.deepEqual(clipped,[]);
  };
  try{
   assert.equal((await page.goto(entry+'?qa=1')).status(),200);
   await wait('approche');await inViewport();
   await page.waitForFunction(sky=>document.querySelector('#living').dataset.sky===sky,expected);
   assert.ok(weather.length>0);
   let masks=JSON.parse(await page.locator('#living').getAttribute('data-masks'));
   assert.ok(masks.sea>200&&masks.pool>200&&masks.sky>200);
   await page.locator('#scene').press('ArrowLeft');
   await page.waitForFunction(()=>Number(document.querySelector('#scene').dataset.lookX)>0);
   await page.locator('#scene').press('Home');
   await page.screenshot({path:'artifacts/siestodrome/approche-'+width+'.png'});
   await page.locator('#entrer').click();await wait('terrasse','terrasse');await inViewport();
   await page.locator('#rencontre').click();
   assert.match(await page.locator('#quote').textContent(),/sûrement couché/);
   await page.getByRole('button',{name:'Je viens pour une sieste.'}).click();
   await page.getByRole('button',{name:'Je m’installe.'}).click();await wait('hamac','front');await inViewport();
   const water=JSON.parse(await page.locator('#living').getAttribute('data-qa-water-tuning'));
   assert.equal(water.sea.clockRate,0.44);
   assert.equal(await page.locator('#scene').getAttribute('data-panorama'),'false');
   await page.screenshot({path:'artifacts/siestodrome/hamac-'+width+'.png'});
   for(const [angle,label] of [['right','Rochers'],['back','Forêt'],['up','Ciel'],['front','Mer']]){
    await page.getByRole('button',{name:label,exact:true}).click();
    await wait('hamac',angle);await inViewport();
    if(angle==='up'){
     // In the upper left there are no sun or hammock effects. Read just
     // the overlay so the rocking camera cannot fake a passing cloud.
     const sky=()=>page.locator('#living').evaluate(canvas=>{
      const data=canvas.getContext('2d').getImageData(0,0,460,315).data;
      let alpha=0;
      for(let i=3;i<data.length;i+=4)alpha+=data[i];
      return alpha;
     });
     await page.waitForFunction(()=>document.querySelector('#living').dataset.frame==='living');
     await page.waitForTimeout(500);
     assert.equal(await page.locator('#living').getAttribute('data-sky'),expected);
     const first=await sky();
     await page.waitForTimeout(1100);
     const second=await sky();
     assert.ok(first>10000&&second>10000&&first!==second,'clouds move behind the canopy');
     await page.screenshot({path:'artifacts/siestodrome/ciel-'+width+'.png'});
    }
   }
   await page.locator('#balancement').click();assert.equal(await page.locator('#balancement').getAttribute('aria-pressed'),'false');
   await page.locator('#contempler').click();assert.equal(await page.locator('#restore').isVisible(),true);await page.locator('#restore').click();
   await page.locator('#relever').click();await wait('terrasse');await page.locator('#retourApproche').click();await wait('approche');await inViewport();
   assert.equal(await page.locator('#sortir').getAttribute('href'),'../map');
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log(width+'x'+height+': authentic approach, terrace, Noa dialogue, four distinct hammock views, return, only read-only island weather requested');
  }finally{await page.close();}
 }
 // Exercise both public inbound paths and their explicit return links.
 const access=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 try {
  await access.route('https://**/*',r=>r.abort());
  await access.goto(origin+'/blacklace-echo/map');
  await access.locator('#holomap-place').selectOption('siestodrome');
  await access.waitForURL('**/siestodrome/?from=map');
  await access.locator('#sortir').click();
  await access.waitForURL('**/map');
  await access.goto(origin+'/blacklace-echo/cafe-birdy/#sentier');
  const link=access.locator('#noa-access');
  await link.click();
  await access.waitForURL('**/siestodrome/?from=birdy');
  await access.locator('#entrer').click();
  await access.locator('#retourApproche').click();
  await access.locator('#sortir').click();
  await access.waitForURL('**/cafe-birdy/#sentier');
  assert.equal(await access.locator('#noa-access').isVisible(),true);
 }finally{await access.close();}
 const reduced=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 try{
  await reduced.goto(entry+'?qa=1');
  await reduced.waitForFunction(()=>document.querySelector('#living').dataset.frame==='static');
  await reduced.locator('#entrer').click();await reduced.locator('#allonger').click();
  assert.equal(await reduced.locator('#balancement').isEnabled(),false);
  assert.equal(await reduced.locator('#balancement').getAttribute('aria-pressed'),'false');
 }finally{await reduced.close();}
}finally{await browser.close();}
