import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl']});
try{for(const viewport of [{width:360,height:800},{width:820,height:360}]){
 const c=await browser.newContext({viewport,hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 await c.addInitScript(()=>{window.audioContexts=[];const C=window.AudioContext;window.AudioContext=class extends C{constructor(...a){super(...a);window.audioContexts.push(this)}};window.mediaInstances=[];const A=window.Audio;window.Audio=function(...args){const el=new A(...args);window.mediaInstances.push(el);return el};Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>24;Date.prototype.getHours=()=>20;});
 await c.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[],dialogues:[]}}));
 await c.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:true}}));
 await c.route('**/api/sherlock/visitor-dialogue',r=>r.abort());
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'island/?qa=1#map%3Fplace%3Dmax');
 const host=p.frameLocator('#scene');await host.locator('.max-master').waitFor();await p.locator('#enter').tap();
 await p.waitForFunction(()=>window.audioContexts.length===2&&window.audioContexts.every(c=>c.state==='running'));
 await host.getByRole('button',{name:'S’installer au comptoir'}).tap();await host.locator('.max-world--comptoir').waitFor();
 assert.equal(await host.getByRole('region',{name:'Dialogue du lieu'}).count(),0);
 assert.equal(await host.locator('.max-tablet-hotspot').count(),1);
 assert.equal(await host.locator('.max-meeting-choices').count(),0);
 await host.locator('.max-tablet-hotspot').tap();await host.locator('.max-hologram').waitFor();
 await host.locator('.max-tablet-hotspot').tap();await host.getByRole('button',{name:'← Retour au bar'}).tap();
 await p.evaluate(()=>window.blacklaceImmersion.navigate('map?place=rotas&room=boutiques'));
 await host.locator('.rotas-visit[data-scene=shop]').waitFor();assert.equal(await host.locator('.rv-tools').isVisible(),false);assert.equal(await host.getByRole('region',{name:'Dialogue du lieu'}).count(),0);
 await p.evaluate(()=>window.blacklaceImmersion.navigate('feuch-rolls/'));
 await host.locator('#options button').first().waitFor();assert.equal(await host.locator('#options button').count(),2);assert.equal(await host.getByRole('textbox').count(),0);
 await host.locator('#counter').evaluate(img=>img.decode());
 const [art,script]=await Promise.all([host.locator('#counter').boundingBox(),host.locator('.script').boundingBox()]);assert.ok(art&&script&&art.y>=0&&script.y+script.height<=viewport.height+1,JSON.stringify({art,script,viewport}));if(viewport.width>viewport.height)assert.ok(art.x+art.width<=script.x+1);else assert.ok(art.y+art.height<=script.y+2);
 await p.screenshot({path:'artifacts/pepin-layout-'+viewport.width+'.png'});
 const riddim=host.locator('#riddim');await riddim.tap();
 await host.getByRole('button',{name:'Couper le riddim',exact:true}).waitFor({timeout:15000});
 await p.waitForFunction(()=>window.audioContexts.every(c=>c.state==='suspended'));
 assert.ok(await host.locator('body').evaluate(()=>window.mediaInstances.some(a=>!a.paused&&a.src.includes('pepin-roots'))));
 await riddim.tap();await p.waitForFunction(()=>window.audioContexts.every(c=>c.state==='running'));
 assert.ok(await host.locator('body').evaluate(()=>window.mediaInstances.filter(a=>a.src.includes('pepin-roots')).every(a=>a.paused)));
 await riddim.tap();await p.waitForFunction(()=>window.audioContexts.every(c=>c.state==='suspended'));
 await host.getByRole('link',{name:'Retour à la rue des boutiques'}).tap();
 await host.locator('.rotas-visit[data-scene=shop]').waitFor();await p.waitForFunction(()=>window.audioContexts.every(c=>c.state==='running'));
 assert.deepEqual(errors,[]);console.log('PASS mobile UI, no empty panels, Petin local choices, exclusive riddim/release',viewport);await c.close()
}}finally{await browser.close()}