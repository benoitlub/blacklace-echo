import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const names = ['max', 'marty', 'ludmila', 'marie-jeanne'];
try {
  for (const [width, height] of [[820,360], [393,851]]) {
    const context = await browser.newContext({viewport:{width,height}, reducedMotion:'reduce',isMobile:true,hasTouch:true,deviceScaleFactor:2});
    const cors={'access-control-allow-origin':'*'};
    let fixturePlace='rotas';
    await context.route('**/api/sherlock/public-feed', route=>route.fulfill({
      json:{world:{hour:16,feuch:0},entries:names.map(actor=>({id:'dock:'+actor,cycle:1,actor,kind:'waited',place:fixturePlace})),residents:names.map(id=>({id,place:fixturePlace,available:true,occupation:null})),dialogues:[],signals:[]},
      headers:cors
    }));
    let slowMarty, releaseMarty;
    await context.route('**/api/sherlock/visitor-dialogue',async route=>{
      const headers={...cors,'access-control-allow-headers':'content-type','access-control-allow-methods':'POST, OPTIONS'};
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
      const {character}=route.request().postDataJSON();
      if(character==='marty'){slowMarty=true;await new Promise(resolve=>{releaseMarty=resolve;});}
      try{await route.fulfill({headers,json:{reply:'Réponse de '+character,source:'scripted'}});}catch(error){if(character!=='marty')throw error;}
    });
    const page = await context.newPage();
    const check = async(panel) => {
      await panel.waitFor();
      const input = panel.getByRole('textbox',{name:'Votre message'});
      await input.waitFor();
      // The async resident feed can resize the row. Read every rectangle in
      // the same layout snapshot instead of mixing pre/post-composer states.
      const {bounds,scene,field,position,horizontal} = await panel.evaluate(panel=>{
        const rect=el=>{const r=el?.getBoundingClientRect();return r&&{y:r.y,height:r.height};};
        let scene=panel.previousElementSibling;
        while(scene&&!scene.classList.contains('bl-inline-scene'))scene=scene.previousElementSibling;
        const nodes=[panel, panel.querySelector('.bl-inline-line'), panel.querySelector('.bl-inline-controls'), panel.querySelector('input[aria-label="Votre message"],textarea[aria-label="Votre message"]'),panel.querySelector('button[aria-label="Envoyer le message"]')].filter(Boolean);
        const horizontal=nodes.map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width};});
        return {bounds:rect(panel),scene:rect(scene),field:rect(nodes[3]),position:getComputedStyle(panel).position,horizontal};
      });
      assert.ok(scene && scene.y+scene.height <= bounds.y+1,'scene and dialogue must not overlap');
      assert.ok(bounds.y >= height * .53, JSON.stringify(bounds));
      assert.ok(height-bounds.y-bounds.height <= 3, JSON.stringify(bounds));
      assert.equal(['absolute','fixed'].includes(position),false,'dialogue is an ordinary layout row');
      assert.ok(horizontal.every(r=>r.left>=-1&&r.right<=width+1&&r.width>0),JSON.stringify(horizontal));
      assert.ok(field && field.y >= bounds.y && field.y+field.height <= bounds.y+bounds.height, 'composer stays in view');
    };
    await page.goto(base+'map?place=rotas');
    const rotas=page.getByRole('region',{name:'Dialogue du lieu'});
    await check(rotas);
    assert.equal(await page.locator('.rv-note').count(),0,'no dialogue overlay is open');
    const choice=rotas.getByRole('combobox',{name:'Avec qui parler'});
    await choice.selectOption('marty');
    await rotas.getByRole('textbox',{name:'Votre message'}).fill('Bonjour');
    await rotas.getByRole('button',{name:'Envoyer le message'}).click();
    await expectSlow();
    async function expectSlow(){for(let i=0;i<30&&!slowMarty;i++)await new Promise(r=>setTimeout(r,25));assert.ok(slowMarty,'Marty request reached the mock');}
    await choice.selectOption('ludmila');
    await rotas.getByRole('textbox',{name:'Votre message'}).fill('Comment vas-tu ?');
    releaseMarty();
    await rotas.getByRole('button',{name:'Envoyer le message'}).click();
    await rotas.getByText('Réponse de ludmila',{exact:true}).waitFor();
    assert.equal(await rotas.getByText('Réponse de marty',{exact:true}).count(),0,'wrong character must never be shown');
    assert.match(await rotas.innerText(),/Réplique écrite/i);
    if(width<560){
      await context.addInitScript(()=>{Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>24;Date.prototype.getHours=()=>14;});
      // Exact entry used on Android, with both shell controls present.
      const embedded=await context.newPage();
      await embedded.goto(base+'island/?qa=1#map%3Fplace%3Drotas');
      const frame=embedded.frameLocator('#scene');
      await frame.locator('.rv-christmas').waitFor();
      await embedded.locator('#enter').tap();
      const p=frame.getByRole('region',{name:'Dialogue du lieu'});
      const send=p.getByRole('button',{name:'Envoyer le message'});
      await send.waitFor();
      const line=p.locator('.bl-inline-line');
      for(const el of [p,line,p.getByRole('textbox',{name:'Votre message'}),send]){
        const b=await el.boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1,'portrait: no horizontal clipping '+JSON.stringify(b));
      }
      const presence=await embedded.locator('#presence-toggle').boundingBox();
      const sendBox=await send.boundingBox();
      assert.ok(presence&&sendBox&&(sendBox.x+sendBox.width<=presence.x+1||sendBox.y+sendBox.height<=presence.y+1),'presence must not cover send');
      assert.equal(await frame.locator('.rv-hotspot.rv-bookshop-door').isVisible(),false);
      const library=frame.getByRole('button',{name:'Librairie de Rotas',exact:true});
      await library.tap();await frame.locator('.rv-bookshop').waitFor();
      await frame.getByRole('button',{name:'← La place',exact:true}).tap();
      await frame.locator('.rv-christmas').waitFor();
      await embedded.close();
      console.log('PASS Rotas embedded portrait: dialogue, send, tree and library');
    }
    fixturePlace='max';
    await page.goto(base+'map?place=max');
    const max=page.getByRole('region',{name:'Dialogue du lieu'});
    await check(max);
    assert.equal(await max.getByRole('textbox').count(),1);
    await max.getByRole('button',{name:'Voir les cocktails'}).click();
    await page.locator('.max-tablet-hotspot[aria-expanded=true]').waitFor();
    await page.goto(base+'coastal-walk/#refuge');
    assert.equal(await page.locator('#enter').count(),0,'coastal refuge opens without a curtain');
    const refuge=page.locator('.bl-inline-refuge');
    await check(refuge);
    await refuge.getByRole('combobox',{name:'Les mixtures de Slobodane'}).selectOption('echo');
    await refuge.getByRole('button',{name:'Goûter : Brume à rebours',exact:true}).click();
    await page.locator('#world[data-slobodane-vision="echo"]').waitFor();
    await page.getByRole('button',{name:'Arrêter la vision'}).click();
    await page.locator('#world:not([data-slobodane-vision])').waitFor();
    console.log(`PASS ${width}×${height}: Rotas, Max et refuge hors décor, destination correcte et réponses isolées`);
    await context.close();
  }
  // Authentic public shell, exact cabin reference layers, both orientations and light phases.
  for(const [width,height] of [[360,820],[820,360]]) {
    for(const phase of ['day','night']){
      const reduced=width<500;
      const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:reduced?'reduce':'no-preference'});
      await context.addInitScript(hour=>{Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>24;Date.prototype.getHours=()=>hour;}, phase==='day'?14:22);
      await context.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-signal',scope:'local'},headers:{'access-control-allow-origin':'*'}}));
      await context.route('**/api/sherlock/public-feed',r=>r.fulfill({json:{residents:[],entries:[]},headers:{'access-control-allow-origin':'*'}}));
      const page=await context.newPage();
      await page.goto(base+'island/?qa=1#'+encodeURIComponent('coastal-walk/?halte=1#refuge'));
      const shell=page.frameLocator('#scene');
      await shell.locator('#world[data-scene="refuge"]').waitFor();
      await page.locator('#enter').tap();
      const garland=shell.locator('.sl-refuge-noel');
      await garland.waitFor();
      const state=await garland.evaluate(svg=>{
        const mid=svg.parentElement.querySelector('[data-layer="middle"]'),a=svg.getBoundingClientRect(),b=mid.getBoundingClientRect();
        const world=svg.parentElement.getBoundingClientRect();
        const visible=[...svg.querySelectorAll('.sl-noel-bulb')].filter(g=>{
          const p=new DOMPoint(0,3).matrixTransform(g.getScreenCTM());
          return p.x>world.left&&p.x<world.right&&p.y>world.top&&p.y<world.bottom;
        }).length;
        return {phase:svg.dataset.phase,registered:Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1&&Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1,pointer:getComputedStyle(svg).pointerEvents,animation:getComputedStyle(svg.querySelector('.sl-noel-bulb')).animationName,visible,natural:mid.naturalWidth===1536&&mid.naturalHeight===870};
      });
      assert.equal(state.phase,phase);
      assert.ok(state.registered&&state.natural&&state.visible>=3&&state.pointer==='none',JSON.stringify(state));
      assert.equal(state.animation,phase==='night'&&!reduced?'sl-noel-glimmer':'none');
      await shell.locator('#back-marker').tap();
      await shell.locator('#world[data-scene="refuge-seuil"][data-forest-ready=true]').waitFor();
      assert.equal(await garland.count(),0,'decorations must not follow to the exterior');
      await shell.locator('#back-marker').tap();
      await shell.locator('#world[data-scene="forest"]').waitFor();
      assert.equal(await garland.count(),0,'decorations must not follow to the forest');
      await context.close();
    }
  }
  const offseason=await browser.newContext({viewport:{width:360,height:820}});
  await offseason.addInitScript(()=>{Date.prototype.getMonth=()=>0;Date.prototype.getDate=()=>7;Date.prototype.getHours=()=>14;});
  const offpage=await offseason.newPage();
  await offpage.goto(base+'coastal-walk/?halte=1#refuge');
  await offpage.locator('#world img[data-layer="middle"]:not([hidden])').waitFor();
  assert.equal(await offpage.locator('.sl-refuge-noel').count(),0);
  await offseason.close();
  console.log('PASS refuge Noël : décor aligné jour/nuit en portrait/paysage, retrait à la sortie et hors saison');
} finally { await browser.close(); }
