import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts',{recursive:true});
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
const day=new Date('2026-12-26T13:00:00Z'),night=new Date('2026-12-26T21:00:00Z');
try{
 for(const [w,h,first,reverse,reducedMotion] of [[393,851,'night',false,'no-preference'],[844,390,'day',true,'no-preference'],[393,851,'day',false,'reduce'],[844,390,'night',true,'reduce']]){
  const cx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,reducedMotion,timezoneId:'Europe/Paris'});
  await cx.addInitScript(()=>sessionStorage.setItem('blacklace-audio','off'));
  await cx.route('**/api/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:false,entries:[]}}));
  const p=await cx.newPage();p.setDefaultTimeout(30000);
  const errors=[],requested=new Set();p.on('pageerror',err=>errors.push(String(err)));
  p.on('request',r=>{const filename=new URL(r.url()).pathname.split('/').pop();if(/^(master|back|middle|near)(-nuit)?\.webp$|^water-mask\.webp$/.test(filename))requested.add(filename);});
  await p.clock.install({time:first==='day'?day:night});
  await p.goto(base+'rotas-cote/overlook.html'+(reverse?'?sens=retour':''));
  const root=p.locator('#overlook');
  const animated=reducedMotion!=='reduce',names=animated?['master','back','middle','near']:['master'];
  const file=(name,phase)=>name+(phase==='night'?'-nuit':'')+'.webp';
  const expected=phase=>new Set([...names.map(name=>file(name,phase)),...(animated?['water-mask.webp']:[])]);
  async function verify(phase){
    await p.locator('#overlook[data-master-phase="'+phase+'"]').waitFor();
    await p.locator('#overlook[data-depth="'+animated+'"]').waitFor();
    for(const name of names){
      const im=p.locator('#'+name);
      assert.equal(await im.getAttribute('src'),'bay/'+file(name,phase));
      await im.evaluate(el=>el.decode());
      assert.equal(await im.evaluate(el=>el.naturalWidth),2304);
      assert.equal(await im.evaluate(el=>el.naturalHeight),1296);
    }
    if(animated)await p.locator('#overlook[data-weather-phase="'+phase+'"] #bay-weather[data-weather-ready=true]').waitFor();
    else{
      assert.equal(await p.locator('#still').isHidden(),true);
      for(const name of ['back','middle','near'])assert.equal(await p.locator('#'+name).getAttribute('src'),null);
    }
  }
  await verify(first);assert.deepEqual(requested,expected(first),'only selected phase masters are requested on entry');
  let pose;
  if(animated){
    const cdp=await cx.newCDPSession(p);
    const x=Math.round(w*.43),y=Math.round(h*.50);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+118,y:y+112}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const camera=()=>root.evaluate(el=>['far','mid','near'].map(k=>parseFloat(el.style.getPropertyValue('--'+k+'-x'))));
    pose=await camera();assert.ok(pose[2]<pose[1]&&pose[1]<pose[0]&&pose[0]<0);
    // Compare actual pixels in the independently masked sky and seawater;
    // buildings, hillside and wall still receive no weather pixels.
    const sample=()=>p.locator('#bay-weather').evaluate(c=>{
      const {data}=c.getContext('2d').getImageData(0,0,c.width,c.height);
      const zone=(x0,y0,x1,y1)=>{const a=[];for(let y=Math.round(y0*c.height);y<y1*c.height;y+=4)for(let x=Math.round(x0*c.width);x<x1*c.width;x+=4){const i=(y*c.width+x)*4;a.push(data[i],data[i+1],data[i+2],data[i+3]);}return a;};
      return {sky:zone(.69,.055,.94,.18),sea:zone(.53,.44,.88,.65),built:zone(.02,.1,.13,.61),hill:zone(.53,.245,.68,.33),wall:zone(.44,.9,.72,.97),travel:+c.dataset.cloudTravel,wave:+c.dataset.waveTravel,fronts:+c.dataset.waveFronts};
    });
    const checkWeather=async()=>{
      await p.clock.runFor(500);const a=await sample();await p.clock.runFor(3600);const z=await sample();
      const changed=(a,b)=>{let n=0,total=0;for(let i=0;i<a.length;i+=4){if(Math.min(a[i+3],b[i+3])<175)continue;total++;if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)n++;}return total?n/total:0;};
      const sky=changed(a.sky,z.sky),sea=changed(a.sea,z.sea);console.log('Real weather pixels',first,w,h,'sky',sky,'sea',sea);
      assert.ok(sky>.025&&sea>.035,'actual sky and sea pixels advance');
      assert.ok(z.travel-a.travel>1&&z.wave-a.wave>1&&z.fronts>=3);
      for(const q of [a,z])for(const zone of ['built','hill','wall'])assert.ok(q[zone].every((v,i)=>i%4!==3||v<=8),'weather remains off '+zone);
    };
    await checkWeather();
    assert.deepEqual(await camera(),pose);
    await p.screenshot({path:'artifacts/overlook-night-'+w+'x'+h+'-'+first+'-'+reducedMotion+'.png'});
    await p.locator('#still').click();await p.locator('#still[aria-pressed=true]').waitFor();
    const next=first==='day'?'night':'day';
    await p.clock.setSystemTime(next==='day'?day:night);await p.clock.fastForward(31000);await verify(next);
    assert.deepEqual(requested,new Set([...expected(first),...expected(next)]));
    assert.equal(await root.getAttribute('data-paused'),'true');assert.equal(await p.locator('#still').getAttribute('aria-pressed'),'true');
    await p.locator('#still').click();await p.locator('#still[aria-pressed=false]').waitFor();
    assert.deepEqual(await camera(),pose,'phase switch keeps free gaze');
    await checkWeather();
    await p.screenshot({path:'artifacts/overlook-night-'+w+'x'+h+'-'+next+'-'+reducedMotion+'.png'});
    await cdp.detach();
  }else{
    await p.screenshot({path:'artifacts/overlook-night-'+w+'x'+h+'-'+first+'-'+reducedMotion+'.png'});
    const next=first==='day'?'night':'day';
    await p.clock.setSystemTime(next==='day'?day:night);await p.clock.fastForward(31000);await verify(next);
    assert.deepEqual(requested,new Set([...expected(first),...expected(next)]),'reduce never loads hidden layers');
    await p.screenshot({path:'artifacts/overlook-night-'+w+'x'+h+'-'+next+'-'+reducedMotion+'.png'});
  }
  assert.equal(await p.locator('#exit-link').getAttribute('href'),reverse?'./?sens=retour&segment=maisons':'../coastal-walk/#coast');
  assert.deepEqual(errors,[]);
  console.log('PASS real layered phase, motion, links',w,h,first,reverse,reducedMotion);
  await cx.close();
 }
}finally{await b.close();}
