import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('artifacts',{recursive:true});
try{for(const [width,height,night] of [[393,851,false],[851,393,true]]){
 const c=await b.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce',acceptDownloads:true});
 const mutations=[];c.on('request',r=>{if(!['GET','HEAD','OPTIONS'].includes(r.method()))mutations.push(r.url())});
 const feed={entries:[],residents:[{id:'marie-jeanne',place:'rotas',occupation:'repos',available:true}]};
 await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;window.__photoNativeCameraCalls=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__photoNativeCameraCalls++;return Promise.reject(Error('Native camera forbidden in photo smoke'))};localStorage.setItem('blacklace-audio','off');sessionStorage.setItem('blacklace-audio','off')},night?23:12);
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===new URL(base).origin&&r.request().method()==='GET')return r.continue();if(u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({json:feed,headers:{'access-control-allow-origin':'*'}});if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({json:{phase:'phase-signal',night},headers:{'access-control-allow-origin':'*'}});return r.abort()});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'island/?qa=1');const f=p.frameLocator('#scene');
 await f.locator('#arrival-intro').tap();await f.locator('#enter-without-camera').tap();await f.locator('#port[data-phase=dock]').waitFor();await f.locator('#walk-to-mj').tap();await f.locator('#port[data-phase=exterior]').waitFor();if(night)await f.locator('#port[data-night-art-ready=true]').waitFor();await f.locator('#mj-door').tap();await f.locator('#mj-scene[data-presence=away]').waitFor();
 const loan=f.getByRole('button',{name:'Emprunter l’appareil photo · gratuit'});
 const [loanBox,viewBox]=await Promise.all([loan.boundingBox(),f.locator('#mj-view').boundingBox()]);
 const inBounds=(a,v)=>a.x>=v.x&&a.y>=v.y&&a.x+a.width<=v.x+v.width+.5&&a.y+a.height<=v.y+v.height+.5;
 const disjoint=(a,b)=>a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y;
 assert.ok(loanBox&&viewBox&&inBounds(loanBox,viewBox)&&loanBox.height>=44,'loan note remains inside the actual art');
 for(const selector of ['[data-mj-desk=pepin]','[data-mj-desk=frequency]','#ring-mj']){const other=f.locator(selector);if(await other.isVisible())assert.ok(disjoint(loanBox,await other.boundingBox()),'loan does not cover '+selector)}
 await loan.waitFor();await p.screenshot({path:'artifacts/camera-loan-ready-'+width+'.png'});await loan.tap();assert.ok(await f.getByRole('button',{name:'Appareil dans ton sac'}).isDisabled());
 await p.getByRole('button',{name:'Sac · 1',exact:true}).waitFor();await p.screenshot({path:'artifacts/camera-loan-'+width+'.png'});
 const bag=p.locator('#island-bag');await bag.tap();const open=p.getByRole('button',{name:'Appareil photo · ouvrir l’album'});await open.tap();
 const album=p.locator('#camera-album');await album.waitFor();assert.ok(await album.getByRole('button',{name:'Photo disponible à la cascade du Reboot'}).isDisabled());await album.getByRole('button',{name:'Fermer'}).tap();
 await p.goto(base+'island/?qa=1#'+encodeURIComponent('coastal-walk/?halte=1#waterfall'));
 if(await p.locator('#enter').isVisible())await p.locator('#enter').tap();
 await f.locator('#world[data-scene=waterfall] > img[data-layer=far]:not([hidden])').waitFor();
 await p.waitForFunction(()=>document.querySelector('#scene')?.contentWindow?.blacklaceCameraCapture?.isSupported());
 const mutationsBefore=mutations.length;await bag.tap();await p.getByRole('button',{name:'Viser le décor'}).tap();assert.ok(await album.isHidden());await p.getByRole('button',{name:'📷 Photographier'}).tap();await album.getByText('Photo conservée dans ton album.').waitFor();await album.getByRole('img',{name:'Photo souvenir : Cascade du Reboot'}).evaluate(img=>img.decode());
 await album.getByRole('button',{name:'Préparer un brouillon BNN24'}).tap();await album.getByText('BNN24 : brouillon local, non envoyé.').waitFor();
 const downloadP=p.waitForEvent('download');await album.getByRole('button',{name:'Exporter la carte'}).tap();const download=await downloadP;assert.match(download.suggestedFilename(),/^blacklace-reboot-\d+\.jpg$/);await download.saveAs('artifacts/camera-card-'+width+'.jpg');await p.screenshot({path:'artifacts/camera-album-'+width+'.png'});assert.equal(mutations.length,mutationsBefore,JSON.stringify(mutations.slice(mutationsBefore)));for(const frame of p.frames())assert.equal(await frame.evaluate(()=>window.__photoNativeCameraCalls),0);
 assert.equal(await album.getByRole('link',{name:'Revenir à la cascade'}).getAttribute('href'),'https://benoitlub.github.io/blacklace-echo/island/#coastal-walk%2F%23waterfall');
 await p.reload();if(await p.locator('#enter').isVisible())await p.locator('#enter').tap();await bag.tap();await open.tap();await album.getByText('BNN24 : brouillon local, non envoyé.').waitFor();
 await p.goto(base+'coastal-walk/?halte=1#waterfall');
 await p.waitForFunction(()=>window.blacklaceCameraCapture?.isSupported());await bag.tap();await open.tap();await album.getByText('BNN24 : brouillon local, non envoyé.').waitFor();
 const standaloneMutations=mutations.length;const modalAim=album.getByRole('button',{name:'Viser le décor'});await modalAim.tap();assert.ok(await album.isHidden());
 const aimShutter=p.getByRole('button',{name:'📷 Photographier'});await aimShutter.waitFor();
 assert.ok(await p.evaluate(()=>window.blacklaceCameraCapture.isSupported()));
 if(night)await aimShutter.tap();else{await aimShutter.focus();await aimShutter.press('Enter')}
 await album.getByText('2/20 photos',{exact:false}).waitFor();await album.getByRole('img').first().evaluate(img=>img.decode());assert.equal(mutations.length,standaloneMutations);assert.equal(await p.evaluate(()=>window.__photoNativeCameraCalls),0);
 for(let i=0;i<2;i++){await album.getByRole('button',{name:'Supprimer',exact:true}).first().tap();await album.getByRole('button',{name:'Confirmer la suppression'}).tap();await album.getByText((1-i)+'/20 photos',{exact:false}).waitFor();}
 await album.getByText('Pas encore de photo souvenir.').waitFor();
 await p.keyboard.press('Escape');assert.ok(await album.isHidden());assert.ok(await p.locator('#world[data-scene=waterfall]').isVisible());
 // Actual IndexedDB in the visitor origin, caps and transaction lock under concurrent tabs.
 const quota=await p.evaluate(async()=>{
  const mod=await import(new URL('../island-camera-album.mjs',location.href));
  const photo={blob:new Blob([new Uint8Array(64)],{type:'image/png'}),scene:'waterfall',returnUrl:'https://example.net/private'};
  await Promise.all(Array.from({length:20},()=>mod.savePhoto(window,photo)));let error;
  try{await mod.savePhoto(window,photo)}catch(e){error=e.message}
  const rows=await mod.readAlbum(window);await Promise.all(rows.map(r=>mod.deletePhoto(window,r.id)));return {n:rows.length,error,canonical:rows.every(r=>r.returnUrl===mod.CAMERA_RETURN)};
 });assert.equal(quota.n,20);assert.match(quota.error,/Album plein/);assert.equal(quota.canonical,true);
 assert.deepEqual(errors,[]);await c.close();console.log('PASS',width,height,'actual MJ absent loan, shell bag, real capture, local draft, JPEG download, persistence, confirmed deletion and atomic count quota');
}}finally{await b.close()}
