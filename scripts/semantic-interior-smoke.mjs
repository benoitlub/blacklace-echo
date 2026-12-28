import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {INTERIOR_VARIANTS,INTERIOR_GEOMETRY} from '../public/coastal-walk/semantic-interior.js';
const masterHashes={gateway:{day:'6bfaa67f8322b392cccc162d32f53b1f9fcea9153dd867ed01d642159b773f6e',night:'34381d03762f0e13580bc66d8819b3d874a4dccc185f87180ffd621f4e57cf79'},refuge:{day:'b34e02ba1f84da68f5a50fe05a59320a77b469571437d5dc37235f4856e68d57',night:'c428a8a9fb1a17801ff8f0cd3b22eb6549b32af2b8563de11aab054ca81fd4e1'}};
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
for(const [scene,phases] of Object.entries(INTERIOR_VARIANTS))for(const [phase,files] of Object.entries(phases)){
 assert.equal(hash(`public/assets/coastal-walk/${scene}/${phase}/master.webp`),masterHashes[scene][phase]);
 assert.equal(files.length,5);
 for(const f of files)assert.equal(hash(`public/metaverse/semantic-interiors/${scene}/${phase}/${f.file}`),f.sha256);
}
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const launch={headless:true,args:['--no-sandbox']};if(process.env.CHROMIUM_PATH)launch.executablePath=process.env.CHROMIUM_PATH;
const browser=await chromium.launch(launch);
try{
 for(const [label,viewport] of [['portrait',{width:390,height:844}],['landscape',{width:844,height:390}]]){
  for(const phase of ['day','night']){
   const cx=await browser.newContext({viewport,hasTouch:true,isMobile:true,reducedMotion:'no-preference'});
   await cx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;localStorage.setItem('blacklace-audio','off');sessionStorage.setItem('blacklace-audio','off')},phase==='day'?12:23);
   await cx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal'}}));
   await cx.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
   const page=await cx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
   const wait=async scene=>{
    const world=page.locator(`#world[data-scene="${scene}"][data-semantic-interior="${scene}"][data-semantic-phase="${phase}"]`);
    await world.waitFor();const imgs=world.locator('.semantic-interior-stack:not([hidden]) img');
    assert.equal(await imgs.count(),5);
    assert.deepEqual(await imgs.evaluateAll(nodes=>nodes.map(i=>[i.complete,i.naturalWidth,i.naturalHeight,i.dataset.semanticPlane])),[0,1,2,3,4].map(i=>[true,1536,870,String(i)]));
    for(const f of INTERIOR_VARIANTS[scene][phase])assert.ok(await imgs.evaluateAll((nodes,part)=>nodes.some(n=>n.src.includes(part)),f.file+'?v='+f.sha256));
    const original=world.locator('img.layer[data-layer=far]');await original.waitFor();await original.evaluate(e=>e.decode());assert.ok((await original.getAttribute('src')).endsWith(`/${scene}/${phase}/master.webp`));
    assert.equal(await world.locator(':scope > img.layer:not([hidden])').count(),1,'master fallback, never old bands');
    assert.ok(await page.locator('#notice').isHidden());
   };
   const pose=async(x,y)=>page.evaluate(([x,y])=>{const s=document.querySelector('#stage');s.style.setProperty('--x',x);s.style.setProperty('--y',y);},[x,y]);
   const bounds=()=>page.locator('.semantic-interior-stack img').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}));
   for(const scene of ['gateway','refuge']){
    await page.goto(base+'coastal-walk/?halte=1#'+scene);await page.reload();await wait(scene);
    // Verify ordinary touchscreen navigation before synthetic CDP pointer gestures.
    // These are independent checks; the drag below must not change the route.
    await pose(0,0);
    await page.waitForTimeout(450);
    const back=page.locator('#back-marker');
    assert.equal(await back.getAttribute('href'),'#'+scene+'-seuil');
    await back.tap();
    try {await page.waitForURL(url=>url.hash==='#'+scene+'-seuil',{timeout:5000});}
    catch {
      mkdirSync('artifacts',{recursive:true});await page.screenshot({path:'artifacts/semantic-return-'+scene+'-'+label+'-'+phase+'.png'});
      throw Error('Return navigation from '+scene+' not reached; current '+page.url()+' / route '+await back.getAttribute('href'));
    }
    const threshold=page.locator(`#world[data-scene="${scene}-seuil"][data-forest-ready=true]`);await threshold.waitFor();
    assert.equal(await page.locator('.semantic-interior-stack').isHidden(),true);
    await page.locator('#forward-marker').tap();await wait(scene);
    await pose(0,0);const center=await bounds();
    const world=await page.locator('#world').boundingBox();const k=Math.max(world.width/(1536-36),world.height/(870-36));
    for(const [gx,gy] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1],[5,5]]){
     await pose(gx,gy);const b=await bounds(),x=Math.max(-1,Math.min(1,gx)),y=Math.max(-1,Math.min(1,gy));
     for(const [i,n] of b.entries()){
      assert.ok(Math.abs((n[0]-center[i][0])+x*INTERIOR_GEOMETRY.shifts[i]*k)<.12,[scene,label,phase,gx,gy,i,n[0],center[i][0],k]);
      assert.ok(Math.abs((n[1]-center[i][1])+y*INTERIOR_GEOMETRY.shifts[i]*k)<.12);
      assert.ok(n[0]<=world.x&&n[1]<=world.y&&n[2]>=world.x+world.width&&n[3]>=world.y+world.height,'each layer retains overscan');
     }
    }
    await pose(0,0);
    // Actual touch drag preserves scene and moves foreground inversely.
    const cdp=await cx.newCDPSession(page);const x0=Math.round(viewport.width*.32),y0=Math.round(viewport.height*.35);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:y0}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+70,y:y0}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(new URL(page.url()).hash,'#'+scene);
    assert.ok((await bounds())[4][0]<center[4][0]);await cdp.detach();

   }
   // The new five-plane refuge must still render the original local Photism on a real taste.
   await page.getByLabel('Les mixtures de Slobodane').selectOption('photism');
   const taste=page.getByRole('button',{name:'Goûter : La spéciale Slobodane'});
   await taste.scrollIntoViewIfNeeded();
   await page.evaluate(()=>{window.__refugeTouch=[];for(const name of ['pointerdown','pointerup','pointercancel','touchstart','touchend','click'])document.addEventListener(name,e=>{if(window.__refugeTouch.length<40)window.__refugeTouch.push({type:e.type,target:e.target.className,prevented:e.defaultPrevented});},true);});
   // Choosing a mixture updates the speech bubble; wait until the actual
   // centre of the taste button remains hit-testable before the real tap.
   await page.waitForFunction(()=>{const b=document.querySelector('.sl-taste'),r=b?.getBoundingClientRect();return b&&!b.disabled&&r&&r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));},undefined,{timeout:10000});
   await taste.tap();
   try{await page.locator('#world[data-slobodane-vision=photism]').waitFor({timeout:5000});}
   catch(error){console.error('Refuge taste diagnostics',await page.evaluate(()=>({scene:document.querySelector('#world').dataset.scene,vision:document.querySelector('#world').dataset.slobodaneVision,menu:document.querySelector('.sl-mixtures')?.value,button:document.querySelector('.sl-taste')?.outerHTML,dialogue:document.querySelector('.bl-inline-refuge')?.innerText,events:window.__refugeTouch})));throw error;}
   await page.waitForFunction(()=>{const stack=document.querySelector('.semantic-interior-stack:not([hidden])');return stack&&getComputedStyle(stack).filter.includes('blacklace-liquid-1')&&Number(document.querySelector('#blacklace-liquid-1 feDisplacementMap')?.getAttribute('scale'))>8;},undefined,{timeout:15000});
   assert.equal(await page.locator('#forward-marker').evaluate(e=>getComputedStyle(e).filter.includes('blacklace-liquid')),false);
   await page.getByRole('button',{name:'Arrêter la vision'}).tap();
   await page.waitForFunction(()=>!document.querySelector('#world').hasAttribute('data-slobodane-vision')&&!getComputedStyle(document.querySelector('.semantic-interior-stack')).filter.includes('blacklace-liquid'),undefined,{timeout:5000});
   console.log('PASS local Photism: visible semantic stack deforms, navigation stable, stop restores scene');
   // Explicit decode failure: original master is visible, no partially loaded planes or old bands.
   await cx.route('**/metaverse/semantic-interiors/gateway/'+phase+'/03-layer.webp*',r=>r.abort());
   await page.goto(base+'coastal-walk/?halte=1#gateway');await page.reload();
   const original=page.locator('#world[data-scene=gateway] img.layer[data-layer=far]:not([hidden])');
   await original.waitFor();await original.evaluate(e=>e.decode());await page.waitForTimeout(500);
   assert.ok((await original.getAttribute('src')).endsWith('/gateway/'+phase+'/master.webp'));
   assert.equal(await page.locator('.semantic-interior-stack').isHidden(),true);
   assert.equal(await page.locator('#world[data-semantic-interior]').count(),0);
   assert.equal(await page.locator('#world > img.layer:not([hidden])').count(),1);
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.goto(base+'coastal-walk/?halte=1#refuge');await wait('refuge');
   await pose(0,0);const reducedCenter=await bounds();await pose(1,1);assert.deepEqual(await bounds(),reducedCenter,'Reduced motion stays neutral');
   assert.deepEqual(errors,[]);
   console.log('PASS semantic interiors '+label+' '+phase+': exact layers, inverse bounded movement, return, master fallback');
   await cx.close();
  }
 }
}finally{await browser.close()}
