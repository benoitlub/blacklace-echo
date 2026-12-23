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
} finally { await browser.close(); }
