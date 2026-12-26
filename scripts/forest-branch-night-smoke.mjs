import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const b = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined, headless:true,args:['--no-sandbox','--disable-webgl']});
await mkdir('artifacts',{recursive:true});
try {
  for (const [label,viewport] of [['portrait',{width:390,height:844}],['paysage',{width:844,height:390}]]) {
    const c=await b.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
    await c.addInitScript(()=>{Date.prototype.getHours=()=>sessionStorage.getItem('forest-night-phase')==='night'?22:14;localStorage.setItem('blacklace-audio','off');});
    await c.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal'}}));
    await c.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
    const p=await c.newPage(), errors=[], wrong=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('request',r=>{if(r.url().includes('/petit-port-rotas/provisoire/quai-nuit.webp'))wrong.push(r.url())});
    for(const phase of ['day','night']){
      const route=base+'coastal-walk/?halte=1';
      await p.goto(route+'#mangrove');
      await p.evaluate(phase=>sessionStorage.setItem('forest-night-phase',phase),phase);
      await p.reload();
      async function check(id,asset=id,walk=false){
        await p.locator('#world[data-scene="'+id+'"]').waitFor();
        const far=p.locator('#world>.layer[data-layer=far][src$="/'+asset+'/'+phase+'/master.webp"]:not([hidden])');
        await far.waitFor();
        const v=await far.evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight,getComputedStyle(img).filter]});
        assert.deepEqual(v.slice(0,2),[1536,870]);
        assert.equal(await p.locator('#notice').isHidden(),true);
        if(phase==='night')for(const [,level] of v[2].matchAll(/brightness\\(([\\d.]+)\\)/g))assert.ok(Number(level)>=.98,JSON.stringify(v));
        if(walk){
          await p.locator('#stage[data-walk-leg="'+asset+'"][data-walk=walking]').waitFor();
          await p.locator('#walk-surface.visible').waitFor();
          assert.equal(await p.locator('#walk-surface.dusk').count(),0);
          await p.locator('#walk-pause').tap();
        }
      }
      await p.locator('#world[data-scene=mangrove]').waitFor();
      await p.locator('#branch-marker').tap();
      await check('mangrove-inner','mangrove-inner',true);
      await p.screenshot({path:'artifacts/branches-'+phase+'-'+label+'-mangrove.png'});
      await p.locator('#forward-marker').tap();
      await check('sator-hidden','sator-hidden',true);
      await p.screenshot({path:'artifacts/branches-'+phase+'-'+label+'-sator.png'});
      await p.locator('#back-marker').tap();
      await check('mangrove-inner','mangrove-inner',true);
      await p.locator('#back-marker').tap();
      await p.locator('#world[data-scene=mangrove]').waitFor();
      await p.goto(route+'#mushroom-garden');
      await p.locator('#world[data-scene=mushroom-garden]').waitFor();
      await p.locator('#forward-marker').tap();
      await check('lantern-path','lantern-return',true);
      assert.equal(await p.locator('#stage').getAttribute('data-orientation'),'port');
      assert.equal(await p.locator('#forward-marker').getAttribute('href'),'../port/');
      assert.match(await p.locator('#branch-marker').getAttribute('href'),/scene=quai/);
      await p.screenshot({path:'artifacts/branches-'+phase+'-'+label+'-lantern-return.png'});
      await p.locator('#back-marker').tap();
      await p.locator('#stage[data-orientation=escalier]').waitFor();
      assert.equal(await p.locator('#back-marker').getAttribute('href'),'#lantern-return');
      const scene=await p.evaluate(async phase=>{
        const m=await import('../balade/paysage.js?v=forest-night-1');
        const i=m.paths.findIndex(s=>s.id==='lantern-return'), s=await m.getScene(i,phase);
        return {url:s.image.src,w:s.image.naturalWidth,h:s.image.naturalHeight,keys:s.keys,normal:m.paths[i].keys};
      },phase);
      assert.ok(scene.url.endsWith('/lantern-return/'+phase+'/master.webp'));
      assert.deepEqual([scene.w,scene.h],[1536,870]);
      assert.deepEqual(scene.keys,scene.normal,'dedicated return view has its own real camera path');
      console.log('PASS',phase,label,'mangrove → under roots → second circle ↔ return navigation, true lantern return both loaders, no dusk filter');
    }
    assert.deepEqual(wrong,[]);
    assert.deepEqual(errors,[]);
    await c.close();
  }
} finally { await b.close(); }
