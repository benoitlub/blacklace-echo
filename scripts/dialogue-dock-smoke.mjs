import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const names = ['max', 'marty', 'ludmila', 'marie-jeanne'];
try {
  for (const [width, height] of [[820,360], [393,851], [360,500]]) {
    const context = await browser.newContext({viewport:{width,height}, reducedMotion:'reduce',isMobile:true,hasTouch:true,deviceScaleFactor:2});
    const cors={'access-control-allow-origin':'*'};
    let fixturePlace='rotas',requests=0;
    await context.route('**/api/sherlock/public-feed', route=>route.fulfill({
      json:{world:{hour:16,feuch:0},entries:names.map(actor=>({id:'dock:'+actor,cycle:1,actor,kind:'waited',place:fixturePlace})),residents:names.map(id=>({id,place:fixturePlace,available:true,occupation:null})),dialogues:[],signals:[]},
      headers:cors
    }));
    await context.route('**/api/sherlock/visitor-dialogue',route=>{requests++;return route.abort()});
    const page = await context.newPage();
    const check = async(panel) => {
      await panel.waitFor();
      const choices=panel.locator('.bl-two-options button');await choices.first().waitFor();
      assert.equal(await choices.count(),2);assert.equal(await panel.getByRole('textbox').count(),0);
      const {bounds,scene,container,position,background,pointer,rects} = await panel.evaluate(panel=>{
        const rect=el=>{const r=el?.getBoundingClientRect();return r&&{x:r.x,y:r.y,width:r.width,height:r.height};};
        let scene=panel.previousElementSibling;
        while(scene&&!scene.classList.contains('bl-inline-scene'))scene=scene.previousElementSibling;
        return {bounds:rect(panel),scene:rect(scene),container:rect(panel.parentElement),position:getComputedStyle(panel).position,background:getComputedStyle(panel).backgroundColor,pointer:getComputedStyle(panel).pointerEvents,rects:[...panel.querySelectorAll('.bl-two-options button')].map(rect)};
      });
      assert.ok(scene&&container&&scene.height>=container.height-2,'the image occupies the entire scene '+JSON.stringify({scene,container}));
      assert.ok(bounds.y>=scene.y && bounds.y+bounds.height<=scene.y+scene.height+1,'dialogue floats inside scene');
      assert.ok(bounds.height<=height*(width>height?.59:.43)+2,'no large dialogue row '+JSON.stringify(bounds));
      assert.ok(bounds.width<=Math.min(width-45,440),'compact overlay '+JSON.stringify(bounds));
      assert.equal(position,'absolute');assert.ok(background==='rgba(0, 0, 0, 0)'||background==='transparent',background);assert.equal(pointer,'none');
      assert.ok(rects.every(r=>r.x>=-1&&r.x+r.width<=width+1&&r.width>=44&&r.height>=44&&r.y>=bounds.y-1&&r.y+r.height<=bounds.y+bounds.height+2),JSON.stringify(rects));
    };
    await page.goto(base+'map?place=rotas');
    const rotas=page.getByRole('region',{name:'Dialogue du lieu'});
    await check(rotas);
    const waypoint=page.locator('.rv-hotspot.rv-waypoint:not(.rv-bookshop-door)').first();
    const mark=await waypoint.evaluate(e=>{const a=e.querySelector('span'),b=e.querySelector('strong'),r=a.getBoundingClientRect();return {width:r.width,height:r.height,unrotated:parseFloat(getComputedStyle(a).width),radius:getComputedStyle(a).borderRadius,background:getComputedStyle(e).backgroundColor,label:getComputedStyle(b).backgroundColor,opacity:getComputedStyle(b).opacity,tap:e.getBoundingClientRect().height};});
    assert.ok(mark.unrotated===6&&mark.width<=Math.ceil(Math.sqrt(2)*6)&&mark.height<=Math.ceil(Math.sqrt(2)*6)&&parseFloat(mark.radius)<=1&&mark.tap>=44,'no round waypoint button '+JSON.stringify(mark));
    assert.equal(mark.background,'rgba(0, 0, 0, 0)');assert.equal(mark.label,'rgba(0, 0, 0, 0)');assert.equal(mark.opacity,'1');
    await page.screenshot({path:`artifacts/rotas-dialogue-overlay-${width}x${height}.png`});
    assert.equal(await page.locator('.rv-note').count(),0);
    const choice=rotas.getByRole('combobox',{name:'Avec qui parler'});
    await choice.selectOption('marty');
    await rotas.getByRole('button',{name:'Où vas-tu livrer ?'}).tap();
    await rotas.getByText(/Le plus long, ce n’est pas le chemin/).waitFor();
    await choice.selectOption('ludmila');
    await rotas.getByRole('button',{name:'Parle-moi du Miracle.'}).tap();
    await rotas.getByText(/Le Miracle devra garder un peu de mystère/).waitFor();
    assert.equal(await rotas.getByText(/Le plus long, ce n’est pas le chemin/).count(),0);
    assert.equal(requests,0);
    // Regression from Benoît's Android screenshot: an observation must never
    // have a dialogue overlay obscuring its actionable carnet or close button.
    await page.locator('.rv-paths summary').tap();
    await page.locator('.rv-paths nav').getByRole('button',{name:'Marché',exact:true}).tap();
    await page.locator('.rotas-visit[data-scene="market"]').waitFor();
    await choice.selectOption('marie-jeanne');
    const marketNote=page.getByRole('complementary',{name:'Détail du lieu'});
    await page.getByRole('button',{name:'Observer les étals',exact:true}).tap();
    await marketNote.waitFor();
    const conversation=page.locator('.rotas-visit > .bl-inline-conversation:not(.bl-inline-tea)');
    assert.equal(await conversation.count(),1,'conversation remains mounted behind observation');
    assert.equal(await conversation.evaluate(e=>getComputedStyle(e).display),'none','no dialogue overlay above observation');
    assert.equal(await rotas.isVisible(),false);
    const carnet=marketNote.getByRole('button',{name:'Dessiner les étals',exact:true});
    const drawing=marketNote.locator('svg[data-find-kind="market"]');
    assert.equal(await drawing.getAttribute('data-revealed'),'false','unfinished field sketch');
    await carnet.tap();
    assert.equal(await drawing.getAttribute('data-revealed'),'true','actual visual state changes when recording');
    assert.equal(await page.evaluate(()=>localStorage.getItem('blacklace:rotas-find:market')),'1');
    await marketNote.getByRole('button',{name:'Croquis consigné ✓',exact:true}).waitFor();
    assert.equal(await marketNote.getByRole('button',{name:'Croquis consigné ✓',exact:true}).isEnabled(),false);
    await page.screenshot({path:`artifacts/rotas-market-carnet-${width}x${height}.png`});
    await marketNote.getByRole('button',{name:'Fermer le détail'}).tap();
    await marketNote.waitFor({state:'detached'});
    await rotas.waitFor();
    assert.equal(await choice.inputValue(),'marie-jeanne','the selected resident is preserved after closing observation');
    assert.equal(requests,0);
    await page.locator('.rv-paths summary').tap();
    await page.locator('.rv-paths nav').getByRole('button',{name:'Carnet · 1 trouvaille',exact:true}).tap();
    await marketNote.getByRole('heading',{name:'Mes trouvailles'}).waitFor();
    assert.equal(await marketNote.locator('svg[data-find-kind="market"][data-revealed="true"]').count(),1);
    await marketNote.getByRole('button',{name:'Fermer le détail'}).tap();
    await page.goto(base+'map?place=rotas&qa=1');
    await page.locator('.rv-paths summary').tap();
    await page.locator('.rv-paths nav').getByRole('button',{name:'Carnet · 1 trouvaille',exact:true}).tap();
    await marketNote.getByRole('heading',{name:'Mes trouvailles'}).waitFor();
    assert.equal(await marketNote.locator('svg[data-find-kind="market"][data-revealed="true"]').count(),1,'saved sketch survives route reload');
    await marketNote.getByRole('button',{name:'Fermer le détail'}).tap();
    console.log(`PASS ${width}×${height}: illustrated market carnet, no dialogue overlap, resident restored, local persistence`);
    if(width<560){
      await context.addInitScript(()=>{Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>24;Date.prototype.getHours=()=>14;});
      const embedded=await context.newPage();
      await embedded.goto(base+'island/?qa=1#map%3Fplace%3Drotas');
      const frame=embedded.frameLocator('#scene');
      await frame.locator('.rv-christmas').waitFor();
      await embedded.locator('#enter').tap();
      const p=frame.getByRole('region',{name:'Dialogue du lieu'});
      const replies=p.locator('.bl-two-options button');await replies.first().waitFor();
      for(const el of [p,p.locator('.bl-inline-line'),...await replies.all()]){
        const b=await el.boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1,'portrait: no clipping '+JSON.stringify(b));
      }
      const presence=await embedded.locator('#presence-toggle').boundingBox();
      for(const el of await replies.all()){const b=await el.boundingBox();assert.ok(presence&&b&&(b.x+b.width<=presence.x+1||b.y+b.height<=presence.y+1),'presence must not cover choices');}
      assert.equal(await frame.locator('.rv-hotspot.rv-bookshop-door').isVisible(),false);
      const library=frame.getByRole('button',{name:'Librairie de Rotas',exact:true});
      await library.tap();await frame.locator('.rv-bookshop').waitFor();
      await frame.getByRole('button',{name:'← La place',exact:true}).tap();
      await frame.locator('.rv-christmas').waitFor();
      await embedded.close();
      console.log('PASS Rotas embedded portrait: two replies, tree and library');
    }
    await page.goto(base+'map?place=rotas&room=boutiques');
    await page.locator('.rotas-visit[data-scene=shop]').waitFor();
    assert.equal(await page.getByRole('region',{name:'Dialogue du lieu'}).count(),0,'no welcome from MJ in the street');
    fixturePlace='max';
    await page.goto(base+'map?place=max');
    const max=page.getByRole('region',{name:'Dialogue du lieu'});
    await check(max);
    await page.locator('.max-tablet-hotspot').click();
    await page.locator('.max-tablet-hotspot[aria-expanded=true]').waitFor();
    assert.equal(await max.isVisible(),false);
    await page.goto(base+'coastal-walk/#refuge');
    assert.equal(await page.locator('#enter').count(),0);
    const refuge=page.locator('.bl-inline-refuge');
    await check(refuge);
    await refuge.getByRole('combobox',{name:'Les mixtures de Slobodane'}).selectOption('echo');
    await refuge.getByRole('button',{name:'Goûter : Brume à rebours',exact:true}).click();
    await page.locator('#world[data-slobodane-vision="echo"]').waitFor();
    await page.getByRole('button',{name:'Arrêter la vision'}).click();
    await page.locator('#world:not([data-slobodane-vision])').waitFor();
    assert.equal(requests,0);
    console.log(`PASS ${width}×${height}: Rotas, Max et refuge, two local replies, no keyboard or Qwen`);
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
