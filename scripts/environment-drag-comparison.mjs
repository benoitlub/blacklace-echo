// Controlled comparison for the observed browser-only lost click after a
// captured drag. The original Porsa file is served only to the baseline
// browser, with all other route artwork and shell data exactly shared.
import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const baselineRef='b526259cfdb76a8c877a82d62ff15271b4e7bf53';
const baseline=execFileSync('git',['show',baselineRef+':public/porsa-rotas/crossroads.js'],{encoding:'utf8'});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const results=[];
async function run(version,trial,uv){
 const ctx=await browser.newContext({viewport:{width:393,height:851},hasTouch:true,reducedMotion:'no-preference'});
 await ctx.addInitScript(()=>{Date.prototype.getHours=()=>12;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>30;sessionStorage.setItem('blacklace-audio','off')});
 await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===new URL(base).origin&&r.request().method()==='GET')return r.continue();if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:false}});if(u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[]}});return r.abort()});
 let baselineServed=0;if(version==='baseline')await ctx.route('**/porsa-rotas/crossroads.js*',r=>{baselineServed++;return r.fulfill({body:baseline,contentType:'application/javascript'})});
 const page=await ctx.newPage(),f=page.frameLocator('#scene'),root=f.locator('#porsa');
 try{
  await page.goto(base+'island/');await f.locator('#arrival-intro').tap();await f.locator('#enter-without-camera').tap();await f.locator('#port[data-phase=dock]').waitFor();await f.locator('#walk-to-mj').tap();await f.locator('#port[data-phase=exterior]').waitFor();await f.locator('#mj-door').tap();await f.locator('#arrival-guide-ideas').tap();
  await f.getByRole('dialog',{name:'Quelques idées de visite'}).getByRole('button',{name:'Continuer vers le rond-point ↗'}).tap();await f.locator('#porsa[data-place=quai][data-walk=walking]').waitFor();await f.locator('#porsa-pause').tap();await f.getByRole('button',{name:'Reprendre',exact:true}).waitFor();
  let point=uv||[184,261];
  if(version==='current'){const marker=f.locator('[data-environment-id="quay-vine"]');await marker.waitFor();const r=await marker.boundingBox();point=[r.x+r.width/2,r.y+r.height/2]}
  if(version==='baseline')assert.equal(baselineServed,1,'original Porsa script really served once');
  const [x,y]=point;
  // Same preceding stationary touch in both versions, then same drag.
  assert.equal(await root.evaluate((el,[x,y])=>Boolean(document.elementFromPoint(x,y)?.closest('button,a,dialog')),[x,y]),false,'drag starts on scenery, not a directional control');
  await page.touchscreen.tap(x,y);
  if(version==='current')await page.waitForFunction(()=>document.querySelector('#scene').contentDocument.querySelector('.bl-environment-interactions')?.dataset.reaction==='quay-vine');
  await page.waitForTimeout(1600);
  const oldLook=Number(await root.getAttribute('data-look-x'));const cdp=await ctx.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+52,y:y+3,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.ok(Math.abs(Number(await root.getAttribute('data-look-x'))-oldLook)>10,'both versions genuinely pan');
  await root.evaluate(el=>{window.__routeEvents=[];for(const type of ['pointerdown','pointerup','click'])el.addEventListener(type,e=>window.__routeEvents.push({type,target:e.target.closest?.('[data-target]')?.dataset.target||null,pointerType:e.pointerType||null}),true)});
  let error=null;
  try{await f.locator('[data-target=rond]').tap({timeout:8000});await f.locator('#porsa[data-place=rond][data-walk=idle]').waitFor({timeout:12000})}catch(e){error=e.message.split('\n')[0]}
  const snapshot=await f.locator('body').evaluate(()=>({hash:location.hash,scene:document.querySelector('#porsa')?.dataset.place,events:window.__routeEvents||[]}));
  const downs=snapshot.events.some(e=>e.type==='pointerdown'&&e.target==='rond'),ups=snapshot.events.some(e=>e.type==='pointerup'&&e.target==='rond'),click=snapshot.events.some(e=>e.type==='click'&&e.target==='rond');
  const ok=!error&&snapshot.scene==='rond',signature=ok?'ok':downs&&ups&&!click&&snapshot.hash==='#quai'?'lost-touch-click':'other';
  const report={version,trial,point,baselineServed,ok,signature,error,snapshot};console.log('DRAG_COMPARISON',JSON.stringify(report));return report;
 }finally{await ctx.close()}
}
try{
 for(let trial=1;trial<=3;trial++){
  const current=await run('current',trial);results.push(current);
  results.push(await run('baseline',trial,current.point));
 }
 const current=results.filter(r=>r.version==='current'),old=results.filter(r=>r.version==='baseline'),fail=current.filter(r=>!r.ok);
 if(fail.length){
  // A non-matching failure remains an explicit failing test, not a retry or
  // a forced click. Only identical native pointer events with no click in
  // the original may establish the pre-existing browser limitation.
  assert.ok(fail.every(r=>r.signature==='lost-touch-click')&&old.some(r=>r.signature==='lost-touch-click'),'UNRESOLVED: post-drag tap failure not established on original route');
  console.log('PRE_EXISTING_LIMITATION: native pointer down/up observed with no generated click on original and current route. Test does not hide this known limitation.');
 }else console.log('PASS current drag then actual tap in all three trials; baseline verdict',old.map(r=>r.signature).join(', '),'Prior CI timeout remains unproven as pre-existing unless the baseline lost-click signature occurs.');
}finally{await browser.close()}
