import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts',{recursive:true});
const origin=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
const day=new Date('2026-12-26T13:00:00Z'),night=new Date('2026-12-26T21:00:00Z');
try{
  for(const [w,h,first,reverse,reducedMotion] of [[393,851,'night',false,'no-preference'],[844,390,'day',true,'no-preference'],[393,851,'night',true,'reduce'],[844,390,'day',false,'reduce']]){
    const context=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,reducedMotion,timezoneId:'Europe/Paris'});
    await context.addInitScript(()=>sessionStorage.setItem('blacklace-audio','off'));
    // No new backend requests are necessary for the phase.
    await context.route('**/api/**',r=>r.abort());
    const p=await context.newPage();p.setDefaultTimeout(30000);
    const errors=[],requested=new Set();
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('request',r=>{const filename=new URL(r.url()).pathname.split('/').pop();if(/^rotas-(maisons|retour)(-nuit)?\\.(webp|png)$/.test(filename))requested.add(filename);});
    await p.clock.install({time:first==='day'?day:night});
    await p.goto(origin+'rotas-cote/'+(reverse?'?sens=retour':''));
    const stage=p.locator('#promenade'),img=p.locator('#paysage-fixe'),base='rotas-'+(reverse?'retour':'maisons');
    const filename=phase=>base+(phase==='night'?'-nuit.png':'.webp');
    async function verify(phase){
      await p.locator('#promenade[data-master-phase="'+phase+'"]').waitFor();
      await img.evaluate(i=>i.decode());
      assert.equal(await img.getAttribute('src'),filename(phase));
      assert.ok(await img.evaluate(i=>i.naturalWidth>=1536&&Math.abs(i.naturalWidth/i.naturalHeight-1536/870)<.015));
    }
    await verify(first);assert.deepEqual([...requested],[filename(first)],'no other phase loaded on entry');
    let held,canvasBefore;
    if(reducedMotion!=='reduce'){
      await stage.locator('#look').waitFor();
      await stage.locator('#pause').tap();
      await stage.locator('button[aria-label="Reprendre la marche"]').waitFor();
      held=await stage.getAttribute('data-progress');
      canvasBefore=await p.locator('#vista').evaluate(c=>c.toDataURL());
    }else{
      assert.equal(await stage.locator('#pause').isHidden(),true);
    }
    await p.screenshot({path:'artifacts/houses-night-'+w+'x'+h+'-'+first+'-'+(reverse?'return':'out')+'-'+reducedMotion+'.png'});
    const next=first==='day'?'night':'day';
    await p.clock.setSystemTime(next==='day'?day:night);
    await p.clock.fastForward(31000);
    await verify(next);
    assert.deepEqual(new Set(requested),new Set([filename(first),filename(next)]));
    if(reducedMotion!=='reduce'){
      assert.equal(await stage.getAttribute('data-walk'),'paused');
      assert.equal(await stage.getAttribute('data-progress'),held,'phase switch does not restart a paused walk');
      const changed=await p.locator('#vista').evaluate(c=>c.toDataURL());
      assert.notEqual(changed,canvasBefore,'painter texture really changed, not only fallback image');
    }
    await p.screenshot({path:'artifacts/houses-night-'+w+'x'+h+'-'+next+'-'+(reverse?'return':'out')+'-'+reducedMotion+'.png'});
    await p.clock.setSystemTime(first==='day'?day:night);
    await p.clock.fastForward(31000);await verify(first);
    if(reducedMotion!=='reduce'){
      assert.equal(await stage.getAttribute('data-progress'),held);
      await stage.locator('#pause').tap();await stage.locator('button[aria-label="Suspendre la marche"]').waitFor();
    }
    assert.equal(await stage.locator('#sortie').count(),1);
    assert.deepEqual(errors,[]);
    console.log('PASS actual master and live clock transition',w,h,first,reverse,reducedMotion);
    await context.close();
  }
}finally{await b.close();}
