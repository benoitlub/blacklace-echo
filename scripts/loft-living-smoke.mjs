import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const fixedTime=night=>new Date(night?'2026-12-25T21:00:00Z':'2026-12-25T13:00:00Z');
async function assertMaster(loft,id,night){
 await loft.locator('body[data-loft-stage='+id+'][data-loft-master='+(night?'night':'day')+']').waitFor();
 const master=loft.locator('#decor');await master.evaluate(img=>img.decode());
 assert.ok((await master.getAttribute('src')).endsWith('/'+id+(night?'-nuit':'')+'.webp'));
 assert.equal(await master.evaluate(img=>img.naturalWidth),1672);assert.equal(await master.evaluate(img=>img.naturalHeight),941);
 assert.equal(await master.evaluate(img=>getComputedStyle(img).filter),'none');
 return master;
}
async function test(width,height,night,reducedMotion='no-preference',resident=true){
 // A visitor's timezone must not move the island's day/night clock.
 const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion,timezoneId:'America/New_York'});
 try{
  await context.addInitScript(({night})=>{window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL='/test-feed';Date.prototype.getHours=()=>night?22:14;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>25;sessionStorage.setItem('blacklace-audio','off');},{night});
  await context.route('https://blacklace-sherlock.benoitlubert.workers.dev/**',r=>r.abort());
  await context.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-reboot',night}}));
  await context.route('**/test-feed',r=>r.fulfill({json:{world:{cycle:112},residents:[{id:'natasha',place:'rotas',scene:resident?'natasha-loft':'rotas',occupation:resident?'studio-session':'chat',available:true}],sceneProps:(resident?['natasha','marty']:['marty']).map(recipient=>({scene:'natasha-loft',kind:'frunch-letter',recipient}))}}));
  const page=await context.newPage();await page.clock.setFixedTime(fixedTime(night));const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.goto(base+'island/?qa=1#petit-port-rotas%2F%3Fscene%3Dquai');
  const loft=page.frameLocator('#scene');
  await loft.locator('button[data-target="loft"]').waitFor();await page.locator('#enter').tap();
  await loft.locator('button[data-target="loft"]').press('Enter');
  await assertMaster(loft,'approche',night);
  if(process.env.LOFT_SHOTS)await page.screenshot({path:process.env.LOFT_SHOTS+'/loft-'+width+'x'+height+'-'+(night?'night':'day')+'-approche-'+reducedMotion+'.png'});
  await loft.locator('#forward').tap();
  if(reducedMotion!=='reduce'){
   await loft.locator('body[data-loft-walking=true][data-loft-master='+(night?'night':'day')+']').waitFor();
   await loft.locator('#pause-walk').tap();
   await loft.locator('#pause-walk[aria-label="Reprendre la marche"]').waitFor();
   if(process.env.LOFT_SHOTS)await page.screenshot({path:process.env.LOFT_SHOTS+'/loft-'+width+'x'+height+'-'+(night?'night':'day')+'-approche-pause.png'});
   await loft.locator('#pause-walk').tap();
  }
  await assertMaster(loft,'seuil',night);
  if(process.env.LOFT_SHOTS)await page.screenshot({path:process.env.LOFT_SHOTS+'/loft-'+width+'x'+height+'-'+(night?'night':'day')+'-seuil-'+reducedMotion+'.png'});
  await loft.locator('#forward').tap();await loft.locator('body[data-loft-stage=interieur]').waitFor({timeout:20000});
  const figure=loft.locator('#figure');
  await loft.locator('body[data-loft-master='+ (night?'night':'day') +']').waitFor();
  const master=loft.locator('#decor');await master.evaluate(img=>img.decode());
  assert.match(await master.getAttribute('src'),night?/interieur-nuit\.webp$/:/interieur\.webp$/);
  assert.equal(await master.evaluate(img=>img.naturalWidth),1672);assert.equal(await master.evaluate(img=>img.naturalHeight),941);
  if(!night)assert.ok(!requests.some(r=>/\/(approche|seuil|interieur)-nuit\.webp$/.test(r)),'all night masters must load lazily');
  else assert.ok(!requests.some(r=>/\/loft-natasha\/assets\/(approche|seuil|interieur)\.webp$/.test(r)),'night visit should not fetch day masters');
  if(resident){await loft.locator('#figure[src$="lit-ses-notes.png"]').waitFor();}else{await loft.locator('#loft[data-presence=around]').waitFor();assert.equal(await figure.isHidden(),true);}
  const letter=loft.locator('#loft-letter');
  await letter.waitFor({state:'visible'});
  const envelope=await letter.evaluate(canvas=>{
    const pix=canvas.getContext('2d').getImageData(0,0,1672,941).data;
    let count=0,x0=1672,y0=941,x1=0,y1=0;
    for(let i=3;i<pix.length;i+=4)if(pix[i]){const n=(i-3)/4,x=n%1672,y=Math.floor(n/1672);count++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
    const css=getComputedStyle(canvas);
    return {count,box:[x0,y0,x1,y1],fit:css.objectFit,position:css.objectPosition,masterPosition:getComputedStyle(document.querySelector('#decor')).objectPosition,events:css.pointerEvents};
  });
  assert.ok(envelope.count>300&&envelope.box[0]>=600&&envelope.box[1]>=575&&envelope.box[2]<740&&envelope.box[3]<630,JSON.stringify(envelope));
  assert.equal(envelope.fit,'cover');assert.equal(envelope.position,envelope.masterPosition);assert.equal(envelope.events,'none');
  assert.match(await loft.locator('[data-loft-letter-note]').textContent(),/Marty/);
  if(!resident)assert.equal(await figure.isHidden(),true);
  console.log('Physical letter crop',width,height,reducedMotion,JSON.stringify(envelope));
  const surface=loft.locator('#loft-living');const status=loft.locator('#loft');
  if(reducedMotion==='reduce'){
   assert.equal(await surface.isHidden(),true);assert.equal(await surface.getAttribute('data-ready'),null);assert.equal(await loft.locator('#loft-look').isHidden(),true);
  }else{
   await loft.locator('#loft-living[data-ready=true]').waitFor();await loft.locator('#loft-living[data-frame=living]').waitFor();
   const look=loft.getByRole('button',{name:'Regarder la baie ↗'});await look.tap();
   assert.equal(await loft.locator('#loft-look').getAttribute('aria-pressed'),'true');
   assert.equal(await loft.locator('#loft-living').getAttribute('data-window-visible'),'true');
   assert.ok(parseFloat(await loft.locator('#decor').evaluate(el=>getComputedStyle(el).objectPosition))>65);
   if(process.env.LOFT_SHOTS)await page.screenshot({path:process.env.LOFT_SHOTS+'/loft-'+width+'x'+height+'-'+(night?'night':'day')+'-baie.png'});
   const info=await surface.evaluate(async c=>{
    const g=c.getContext('2d');const sample=()=>g.getImageData(950,155,300,185).data,water=()=>g.getImageData(1275,380,70,70).data;
    const a=sample(),wa=water(),time0=[+c.dataset.cloudClock,+c.dataset.waveClock];
    const deadline=performance.now()+8000;
    while((+c.dataset.cloudClock<time0[0]+1.2||+c.dataset.waveClock<time0[1]+.7)&&performance.now()<deadline)await new Promise(r=>setTimeout(r,120));
    const b=sample(),wb=water(),time1=[+c.dataset.cloudClock,+c.dataset.waveClock];
    const diff=(a,b)=>{let changes=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>2)changes++;return changes;};
    const changes=diff(a,b),seaChanges=diff(wa,wb);
    const mod=await import(new URL('loft-living.js?v=night-6',location.href));
    const detached=document.createElement('canvas'),m=mod.createLoftLiving(detached,document.querySelector('#decor'),{nightMaster:c.dataset.master==='night'});m.draw(0,{animate:false});
    const p=detached.getContext('2d').getImageData(0,0,1672,941).data;
    let nonzero=0;for(let i=3;i<p.length;i+=4)if(p[i])nonzero++;
    m.draw(16,{x:.9,y:.3,animate:false});
    const d=detached.getContext('2d');const safe=[[1075,270],[1262,310],[1137,352],[813,540],[747,610],[90,200]].map(([x,y])=>d.getImageData(x,y,1,1).data[3]);
    const depth=detached.dataset.depth.split(',').map(Number);
    const offscreen={left:0,top:0,right:400,bottom:941};
    m.draw(100,{animate:true,viewport:offscreen});const before=[detached.dataset.waveClock,detached.dataset.cloudClock];
    m.draw(200,{animate:true,viewport:offscreen});const after=[detached.dataset.waveClock,detached.dataset.cloudClock];
    const offscreenProof={visible:detached.dataset.windowVisible,before,after};
    const crops=['#decor','#loft-living','#figure','#loft-christmas','#loft-letter'].map(q=>getComputedStyle(document.querySelector(q)).objectPosition);
    return {changes,seaChanges,time0,time1,nonzero,safe,depth,crops,offscreenProof,night:c.dataset.night,master:c.dataset.master,maskInset:c.dataset.maskInset,maskPixels:c.dataset.maskPixels.split(',').map(Number)};
   });
   assert.ok(info.maskPixels.every(v=>v>1000));assert.ok(info.changes>50&&info.seaChanges>30&&info.time1.every((v,i)=>v>info.time0[i]),JSON.stringify(info));assert.equal(info.nonzero,0);assert.deepEqual(info.safe,[0,0,0,0,0,0]);assert.equal(info.offscreenProof.visible,'false');assert.deepEqual(info.offscreenProof.before,info.offscreenProof.after);assert.ok(Math.abs(info.depth[1])>=20&&Math.abs(info.depth[2]-info.depth[0])>=17);assert.ok(info.depth[0]<0&&info.depth[2]<info.depth[1]&&info.depth[1]<info.depth[0]);
   assert.equal(info.night,String(night));assert.equal(info.master,night?'night':'day');assert.equal(info.maskInset,night?'6':'0');assert.ok(info.crops.every(p=>p===info.crops[0]));
   const box=await surface.boundingBox();const x=box.x+box.width*.50,y=box.y+box.height*.40;
   const touch=await context.newCDPSession(page);
   for(const [type,xy] of [['touchStart',[x,y]],['touchMove',[x-45,y+10]],['touchMove',[x-100,y+22]],['touchEnd',null]]){
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:xy?[{x:xy[0],y:xy[1]}]:[]});
   }
   await page.waitForTimeout(100);
   const looked=await surface.evaluate(c=>({depth:c.dataset.depth.split(',').map(Number),crops:['#decor','#loft-living','#figure','#loft-christmas','#loft-letter'].map(q=>getComputedStyle(document.querySelector(q)).objectPosition)}));
   assert.ok(looked.depth[0]<0,JSON.stringify(looked));assert.ok(looked.crops.every(p=>p===looked.crops[0]));
   await loft.getByRole('button',{name:'↙ Revenir au bureau'}).tap();assert.equal(await loft.locator('#loft-look').getAttribute('aria-pressed'),'false');assert.equal(await loft.locator('#decor').evaluate(el=>getComputedStyle(el).objectPosition),'45% 50%');assert.equal(await letter.isVisible(),true);
   if(resident){await loft.locator('[data-loft-topic=news]').tap();await loft.locator('#figure[src$="accueille.png"]').waitFor();await loft.locator('#conversation').getByRole('button',{name:'Répondre',exact:true}).tap();await loft.locator('[data-loft-topic=studio]').tap();await loft.locator('#figure[src$="au-micro.png"]').waitFor();}
   console.log('Registered layers',width,height,night,JSON.stringify(info),JSON.stringify(looked));
  }
  if(process.env.LOFT_SHOTS)await page.screenshot({path:process.env.LOFT_SHOTS+'/loft-'+width+'x'+height+'-'+(night?'night':'day')+'-'+reducedMotion+'.png'});
  // Simulate dusk/dawn while already inside without remounting presence or moving the letter.
  if(!night&&width===390&&resident&&reducedMotion==='no-preference'){
    const poseBefore=await figure.getAttribute('src');
    await page.clock.setFixedTime(fixedTime(true));await loft.locator('body').evaluate(()=>window.dispatchEvent(new Event('pageshow')));
    await loft.locator('body[data-loft-master=night]').waitFor();await loft.locator('#loft-living[data-master=night]').waitFor();
    assert.equal(await figure.getAttribute('src'),poseBefore);assert.equal(await letter.isVisible(),true);assert.equal(await master.evaluate(img=>getComputedStyle(img).objectPosition),'45% 50%');
    await page.clock.setFixedTime(fixedTime(false));await loft.locator('body').evaluate(()=>window.dispatchEvent(new Event('pageshow')));
    await loft.locator('body[data-loft-master=day]').waitFor();await loft.locator('#loft-living[data-master=day]').waitFor();
    assert.equal(await figure.getAttribute('src'),poseBefore);assert.equal(await letter.isVisible(),true);
    console.log('Real local dusk/dawn switching without remounting pose and letters: PASS');
  }

  // The return changes heading at a stop and walks forward across independent real images.
  assert.equal(await loft.locator('#back').getAttribute('href'),'#retour-interieur');
  await loft.locator('#back').tap();await assertMaster(loft,'retour-interieur',night);
  assert.equal(await surface.getAttribute('data-ready'),null);assert.equal(await letter.isHidden(),true);
  assert.equal(await loft.getByRole('button',{name:'Examiner le courrier Frunch Drinks'}).isHidden(),true);
  for(const [id,dest] of [['retour-interieur','retour-seuil'],['retour-seuil','port']]){
    assert.equal(await loft.locator('body').getAttribute('data-loft-heading'),'quai');
    assert.equal(await loft.locator('#back').getAttribute('href'),id==='retour-interieur'?'#interieur':id==='retour-seuil'?'#seuil':'#approche');
    if(process.env.LOFT_SHOTS)await page.screenshot({path:process.env.LOFT_SHOTS+'/loft-'+width+'x'+height+'-'+(night?'night':'day')+'-'+id+'-'+reducedMotion+'.png'});
    await loft.locator('#forward').tap();
    if(reducedMotion!=='reduce'){
      const moving=loft.locator('body[data-loft-walking=true][data-loft-frame=true]');await moving.waitFor();
      let f0=Number(await moving.getAttribute('data-loft-travel'));
      const deadline=Date.now()+10000;
      let f1=f0;while(f1<=f0+.03&&Date.now()<deadline){
         await page.waitForTimeout(100);f1=Number(await moving.getAttribute('data-loft-travel'));
      }
      assert.ok(f0>=0&&f1>f0,'forward progress on '+id+': '+f0+' -> '+f1);
      if(id==='retour-seuil'){
        await loft.locator('#pause-walk').tap();await loft.locator('#pause-walk[aria-label="Reprendre la marche"]').waitFor();
        const paused=await moving.getAttribute('data-loft-travel');await page.waitForTimeout(180);assert.equal(await moving.getAttribute('data-loft-travel'),paused);
        if(process.env.LOFT_SHOTS)await page.screenshot({path:process.env.LOFT_SHOTS+'/loft-'+width+'x'+height+'-'+(night?'night':'day')+'-descending-pause.png'});
        await loft.locator('#pause-walk').tap();
      }
    }
    if(dest!=='port')await assertMaster(loft,dest,night);
  }
  if(reducedMotion!=='reduce'){
    await loft.locator('body[data-loft-stage=retour-quai][data-loft-walking=true][data-loft-frame=true]').waitFor({timeout:30000});
    assert.equal(await loft.locator('#forward').isHidden(),true);
    await assertMaster(loft,'retour-quai',night);
    if(process.env.LOFT_SHOTS)await page.screenshot({path:process.env.LOFT_SHOTS+'/loft-'+width+'x'+height+'-'+(night?'night':'day')+'-automatic-return-quai.png'});
    await loft.locator('#scene[data-place=retour][data-walk=walking]').waitFor({timeout:30000});
    assert.match(await loft.locator('#decor').getAttribute('src'),night?/retour-nuit\.webp$/:/retour-jour\.webp$/);
  }
  await loft.locator('#scene[data-place=quai][data-walk=idle]').waitFor({timeout:30000});
  const portMaster=loft.locator('#decor');await portMaster.evaluate(img=>img.decode());
  assert.match(await portMaster.getAttribute('src'),night?/quai-nuit\.webp$/:/quai-jour\.webp$/);
  const returns=requests.filter(r=>/\/loft-natasha\/assets\/retour-(interieur|seuil|quai)(-nuit)?\.webp$/.test(r));
  assert.equal(new Set(returns.map(r=>r.split('/').pop())).size,reducedMotion==='reduce'?2:3);
  assert.ok(returns.every(r=>r.endsWith(night?'-nuit.webp':'.webp')&&(night||!r.endsWith('-nuit.webp'))),'return masters are phase-local and lazy');
  assert.deepEqual(errors,[]);console.log('Loft journey: actual forward R0 -> R1 -> R2 -> port retour -> quai',width,height,night,reducedMotion,resident);
 }finally{await context.close();}
}
async function exteriorClockTest(){
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,timezoneId:'America/New_York'});
 try{
  await context.route('https://blacklace-sherlock.benoitlubert.workers.dev/**',r=>r.abort());
  await context.addInitScript(()=>sessionStorage.setItem('blacklace-audio','off'));
  const page=await context.newPage();await page.clock.setFixedTime(fixedTime(false));
  await page.goto(base+'loft-natasha/');await assertMaster(page,'approche',false);
  await page.clock.setFixedTime(new Date('2026-12-25T18:00:00Z')); // 19:00 Paris
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));await assertMaster(page,'approche',true);
  await page.locator('#forward').tap();await page.waitForFunction(()=>document.querySelector('#steps').value>.07);
  await page.locator('#pause-walk').tap();await page.locator('#pause-walk[aria-label="Reprendre la marche"]').waitFor();
  const before=await page.locator('#steps').evaluate(p=>p.value);
  await page.clock.setFixedTime(new Date('2026-12-26T06:00:00Z')); // 07:00 Paris
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
  await page.locator('body[data-loft-master=day][data-loft-walking=true]').waitFor();
  assert.equal(await page.locator('#steps').evaluate(p=>p.value),before);
  await page.locator('#pause-walk').tap();await assertMaster(page,'seuil',false);
  await page.clock.setFixedTime(fixedTime(true));await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));await assertMaster(page,'seuil',true);
  await page.locator('#back').tap();await assertMaster(page,'retour-seuil',true);
  await page.locator('#forward').tap();await page.waitForFunction(()=>document.querySelector('#steps').value>.07);
  await page.locator('#pause-walk').tap();await page.locator('#pause-walk[aria-label="Reprendre la marche"]').waitFor();
  const returnBefore=await page.locator('#steps').evaluate(p=>p.value);
  const travelBefore=await page.locator('body').getAttribute('data-loft-travel');
  await page.clock.setFixedTime(new Date('2026-12-26T06:00:00Z'));
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
  await page.locator('body[data-loft-master=day][data-loft-walking=true]').waitFor();
  assert.equal(await page.locator('#steps').evaluate(p=>p.value),returnBefore);
  assert.equal(await page.locator('body').getAttribute('data-loft-travel'),travelBefore);
  await page.locator('#pause-walk').tap();await assertMaster(page,'retour-quai',false);
  await page.locator('body[data-loft-stage=retour-quai][data-loft-walking=true][data-loft-frame=true]').waitFor();
  await page.locator('#scene[data-place=quai][data-walk=idle]').waitFor({timeout:45000});
  assert.match(await page.locator('#decor').getAttribute('src'),/quai-jour\.webp$/);
  console.log('Paris clock 19:00/07:00 switches incoming and outgoing stairs during paused motion with unchanged progress: PASS');
 }finally{await context.close();}
}
try{await exteriorClockTest();await test(390,844,false);await test(844,390,false);await test(390,844,true);await test(844,390,true,'no-preference',false);await test(390,844,true,'reduce');}finally{await browser.close();}
