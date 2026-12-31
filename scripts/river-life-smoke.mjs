import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('artifacts',{recursive:true});
try{
 for(const [w,h,night] of [[393,851,false],[851,393,true]]){
  const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;localStorage.setItem('blacklace-audio','off');sessionStorage.setItem('blacklace-audio','off')},night?23:12);
  await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night}});if(u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}});return u.hostname==='127.0.0.1'&&r.request().method()==='GET'?r.continue():r.abort()});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(base+'island/?qa=1#'+encodeURIComponent('coastal-walk/?halte=1#waterfall'),{waitUntil:'domcontentloaded'});
  await p.locator('#enter').click();
  const f=p.frameLocator('#scene');
  await f.locator('#river-fish-still:not([hidden])').waitFor();
  const state=()=>f.locator('#river-fish-still').evaluate(c=>{const d=c.getContext('2d').getImageData(437,578,683,154).data;let pixels=0,hash=0;for(let i=3;i<d.length;i+=4){if(d[i])pixels++;hash=(hash+d[i]*(i%47))>>>0}return {pixels,hash}});
  const a=await state();await p.waitForTimeout(900);const z=await state();
  assert.ok(a.pixels>20&&z.pixels>20&&a.hash!==z.hash,'native real shoal moves');
  assert.equal(await f.locator('#river-fish-still').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  await p.screenshot({path:'artifacts/river-waterfall-'+(night?'night':'day')+'.png'});
  // Real artwork mask contracts, including proof no alpha on excluded terrain.
  const iframe=p.frames().find(x=>x.url().includes('/coastal-walk/'));assert.ok(iframe);
  const proof=await iframe.evaluate(async()=>{
    const {riverHabitats,createRiverShoals,projectRiverTexture}=await import('../procedural-life/river-habitats.mjs');
    const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
    const result=[];
    for(const [scene,variants] of Object.entries(riverHabitats))for(const [light,profiles] of Object.entries(variants)){
     const image=new Image();image.src='../assets/coastal-walk/'+scene+'/'+light+'/master.webp';await image.decode();
     const src=cv(1536,870),g=src.getContext('2d');const shoal=createRiverShoals(image,scene,light);let pixels=0,escaped=0;
     const allowed=(r,x,y)=>{
      if(x<r.x||y<r.y||x>=r.x+r.w||y>=r.y+r.h)return false;
      let inside=false;for(let i=0,j=r.water.length-1;i<r.water.length;j=i++){const [xi,yi]=r.water[i],[xj,yj]=r.water[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside}return inside;
     };
     const art=cv(1536,870).getContext('2d');art.drawImage(image,0,0);const colors=art.getImageData(0,0,1536,870).data;
     for(let step=0;step<4;step++){
      g.clearRect(0,0,1536,870);shoal.draw(g,step*.1);const d=g.getImageData(0,0,1536,870).data;
      for(let j=3;j<d.length;j+=4)if(d[j]>16){pixels++;const index=(j-3)/4,x=index%1536,y=Math.floor(index/1536);if(!profiles.some(r=>allowed(r,x+.5,y+.5)&&r.waterAlpha(colors[j-3],colors[j-2],colors[j-1])>0))escaped++;}
     }
     const out=cv(768,435),o=out.getContext('2d');projectRiverTexture(o,src,profiles,(u,v)=>[u*768,v*435]);const projection=o.getImageData(0,0,768,435).data.some((v,i)=>i%4===3&&v>0);
     result.push({scene,light,pixels,escaped,projection});
    }
    return result;
  });
  assert.equal(proof.length,5);for(const q of proof){assert.ok(q.pixels>10&&q.escaped===0&&q.projection,JSON.stringify(q));console.log('PASS actual master mask',q);}
  await f.locator('#forward-marker').tap();
  await f.locator('#world[data-scene="mangrove"]').waitFor();
  await f.locator('#river-fish-walk:not([hidden])').waitFor();
  assert.equal(await f.locator('#river-fish-walk').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  await f.locator('#walk-pause').tap();await f.locator('#stage[data-walk="paused"]').waitFor();
  const progress=await f.locator('#walk-progress').getAttribute('style');await p.waitForTimeout(400);assert.equal(await f.locator('#walk-progress').getAttribute('style'),progress,'pause stays real');
  await f.locator('#back-marker').tap();await f.locator('#world[data-scene=waterfall]').waitFor();
  await p.emulateMedia({reducedMotion:'reduce'});await f.locator('#river-fish-still[hidden]').waitFor({state:'attached'});await f.locator('#river-fish-walk[hidden]').waitFor({state:'attached'});
  assert.deepEqual(errors,[]);console.log('PASS visitor shell',w,h,night?'night':'day','pause, navigation, motion preference; native shoal and actual masks');
  await c.close();
 }
}finally{await b.close()}
