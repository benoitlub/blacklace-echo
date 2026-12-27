import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const launch={headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']};if(process.env.CHROMIUM_PATH)launch.executablePath=process.env.CHROMIUM_PATH;
const browser=await chromium.launch(launch);
try{
 const cx=await browser.newContext({viewport:{width:393,height:851},hasTouch:true,isMobile:true,reducedMotion:'no-preference'});
 await cx.addInitScript(()=>{sessionStorage.setItem('blacklace-audio','on');if(!localStorage.getItem('blacklace.finds.v1'))localStorage.setItem('blacklace.finds.v1',JSON.stringify({'pepin-feuch-roll':{name:'Feuch Roll de Pépin',kind:'feuch-roll'},m:{name:'Champignon du Feuch',kind:'mushroom'}}))});
 await cx.route('**/api/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[],phase:'phase-signal',world:{hour:12,cycle:1,feuch:0}}}));
 const page=await cx.newPage();const errors=[];const tracks=[];page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.url().includes('feuchroll-roots-original')&&r.ok())tracks.push(r.url())});
 await page.goto(base+'island/?qa=1#'+encodeURIComponent('coastal-walk/?halte=1#forest'));
 const frame=page.frameLocator('#scene');await frame.locator('#world[data-scene=forest]').waitFor();
 await page.locator('#enter').click();await page.locator('#island-bag').click();await page.getByRole('button',{name:'Activer · Feuch Roll de Pépin',exact:true}).click();
 await page.waitForFunction(()=>window.blacklaceSharedAudio?.music.playbackSnapshot?.().track==='feuchroll-roots-original'&&window.blacklaceSharedAudio.music.playbackSnapshot().playing,undefined,{timeout:15000});
 const first=await page.evaluate(()=>window.blacklaceSharedAudio.music.playbackSnapshot());
 assert.ok(tracks.length>=1&&tracks.every(x=>/\.(ogg|mp3)$/.test(x)),'a real audio file was decoded and playing');
 await page.waitForFunction(()=>{const d=document.querySelector('#scene')?.contentDocument;const n=d?.querySelector('#blacklace-roll-blobs feDisplacementMap');const layer=d?.querySelector('#world>.layer[data-layer=far]');return d?.documentElement.hasAttribute('data-feuchroll-blobs')&&Number(n?.getAttribute('scale'))>.01&&layer&&getComputedStyle(layer).filter.includes('blacklace-roll-blobs');},undefined,{timeout:18000});
 assert.equal(await frame.locator('#forward-marker').evaluate(e=>getComputedStyle(e).filter.includes('blacklace-roll-blobs')),false);
 // A mushroom changes actual pitch on the same source, not a second track.
 await page.locator('#island-bag').click();await page.getByRole('button',{name:'Manger · Champignon du Feuch',exact:true}).click();
 await page.waitForFunction(()=>window.blacklaceSharedAudio.music.playbackSnapshot().actualPitch>1.015);
 const pitched=await page.evaluate(()=>window.blacklaceSharedAudio.music.playbackSnapshot());assert.equal(pitched.track,first.track);assert.equal(pitched.startedAt,first.startedAt);
 await page.evaluate(()=>window.blacklaceImmersion.navigate('map?place=max&qa=1'));await frame.locator('.max-master').waitFor();
 const moved=await page.evaluate(()=>window.blacklaceSharedAudio.music.playbackSnapshot());assert.equal(moved.track,first.track);assert.equal(moved.startedAt,first.startedAt);
 await page.locator('#sound').click();await page.waitForFunction(()=>window.blacklaceSharedAudio.music.playbackSnapshot().playing===false);
 await page.locator('#sound').click();await page.waitForFunction(()=>window.blacklaceSharedAudio.music.playbackSnapshot().playing===true);
 assert.equal(await page.evaluate(()=>window.blacklaceSharedAudio.music.playbackSnapshot().startedAt),first.startedAt);
 await page.locator('#island-calm').click();await page.waitForFunction(()=>!window.blacklaceCollection.snapshot().rollMusic&&window.blacklaceSharedAudio.music.playbackSnapshot().pitch===1);
 assert.equal(await page.evaluate(()=>window.blacklaceSharedAudio.music.playbackSnapshot().roll),false);
 assert.deepEqual(errors,[]);
 console.log('PASS Feuchroll: real decoded roots, local treble blobs, mushroom pitch, no restart on navigation, stop');
 await cx.close();
}finally{await browser.close()}
