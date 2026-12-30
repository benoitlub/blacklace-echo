import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const launch={headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']};
if(process.env.CHROMIUM_PATH)launch.executablePath=process.env.CHROMIUM_PATH;
const browser=await chromium.launch(launch);
try{
 for(const [hour,viewport] of [[12,{width:393,height:851}],[23,{width:851,height:393}]]){
  const cx=await browser.newContext({viewport,hasTouch:true,isMobile:true});
  await cx.addInitScript(hour=>{Date.prototype.getHours=()=>hour; sessionStorage.setItem('blacklace-audio','on');},hour);
  await cx.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.request().url().includes('/api/')?r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[],phase:'phase-signal',scope:'local',world:{hour,cycle:1,feuch:0}}}):r.abort());
  const page=await cx.newPage();const received=new Set();
  page.on('response',r=>{if(r.ok()&&/assets\/audio\/(space-ranger|osmotic-memory|trance-adventure)\.ogg$/.test(r.url()))received.add(r.url().split('/').pop());});
  await page.goto(base+'island/?qa=1#'+encodeURIComponent('coastal-walk/?halte=1#forest'));
  const frame=page.frameLocator('#scene');
  await frame.locator('#world[data-scene=forest]').waitFor();
  await page.locator('#enter').click();
  async function check(id,track){
   await page.evaluate(id=>window.blacklaceImmersion.navigate('coastal-walk/?halte=1#'+id),id);
   await frame.locator('#world[data-scene="'+id+'"]').waitFor();
   await page.waitForFunction(t=>{const s=window.blacklaceSharedAudio.music.playbackSnapshot();return s.track===t&&s.desired===t&&(t===null?!s.playing:s.playing);},track,{timeout:15000});
   const nature=await page.evaluate(()=>window.blacklaceSharedAudio.nature.soundscapeSnapshot());
   assert.equal(nature.scene,id);
   assert.equal(nature.night,hour===23);
   console.log(hour,id,track,nature.scene,nature.night);
  }
  await check('forest','osmotic-memory');
  await check('coast',hour===12?'space-ranger':'osmotic-memory');
  const before=await page.evaluate(()=>window.blacklaceSharedAudio.music.playbackSnapshot());
  await page.locator('#sound').click();
  await page.waitForFunction(()=>!window.blacklaceSharedAudio.music.playbackSnapshot().playing);
  await page.locator('#sound').click();
  await page.waitForFunction(()=>window.blacklaceSharedAudio.music.playbackSnapshot().playing);
  assert.equal(await page.evaluate(()=>window.blacklaceSharedAudio.music.playbackSnapshot().startedAt),before.startedAt);
  await check('sator','trance-adventure');
  await check('mangrove',hour===12?'space-ranger':'osmotic-memory');
  await check('furnace',null);
  assert.ok(received.has('osmotic-memory.ogg')&&received.has('trance-adventure.ogg'));
  if(hour===12)assert.ok(received.has('space-ranger.ogg'));
  await page.evaluate(hour=>window.blacklaceImmersion.navigate('porsa-rotas/?phase='+(hour===12?'day':'night')),hour);
  await frame.locator('#porsa[data-phase="'+(hour===12?'day':'night')+'"]').waitFor();
  await page.waitForFunction(t=>window.blacklaceSharedAudio.music.playbackSnapshot().track===t,hour===12?'space-ranger':'osmotic-memory',{timeout:15000});
  await page.evaluate(()=>window.blacklaceImmersion.navigate('siestodrome/'));
  await frame.locator('body').waitFor();
  await page.waitForFunction(()=>window.blacklaceSharedAudio.music.playbackSnapshot().desired===null);
  if(hour===23)assert.ok(!received.has('space-ranger.ogg'),'No transient daytime track is fetched at night');
  console.log('PASS shell '+viewport.width+'×'+viewport.height+' — '+[...received].join(', ')+', port phase, mute/resume, Siestodrome quiet');
  await cx.close();
 }
}finally{await browser.close()}
