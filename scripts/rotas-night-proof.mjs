import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const out=process.env.ROTAS_NIGHT_ARTIFACTS||'artifacts/rotas-night';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
try{
 for(const [name,view,motion,hour] of [['portrait',{width:393,height:851},'no-preference',23],['landscape',{width:851,height:393},'no-preference',23],['reduced',{width:393,height:851},'reduce',23],['day',{width:851,height:393},'reduce',12]]){
  const cx=await browser.newContext({viewport:view,hasTouch:true,isMobile:true,reducedMotion:motion});
  await cx.addInitScript(hour=>{window.__testHour=hour;Date.prototype.getHours=()=>window.__testHour;sessionStorage.setItem('blacklace-audio','off');},hour);
  await cx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==new URL(base).origin)return u.pathname.includes('/api/')?r.fulfill({json:{entries:[],residents:[],phase:'phase-signal',scope:'local',world:{hour,cycle:1,feuch:0}},headers:{'access-control-allow-origin':'*'}}):r.abort();if(/\.(ogg|mp3|wav|bin)$/.test(u.pathname))return r.abort();return r.continue()});
  const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(45000);
  await p.goto(base+'island/?qa=1#'+encodeURIComponent('map?place=rotas&room=cote'));const f=p.frameLocator('#scene');await f.locator('.rotas-visit[data-scene=coast]').waitFor();if(await p.locator('#enter').isVisible())await p.locator('#enter').click();await f.getByRole('link',{name:/Longer les maisons blanches/}).tap();
  const phase=hour===23?'night':'day',suffix=hour===23?'-night':'';await f.locator('#promenade[data-phase='+phase+']').waitFor();await f.locator('#paysage-fixe').evaluate(im=>im.decode());assert.equal(await f.locator('#paysage-fixe').getAttribute('src'),'rotas-maisons'+suffix+'.webp');
  if(motion==='no-preference'){
   await f.locator('#promenade[data-walk=walking]').waitFor();const before=+await f.locator('#promenade').getAttribute('data-progress');await p.waitForTimeout(700);const after=+await f.locator('#promenade').getAttribute('data-progress');assert.ok(after>before+.02);
  }
  await p.screenshot({path:out+'/'+name+'-maisons.png'});
  await f.getByRole('link',{name:/Découvrir la baie/}).tap();await f.locator('#overlook[data-phase='+phase+']').waitFor();await f.locator('#master').evaluate(im=>im.decode());assert.equal(await f.locator('#master').getAttribute('src'),hour===23?'bay/night/master.webp':'bay/master.webp');
  if(motion==='no-preference'){
   await f.locator('#overlook[data-depth=true]').waitFor();await f.locator('#bay-weather[data-weather-ready=true]').waitFor();const sizes=await f.locator('#master,#back,#middle,#near').evaluateAll(els=>els.map(e=>[e.naturalWidth,e.naturalHeight]));assert.ok(sizes.every(([w,h])=>w===1672&&h===941));
   const sample=()=>f.locator('#bay-weather').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let hash=0;for(let i=0;i<d.length;i+=4)hash=(Math.imul(hash,16777619)^(d[i]|d[i+1]<<8|d[i+2]<<16|d[i+3]<<24))>>>0;function alpha(u,v){return d[(Math.floor(v*c.height)*c.width+Math.floor(u*c.width))*4+3]}return {hash,moon:alpha(.90,.108),wall:alpha(.5,.91),sea:alpha(.62,.54),wave:+c.dataset.waveTravel};});
   const a=await sample();await p.waitForTimeout(900);const b=await sample();assert.notEqual(a.hash,b.hash);assert.ok(b.wave>a.wave&&b.sea>100);assert.equal(b.moon,0,'star/moon remains fixed');assert.equal(b.wall,0,'wall does not deform');
   await f.locator('#view').press('ArrowRight');const offsets=await f.locator('#overlook').evaluate(el=>['far','mid','near'].map(k=>parseFloat(el.style.getPropertyValue('--'+k+'-x'))));assert.ok(offsets[0]<0&&offsets[2]<offsets[1]&&offsets[1]<offsets[0]);
   await f.locator('#still').click();assert.equal(await f.locator('#still').getAttribute('aria-pressed'),'true');
  }else assert.equal(await f.locator('#overlook').getAttribute('data-depth'),'false');
  await p.screenshot({path:out+'/'+name+'-baie.png'});
  await f.getByRole('link',{name:/Vers les maisons/}).tap();await f.locator('#promenade[data-route=retour][data-phase='+phase+']').waitFor();await f.locator('#paysage-fixe').evaluate(im=>im.decode());assert.equal(await f.locator('#paysage-fixe').getAttribute('src'),'rotas-retour'+suffix+'.webp');await p.screenshot({path:out+'/'+name+'-retour.png'});assert.deepEqual(errors,[]);console.log('PASS',name,phase,'actual Rotas shore → houses → bay → return, master and phase');await cx.close();
 }
}finally{await browser.close()}
