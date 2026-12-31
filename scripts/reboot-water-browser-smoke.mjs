import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
const BASE='eac7f4c7911a0d62f0e4354bcf1e4695f3a76714';
const oldFiles=['public/coastal-walk/index.html','public/coastal-walk/marche.js','public/balade/paysage.js'];
const baseline=Object.fromEntries(oldFiles.map(file=>[file.replace(/^public\//,''),execFileSync('git',['show',BASE+':'+file],{encoding:'utf8'})]));
const url=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('artifacts',{recursive:true});
async function open({width,height,night,old=false}){
 const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 await c.addInitScript(hour=>{
  Date.prototype.getHours=()=>hour;sessionStorage.setItem('blacklace-audio','off');localStorage.setItem('blacklace-audio','off');
  window.__walkPaints=0;
  for(const [proto,name] of [[WebGLRenderingContext.prototype,'drawElements'],[WebGL2RenderingContext.prototype,'drawElements'],[CanvasRenderingContext2D.prototype,'putImageData']]){
   const original=proto[name];proto[name]=function(...args){if(this.canvas.id==='walk-vista')window.__walkPaints++;return original.apply(this,args)};
  }
 },night?23:12);
 const served=new Set();
 await c.route('**/*',r=>{
  const u=new URL(r.request().url()),path=u.pathname.replace(/^\/blacklace-echo\//,'').replace(/\/$/,'/index.html');
  if(old&&Object.hasOwn(baseline,path)){
   served.add(path);return r.fulfill({contentType:path.endsWith('.html')?'text/html':'text/javascript',body:baseline[path]});
  }
  if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-sator',night,scope:'global'}});
  if(u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}});
  return u.hostname==='127.0.0.1'&&r.request().method()==='GET'?r.continue():r.abort();
 });
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const f=p.frameLocator('#scene');
 async function scene(id,halt=false){
  await p.goto(url+'island/?qa=1#'+encodeURIComponent('coastal-walk/'+(halt?'?halte=1':'')+'#'+id),{waitUntil:'domcontentloaded'});
  if(await p.locator('#enter').isVisible())await p.locator('#enter').click();
  await f.locator('#world[data-scene="'+id+'"] > img[data-layer=far]:not([hidden])').waitFor();
 }
 const frame=()=>p.frames().find(x=>x.url().includes('/coastal-walk/'));
 const fish=()=>f.locator('#river-fish-still').evaluate(c=>{const d=c.getContext('2d').getImageData(437,578,683,154).data;let hash=0;for(let i=3;i<d.length;i+=4)hash=(hash*31+d[i])>>>0;return hash});
 const pixels=(id)=>f.locator(id).evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let count=0,hash=0;for(let i=0;i<d.length;i+=4){if(d[i+3]>16)count++;hash=(hash*31+d[i]+3*d[i+1]+7*d[i+2]+d[i+3])>>>0}return {count,hash,clock:c.dataset.clock}});
 const paints=()=>frame().evaluate(()=>window.__walkPaints);
 return {c,p,f,scene,frame,fish,pixels,paints,errors,served};
}
async function screenshot(p,path){
 // Actual page capture at the declared viewport; never a cropped desktop surface.
 await p.screenshot({path,timeout:120000});
}
async function detours(run,suffix){
 const values={};
 for(const id of ['mangrove-inner','sator-hidden']){
  await run.scene(id,true);await run.p.waitForTimeout(3250);
  values[id]=await run.f.locator('#world').evaluate(w=>({sat:Number(w.style.getPropertyValue('--sat')),hue:parseFloat(w.style.getPropertyValue('--hue')),air:Number(w.style.getPropertyValue('--air')),opacity:Number(getComputedStyle(w.querySelector('[data-aloisia-living]')).opacity),perception:Number(getComputedStyle(w.querySelector('[data-blacklace-perception]')).opacity),master:w.querySelector('[data-layer=far]').src.split('/assets/')[1],soft:w.dataset.softNight}));
  await screenshot(run.p,'artifacts/reboot-'+id+'-'+suffix+'.png');
  await run.scene(id,false);await run.f.locator('#walk-surface.visible.dusk').waitFor({timeout:30000});
  await run.f.locator('#walk-pause').tap();await run.f.locator('#stage[data-walk=paused]').waitFor();
  values[id].dusk=await run.f.locator('#walk-vista').evaluate(e=>getComputedStyle(e).filter);
  await screenshot(run.p,'artifacts/reboot-'+id+'-walking-'+suffix+'.png');
 }
 return values;
}
try{
 const original=await open({width:851,height:393,night:true,old:true});
 await original.scene('waterfall');await original.f.locator('#stage[data-walk="arrived"]').waitFor({timeout:120000});await original.p.waitForTimeout(700);
 const oldA={paints:await original.paints(),fish:await original.fish(),camera:await original.f.locator('#stage').getAttribute('data-camera-x')};await original.p.waitForTimeout(2400);
 const oldB={paints:await original.paints(),fish:await original.fish(),camera:await original.f.locator('#stage').getAttribute('data-camera-x')};
 assert.ok(oldA.paints>0&&oldA.paints===oldB.paints&&oldA.camera===oldB.camera&&oldA.fish!==oldB.fish,JSON.stringify({oldA,oldB}));
 assert.equal(original.served.size,3,'actual original files served');console.log('BASELINE frozen old waterfall while fish swim',oldA,oldB);
 await screenshot(original.p,'artifacts/reboot-water-before.png');const oldNight=await detours(original,'before');assert.deepEqual(original.errors,[]);await original.c.close();
 const current=await open({width:851,height:393,night:true});
 await current.scene('waterfall');await current.f.locator('#reboot-water-walk:not([hidden])').waitFor();await current.f.locator('#stage[data-walk="arrived"]').waitFor({timeout:120000});await current.p.waitForTimeout(700);
 const newA={paints:await current.paints(),fish:await current.fish(),camera:await current.f.locator('#stage').getAttribute('data-camera-x'),water:await current.pixels('#reboot-water-walk')};await current.p.waitForTimeout(2400);
 const newB={paints:await current.paints(),fish:await current.fish(),camera:await current.f.locator('#stage').getAttribute('data-camera-x'),water:await current.pixels('#reboot-water-walk')};
 assert.ok(newA.paints>0&&newA.paints===newB.paints&&newA.camera===newB.camera&&newA.fish!==newB.fish&&newA.water.count>100&&newB.water.count>100&&newA.water.hash!==newB.water.hash&&Number(newB.water.clock)>Number(newA.water.clock),JSON.stringify({newA,newB}));
 console.log('PASS autonomous water after arrival, actual moving raster, no camera paint',newA,newB);
 await screenshot(current.p,'artifacts/reboot-water-after.png');
 const newNight=await detours(current,'after');
 for(const id of Object.keys(oldNight)){
  const a=oldNight[id],z=newNight[id];
  assert.equal(z.master,a.master);assert.match(z.master,/\/day\/master.webp$/);assert.equal(z.soft,'true');assert.equal(z.opacity,.31);assert.match(a.dusk,/brightness\(0.43\).*hue-rotate\(165deg\)/);assert.match(z.dusk,/brightness\(0.64\).*hue-rotate\(48deg\)/);
  assert.ok(z.hue<a.hue*.65&&z.air<a.air*.65&&z.perception<a.perception*.65,JSON.stringify({id,a,z}));
  console.log('PASS local night effects attenuation',id,a,z);
 }
 assert.deepEqual(current.errors,[]);await current.c.close();
 const portrait=await open({width:393,height:851,night:false});
 await portrait.scene('waterfall',true);await portrait.f.locator('#reboot-water-still:not([hidden])').waitFor();const a=await portrait.pixels('#reboot-water-still');await portrait.p.waitForTimeout(2200);const z=await portrait.pixels('#reboot-water-still');
 assert.ok(a.count>100&&z.count>100&&a.hash!==z.hash&&Number(z.clock)>Number(a.clock));
 // Verify the exact current masks on both real masters and each water section.
 const proof=await portrait.frame().evaluate(async()=>{
  const {createRebootWater,rebootWaterAlpha}=await import('../procedural-life/reboot-water.mjs');
  const {projectRiverTexture}=await import('../procedural-life/river-habitats.mjs');
  const results=[];
  function inside(poly,x,y){let v=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)v=!v;}return v}
  for(const light of ['day','night']){
   const image=new Image();image.src='../assets/coastal-walk/waterfall/'+light+'/master.webp';await image.decode();
   const c=document.createElement('canvas');c.width=1536;c.height=870;const g=c.getContext('2d');g.drawImage(image,0,0);const rgb=g.getImageData(0,0,1536,870).data;
   const water=createRebootWater(image,light);water.draw(.15);const first=water.layer.getContext('2d').getImageData(0,0,1536,870).data;water.draw(1.7);const second=water.layer.getContext('2d').getImageData(0,0,1536,870).data;
   const counts={curtain:0,tiers:0,basin:0};let escaped=0;
   for(let i=0;i<1536*870;i++){const k=i*4;if(second[k+3]<=16)continue;const x=i%1536,y=Math.floor(i/1536),patch=water.patches.find(p=>p.polygons.some(poly=>inside(poly,x+.5,y+.5))&&rebootWaterAlpha(p,light,rgb[k],rgb[k+1],rgb[k+2])>0);
    if(!patch){escaped++;continue;}if(Math.abs(first[k]-second[k])+Math.abs(first[k+1]-second[k+1])+Math.abs(first[k+2]-second[k+2])>3)counts[patch.id]++;
   }
   const cv=()=>Object.assign(document.createElement('canvas'),{width:768,height:435});const one=cv(),two=cv();const project=(u,v)=>[u*768,v*435];
   projectRiverTexture(one.getContext('2d'),water.layer,water.patches,project);projectRiverTexture(two.getContext('2d'),water.layer,water.patches,project,{crop:true});
   const aa=one.getContext('2d').getImageData(0,0,768,435).data,bb=two.getContext('2d').getImageData(0,0,768,435).data;let maxDelta=0,totalDelta=0;for(let i=0;i<aa.length;i++){const d=Math.abs(aa[i]-bb[i]);maxDelta=Math.max(maxDelta,d);totalDelta+=d;}
   results.push({light,escaped,changed:counts,maskCounts:water.counts,cropDelta:totalDelta/aa.length,maxDelta});
  }return results;
 });
 for(const q of proof){assert.equal(q.escaped,0);assert.ok(q.cropDelta<.25,'bounded mean texture crop error: '+JSON.stringify(q));for(const n of Object.values(q.changed))assert.ok(n>50,JSON.stringify(q));console.log('PASS art registered flow and basin',q)}
 await screenshot(portrait.p,'artifacts/reboot-water-day-portrait.png');
 await portrait.p.emulateMedia({reducedMotion:'reduce'});await portrait.f.locator('#reboot-water-still[hidden]').waitFor({state:'attached'});await portrait.f.locator('#reboot-water-walk[hidden]').waitFor({state:'attached'});const paused=await portrait.f.locator('#reboot-water-still').getAttribute('data-clock');await portrait.p.waitForTimeout(600);assert.equal(await portrait.f.locator('#reboot-water-still').getAttribute('data-clock'),paused);
 await portrait.p.emulateMedia({reducedMotion:'no-preference'});await portrait.f.locator('#reboot-water-still:not([hidden])').waitFor();
 // Actual route transition, not a debug injection; effect detached outside cascade.
 await portrait.f.locator('#forward-marker').tap();await portrait.f.locator('#world[data-scene=mangrove]').waitFor();await portrait.f.locator('#reboot-water-still[hidden]').waitFor({state:'attached'});await portrait.f.locator('#reboot-water-walk[hidden]').waitFor({state:'attached'});
 // Day unaffected in both real detours.
 for(const id of ['mangrove-inner','sator-hidden']){await portrait.scene(id,true);assert.equal(await portrait.f.locator('#world').getAttribute('data-soft-night'),'false');assert.equal(await portrait.f.locator('[data-aloisia-living]').evaluate(e=>getComputedStyle(e).opacity),'1');}
 assert.deepEqual(portrait.errors,[]);console.log('PASS portrait static water, reduced motion, actual return route, daytime detours unchanged');await portrait.c.close();
}finally{await b.close()}
